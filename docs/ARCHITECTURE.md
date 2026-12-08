# Architecture

Target architecture for the Secure HelpDesk API. The implementation does not exist yet; M0 creates the skeleton, and later tickets fill in each concern. This document records the design intent so the code has a reference.

---

## 1. Goals and constraints

**Goals**

- A small, readable HTTP API with security decisions in explicit, testable places.
- Server-side enforcement for every access to a resource.
- Strict TypeScript so mistakes fail before runtime.
- Local reproducibility with Docker Compose.
- A test suite that can express abuse cases, not only happy paths.

**Constraints**

- No frontend, multi-tenancy, file uploads, or cloud deployment.
- No repositories, CQRS, event buses, or dependency-injection frameworks. The domain is small; layering should stay obvious.
- No home-grown cryptography or token formats.
- Security controls must remain understandable to a reviewer reading the repository.

---

## 2. System context

```mermaid
flowchart LR
  Client[API client / tests] -->|HTTP| API[Express API]
  API -->|Prisma| DB[(PostgreSQL)]
  API -->|structured logs| Logs[JSON logs / stdout]
  CI[GitHub Actions] -->|lint, typecheck, tests| API
  CI -->|Semgrep, Trivy, npm audit| Artifacts[Dependencies and image]
  CI -->|build and scan| Image[Container image]
  ZAP[OWASP ZAP] -->|local DAST| API
```

The runtime is a single Node.js process plus PostgreSQL. CI and scanners are part of the delivery system, not the request path.

---

## 3. Layering

```text
HTTP route
  → request validation (Zod)
  → authentication (who is calling?)
  → service (use case)
  → policy (may this actor do this to this resource?)
  → Prisma data access
  → response DTO
```

| Layer          | Responsibility                                                       | Must not                                               |
| -------------- | -------------------------------------------------------------------- | ------------------------------------------------------ |
| Route          | Bind method/path, run middleware, call one service function.         | Contain business rules or raw queries.                 |
| Validation     | Parse params, query, and body; reject unknown keys; normalize types. | Trust client-provided roles, IDs, or ownership fields. |
| Authentication | Verify the access token and attach a typed actor.                    | Decide resource permissions.                           |
| Service        | Execute the use case and coordinate writes/transactions.             | Skip policy checks for convenience.                    |
| Policy         | Answer whether an actor may act on a specific resource.              | Depend on Express request objects.                     |
| Data access    | Parameterized Prisma queries and transactions.                       | Build SQL from user input.                             |
| Error handler  | Convert failures into one safe envelope.                             | Leak stack traces, SQL, or ORM internals.              |

### Planned source layout

```text
src/
├── app.ts                 # createApp(): Express, no listener
├── server.ts              # process startup and shutdown
├── config/                # validated environment configuration
├── middleware/            # authentication, authorization, errors, correlation
├── routes/                # HTTP route definitions
├── modules/
│   ├── auth/              # registration, login, tokens, recovery
│   ├── users/             # user and role management
│   └── tickets/           # tickets, comments, assignments
├── policies/              # ownership and permission decisions
├── lib/                   # crypto, logging, errors, Prisma client
└── types/                 # shared domain and request types
```

The layout is intentionally conventional. A reviewer should be able to find a route, its validation, its policy, and its tests without a map.

---

## 4. Domain model

```mermaid
erDiagram
  USER ||--o{ TICKET : owns
  USER ||--o{ TICKET_COMMENT : writes
  USER ||--o{ TICKET_ASSIGNMENT : receives
  USER ||--o{ AUTH_SESSION : has
  TICKET ||--o{ TICKET_COMMENT : contains
  TICKET ||--o{ TICKET_ASSIGNMENT : has
  AUTH_SESSION ||--o{ REFRESH_TOKEN : issues

  USER {
    uuid id
    string email
    string passwordHash
    enum role
    datetime createdAt
  }
  TICKET {
    uuid id
    string title
    text description
    enum status
    enum priority
    uuid ownerId
    uuid assigneeId
  }
  TICKET_COMMENT {
    uuid id
    uuid ticketId
    uuid authorId
    text body
    datetime createdAt
  }
  TICKET_ASSIGNMENT {
    uuid id
    uuid ticketId
    uuid assigneeId
    uuid assignedById
    datetime createdAt
  }
  AUTH_SESSION {
    uuid id
    uuid userId
    datetime createdAt
    datetime revokedAt
  }
  REFRESH_TOKEN {
    uuid id
    uuid sessionId
    string tokenHash
    datetime expiresAt
    datetime usedAt
  }
```

Roles are an enum (`USER`, `AGENT`, `ADMIN`). The project does not build a permission-management UI.

Ticket status is a state machine, not a free-form field. Allowed transitions are enforced in the domain layer, not only in the UI.

---

## 5. Request lifecycle

```mermaid
sequenceDiagram
  participant C as Client
  participant M as Middleware
  participant V as Validation
  participant S as Service
  participant P as Policy
  participant D as Prisma
  participant E as Error handler

  C->>M: HTTP request
  M->>M: correlation ID, security headers, body limits
  M->>M: authenticate (if required)
  M->>V: parse params/query/body
  V-->>E: invalid input
  V->>S: typed command
  S->>P: may actor act on resource?
  P-->>E: deny (403/404)
  S->>D: parameterized query or transaction
  D-->>S: result
  S-->>C: response DTO
  E-->>C: safe error envelope
```

Rules:

- Authentication answers **who**, authorization answers **whether**, and the service answers **what**.
- Authorization is checked in the service/policy path, not only at the route.
- Queries are scoped by ownership where possible, then checked by policy (defense in depth).
- Out-of-scope resources return `404` when confirming existence would leak information. Unauthenticated requests return `401`.

---

## 6. Security control map

| Concern               | Where it lives                                                                |
| --------------------- | ----------------------------------------------------------------------------- |
| Transport and headers | Reverse proxy/TLS configuration, Helmet, HSTS in production.                  |
| CORS                  | Explicit origin allowlist; no wildcard with credentials.                      |
| Input validation      | Zod schemas at the HTTP boundary; unknown keys rejected.                      |
| Authentication        | Short-lived signed JWTs; refresh tokens hashed at rest and rotated.           |
| Authorization         | Deny-by-default middleware plus resource policy functions.                    |
| Password storage      | Argon2id with a documented parameter policy; rehash on login when needed.     |
| Sensitive fields      | AES-256-GCM with versioned envelope; tampering rejected.                      |
| Query safety          | Prisma parameterization; raw SQL banned unless reviewed and justified.        |
| Command execution     | Argument arrays, no shell, allowlisted binaries.                              |
| Errors                | Single envelope `{ error: { code, message, requestId } }`; no internals.      |
| Logs                  | Pino JSON, stable event names, correlation IDs, redaction of secrets and PII. |
| Resource limits       | Body size, page size, comment length, timeouts, connection pool limits.       |
| Supply chain          | Lockfile, `npm ci`, Dependabot, Semgrep, Trivy, SBOM, pinned actions.         |
| Integrity             | Branch protection, verified webhooks, signed images or checksum alternative.  |
| Resilience            | Transactions, fail-closed checks, idempotency keys, failure-injection tests.  |

Each control is expected to have a test that demonstrates the protection and at least one test that demonstrates the abuse case it blocks.

---

## 7. Data handling

Data is classified before encryption and logging decisions are made:

| Class     | Examples                                                     | Handling                                                                              |
| --------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Secret    | Passwords, refresh tokens, encryption keys, JWT signing keys | Never logged or returned; hashed or stored in a secret store; redacted at the logger. |
| Sensitive | Ticket description, comments, email address                  | Encrypted or minimized where required; redacted from logs; access-controlled.         |
| Internal  | IDs, status, priority, timestamps                            | Available to authorized actors and operational logs.                                  |
| Public    | Health status, API metadata                                  | Safe to expose.                                                                       |

Synthetic data only in tests, fixtures, screenshots, and demos.

---

## 8. Failure semantics

- **Fail closed:** an uncertain authorization or security decision denies access.
- **One error envelope:** stable machine-readable codes, no stack traces, SQL, or ORM messages to clients.
- **Transactions:** multi-step writes either commit fully or roll back.
- **Timeouts:** requests, database calls, and outbound calls have bounded waits.
- **Health vs readiness:** liveness answers "is the process alive?"; readiness answers "can it serve traffic?".
- **Idempotency:** retried writes with the same key do not duplicate effects.

The failure-injection suite simulates database loss, timeouts, malformed input, and unhandled rejections.

---

## 9. Engineering conventions

- **Strict TypeScript:** `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, consistent casing.
- **App factory:** `createApp()` returns an Express app without listening; `server.ts` owns the process.
- **Validate at the boundary:** Zod parses params, query, and body before business logic.
- **Authorize in the service/policy layer:** never rely on the client or the route alone.
- **Errors are data:** one JSON envelope, no HTML error pages.
- **Structured logs:** Pino only; no `console.log` in application code.
- **Tests are part of the feature:** unit tests for policies, Supertest tests for HTTP behavior, a regression test for every fixed vulnerability.
- **No silent dependencies:** a new library is justified in the ticket that adds it, with the lockfile updated in the same change.
- **Migrations are committed:** never applied ad hoc to a shared database.
- **Small changes:** one security concern per ticket, one branch per ticket, reviewed before merge.

Architecture decisions that change these conventions should be recorded as ADRs under `docs/security/decisions/` when that directory is created by the roadmap.

---

## 10. Non-goals

- Production deployment, Kubernetes, service mesh, or a secrets manager.
- Multi-tenancy, organization isolation, or per-tenant policy.
- A frontend, mobile client, or rich-text rendering.
- Real email/SMS, social login, MFA, or SSO.
- Commercial penetration testing or ASVS certification.

These boundaries keep the project honest: production differences are documented in the final case study rather than simulated badly.
