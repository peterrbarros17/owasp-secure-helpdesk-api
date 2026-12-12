# Secure HelpDesk API

A security-first helpdesk API built to study and apply **all ten OWASP Top 10:2025 categories** in one realistic codebase.

> **Status:** M0 in progress. F-01 provides the TypeScript/Express skeleton, health check, and local tooling; F-02 adds PostgreSQL and Docker Compose and is awaiting review. Later M0 tickets add Prisma, validated configuration, and CI. See [docs/ROADMAP.md](docs/ROADMAP.md).

---

## Why this project

Most portfolio APIs add authentication and call it security. This project treats security as a design discipline:

- every control starts from a concrete threat and an abuse case;
- every control has an automated test, including a negative one;
- every limitation is written down instead of hidden;
- the final review maps each OWASP category to code, tests, and evidence.

The API is the vehicle. The deliverable is the ability to explain, demonstrate, and critique each control.

---

## What the application does

The domain is a small helpdesk:

- **Users** with the roles `USER`, `AGENT`, and `ADMIN`.
- **Tickets** with ownership, assignment, status, and priority.
- **Comments** and **assignments** tied to a ticket.
- **Authentication sessions** with revocable refresh tokens.

The interesting part is not the CRUD. It is the rules that must survive abuse:

1. A `USER` can read and comment on only their own tickets.
2. An `AGENT` works on assigned tickets and explicitly permitted queues.
3. An `ADMIN` can manage tickets and users, but administrative actions are validated and audited.
4. Status changes follow an explicit state machine, not arbitrary writes.
5. Passwords are never stored, logged, or returned in plaintext.
6. Sensitive fields never appear in logs or error responses.
7. Nobody gains a role or identity by editing a body, claim, URL, or hidden field.

---

## OWASP Top 10:2025 coverage

| Category                                         | Focus in this project                                                                                                              |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **A01 — Broken Access Control**                  | Deny-by-default authorization, ownership policy, IDOR/BOLA and privilege-escalation tests, route coverage guard.                   |
| **A02 — Security Misconfiguration**              | Secure headers, explicit CORS, production configuration checks, hardened container, production-mode smoke test.                    |
| **A03 — Software Supply Chain Failures**         | Reproducible installs, audit triage, Dependabot, Semgrep SAST, Trivy SCA/image scanning, SBOM and license policy.                  |
| **A04 — Cryptographic Failures**                 | Argon2id password hashing, secret management, TLS/HSTS, authenticated field encryption, data classification.                       |
| **A05 — Injection**                              | Zod validation at the boundary, parameterized queries, allowlisted sorting/filtering, raw SQL ban, command-injection tests.        |
| **A06 — Insecure Design**                        | STRIDE threat model, security requirements, abuse cases, rate limits, resource limits, ticket state machine, least privilege.      |
| **A07 — Authentication Failures**                | Registration, brute-force protection, short-lived JWTs, refresh rotation and reuse detection, logout, secure password recovery.    |
| **A08 — Software or Data Integrity Failures**    | Least-privilege CI, pinned actions, branch protection, verified webhooks, no dynamic code, signed images.                          |
| **A09 — Security Logging and Alerting Failures** | Structured Pino logs, correlation IDs, authentication and authorization events, redaction, alert thresholds, runbook.              |
| **A10 — Mishandling of Exceptional Conditions**  | Centralized errors, safe database failures, transaction integrity, timeouts, fail-closed behavior, idempotency, failure injection. |

Plus two non-scored workstreams: **M0 Project Foundation** and **M11 Final Security Review**.

---

## Stack

| Technology           | Role                                                             |
| -------------------- | ---------------------------------------------------------------- |
| Node.js + TypeScript | Runtime and strict type safety.                                  |
| Express              | Small HTTP surface that is easy to inspect and protect.          |
| PostgreSQL           | Constraints, transactions, and row-level ownership modeling.     |
| Prisma               | Typed schema, migrations, and parameterized queries by default.  |
| Docker + Compose     | Reproducible local environment and image-hardening practice.     |
| Jest + Supertest     | Unit and HTTP-level tests, including abuse cases.                |
| GitHub Actions       | CI/CD for supply-chain, integrity, and least-privilege controls. |
| Semgrep              | Static analysis for unsafe patterns.                             |
| Trivy                | Dependency, filesystem, and container scanning.                  |
| OWASP ZAP            | Dynamic analysis against the local application.                  |
| Pino                 | Structured JSON logs with correlation and redaction.             |

No dependency is added silently. Each ticket that introduces one must explain the problem and the rejected simpler alternative.

---

## Repository layout

```text
.
├── README.md               # This overview
└── docs/
    ├── ARCHITECTURE.md     # Target architecture, layers, and engineering conventions
    ├── ROADMAP.md          # Milestones, dependency order, and current status
    └── SECURITY.md         # Scope, safe-testing rules, and vulnerability reporting
```

Application code, infrastructure, and security documentation are created by the roadmap tickets. The detailed delivery board lives in Notion, not in this repository.

---

## Roadmap at a glance

The project is split into **12 milestones** and **72 tickets**:

| Milestone | Theme                                      |
| --------- | ------------------------------------------ |
| M0        | Project foundation                         |
| M1        | A01 Broken Access Control                  |
| M2        | A02 Security Misconfiguration              |
| M3        | A03 Software Supply Chain Failures         |
| M4        | A04 Cryptographic Failures                 |
| M5        | A05 Injection                              |
| M6        | A06 Insecure Design                        |
| M7        | A07 Authentication Failures                |
| M8        | A08 Software or Data Integrity Failures    |
| M9        | A09 Security Logging and Alerting Failures |
| M10       | A10 Mishandling of Exceptional Conditions  |
| M11       | Final security review                      |

Implementation follows real dependencies rather than milestone numbers. The recommended order is:

```text
M0 foundation
→ threat model and security primitives (A06-01/02, M2, M4)
→ authentication and authorization (M7, M1)
→ injection and business rules (M5, M6-03…06)
→ supply chain, integrity, and logging (M3, M8, M9)
→ resilience and final review (M10, M11)
```

See [docs/ROADMAP.md](docs/ROADMAP.md) for exit criteria, dependency notes, and the current ticket.

---

## Local development (M0)

**Prerequisites:** Node.js 24 or newer, npm 10 or newer, and Docker with the Compose plugin (for the local Postgres database).

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

The API listens on <http://localhost:3000> by default. Only the health endpoint exists at this stage:

```bash
curl http://localhost:3000/health
# {"status":"ok"}
```

Use `PORT` to change the port (default `3000`):

```bash
PORT=4000 npm run dev
```

Build and run the compiled server:

```bash
npm run build
npm start
```

Run the local quality checks:

```bash
npm run typecheck
npm run lint
npm test
docker compose config --quiet
```

`docker compose config --quiet` renders the Compose configuration without
starting containers. It requires the local `.env` described below.

Environment variables are read from `process.env`. `.env` files are git-ignored and no secret is ever committed; the server does not load `.env` automatically yet. `npm run db:check` loads it explicitly with Node's `--env-file`. Validated application configuration, including database settings, arrives in **F-05**. Until then the only variable the server itself supports is `PORT`.

PostgreSQL and Docker Compose are configured in the section below. Prisma and
validated application configuration arrive in later M0 tickets.

---

## Running with Docker

Docker Compose provides the local Postgres database and the application image.
Credentials come from your local `.env` file; nothing is hardcoded in the Compose
files or in the image.

Create your environment file (once) and adjust the values:

```bash
cp .env.example .env
chmod 600 .env   # Unix-like systems: keep the local secret readable only by you
```

Keep `.env` out of Git. The application URL intentionally has no query
parameters such as `?schema=public`, so it works with both `psql` and Prisma;
Prisma uses the `public` schema by default.

### Option 1 — Database in Docker, app on the host (development)

Start only the database and run the API on your machine:

```bash
docker compose up -d db      # or: npm run db:up
npm run dev
```

`npm run db:check` loads `DATABASE_URL` from `.env`, where the host is
`127.0.0.1` (the database port is published only to localhost). The API does
not load `.env` yet; validated configuration arrives in F-05.

Validate that the database is up and accepts connections:

```bash
docker compose ps
npm run db:check:sql
```

`npm run db:check:sql` runs `SELECT 1` through `psql` inside the `db` container.
`npm run db:check` additionally proves that `DATABASE_URL` itself is valid and
reachable from the host (TCP only, no SQL). Prisma is not configured until F-03,
so this is the SQL proof for this step.

Reset the database:

```bash
npm run db:down     # stops the stack, preserves the pgdata volume
npm run db:reset    # deletes the volume and starts a clean database
```

**`127.0.0.1` vs `db`:** the host and the containers do not share the loopback
interface. In `.env`, `DATABASE_URL` uses `127.0.0.1:5432` because the app runs on
the host. Inside Compose, the `app` service receives a `DATABASE_URL` with
`db:5432`, the database service name; `127.0.0.1` inside a container would point
to the container itself.

### Option 2 — Full stack in Docker

Production-like run (no source bind mounts):

```bash
docker compose up --build
```

Development run (mounts `./src` into the container and runs `npm run dev`):

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

The API is published on `127.0.0.1:3000` and Postgres on `127.0.0.1:5432`, so
neither is reachable from the local network. The app container starts only after
the database reports healthy (`pg_isready`).

Stop the stack (keeps the `pgdata` volume):

```bash
docker compose down
```

Use `docker compose down -v` only when you want to delete the database data.

### Database scripts

| Script | What it does |
| --- | --- |
| `npm run db:up` | Starts only the Postgres container (`db`) in the background. |
| `npm run db:down` | Stops and removes the project containers/network but **keeps** the `pgdata` volume. |
| `npm run db:reset` | Runs `db:down` with `-v` (deletes the volume) and starts a fresh database. |
| `npm run db:logs` | Follows the database logs. |
| `npm run db:check` | Checks that `DATABASE_URL` is valid and reachable (TCP only, no SQL). |
| `npm run db:check:sql` | Runs `SELECT 1` through `psql` inside the `db` container. |

`db:migrate` and `db:seed` are reserved names that exit with an explicit error
until Prisma is configured in F-03.

---

## How the work is tracked

Each ticket is a study unit with:

- a learning objective and threat context;
- implementation requirements and acceptance criteria;
- required tests, including a negative or abuse case;
- primary learning resources and explicit dependencies;
- a study log and a completion-evidence section.

A ticket is **Done** only when the Definition of Done is met. Until then it stays in review.

The detailed board is maintained privately in Notion: [OWASP Top 10 — Delivery Board](https://app.notion.com/p/10-OWASP-42e2cbb8df498099b834c3050f948f35). This repository keeps the public-facing overview, architecture, and roadmap.

---

## Scope and safety

This is a local learning project, not a production service.

- Test only the local application, local test database, and authorized local containers.
- Use synthetic data only.
- Never point scanners or attack scripts at third-party or public systems.
- Deliberately vulnerable fixtures are isolated and never reachable in a production configuration.
- Out of scope: frontend, real email/SMS, social login, MFA/SSO, multi-tenancy, file uploads, Kubernetes, secrets managers, and cloud deployment.

See [docs/SECURITY.md](docs/SECURITY.md) for the full policy.

---

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Security policy](docs/SECURITY.md)
- [OWASP Top 10:2025](https://owasp.org/Top10/2025/)
