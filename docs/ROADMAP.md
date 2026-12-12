# Roadmap

The project is delivered as **72 tickets** across **12 milestones**. Milestone numbers are thematic; real dependencies determine the order of work.

Detailed ticket content, acceptance criteria, study logs, and evidence live in the private Notion delivery board. This document is the public, durable view of the plan.

> **Current status:** `F-01` and `F-02` implemented; `F-02` is awaiting review. Next ticket: `F-03 — Model the HelpDesk domain with Prisma and seed data`.

---

## Milestones

| Milestone | Theme                                        | Tickets | Exit criteria                                                                                                                      |
| --------- | -------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| **M0**    | Project Foundation                           | 6       | App runs locally with PostgreSQL, typed domain model, isolated test database, validated configuration, and CI that runs tests.     |
| **M1**    | A01 — Broken Access Control                  | 6       | Every ticket route has a server-side authorization decision; ownership, IDOR/BOLA, and privilege escalation have regression tests. |
| **M2**    | A02 — Security Misconfiguration              | 5       | Secure headers, explicit CORS, production configuration, and container hardening are verified by tests.                            |
| **M3**    | A03 — Software Supply Chain Failures         | 6       | Reproducible installs, monitored dependencies, SAST/SCA in CI, and a generated SBOM with a license policy.                         |
| **M4**    | A04 — Cryptographic Failures                 | 6       | Argon2id, managed secrets, TLS/HSTS, encrypted sensitive fields, and a data classification table.                                  |
| **M5**    | A05 — Injection                              | 6       | Inputs validated, queries parameterized, raw SQL banned, and injection regressions covered by tests.                               |
| **M6**    | A06 — Insecure Design                        | 6       | STRIDE threat model, security requirements, abuse cases, rate limits, resource limits, and a ticket state machine.                 |
| **M7**    | A07 — Authentication Failures                | 7       | Registration, login, JWT access tokens, refresh rotation, logout/revocation, and password recovery with tests.                     |
| **M8**    | A08 — Software or Data Integrity Failures    | 6       | Least-privilege CI, branch protection, verified webhooks, no dynamic code, and documented image signing.                           |
| **M9**    | A09 — Security Logging and Alerting Failures | 6       | Structured, correlated, redacted security events with alert thresholds and a response runbook.                                     |
| **M10**   | A10 — Mishandling of Exceptional Conditions  | 7       | Centralized errors, safe database failures, transaction integrity, timeouts, fail-closed behavior, and failure injection.          |
| **M11**   | Final Security Review                        | 5       | Control/evidence matrix, rerun scans, ZAP, manual review, and an honest case study about limitations.                              |

---

## Execution order

The milestone numbers are not the execution order. The plan follows the dependency graph below.

### Phase A — Foundation (M0)

```text
F-01 → F-02 → F-03 → F-04 → F-05 → F-06
```

Without a running app, a database, and a test harness, security behavior cannot be tested.

### Phase B — Design and primitives

1. `A06-01 → A06-02` — threat model and security requirements.
2. `A02-01 … A02-05` — secure headers, CORS, production configuration, container hardening.
3. `A04-01 … A04-06` — Argon2id, password verification, secrets, TLS, field encryption, data classification.

Threat modeling comes before authentication and authorization so later tickets have concrete threats to test against.

### Phase C — Authentication and authorization

1. `A07-01 → A07-03 → A07-02 → A07-04 → A07-05 → A07-06 → A07-07`
2. `A01-01 … A01-06`

Login needs token issuance; password recovery revokes sessions. **`A01-04` depends on `A07-04`**: authorization needs a verified identity. A header-based test backdoor is not acceptable.

### Phase D — Injection and business rules

```text
A05-01 … A05-06, then A06-03 … A06-06
```

Validation and safe queries matter once authenticated routes exist. Rate limits and business rules need those routes too.

### Phase E — Supply chain, integrity, and observability

```text
A03-01 … A03-06, then A08-01 … A08-06, then A09-01 … A09-06
```

Supply-chain work only needs the CI baseline, so it can be done earlier as a change of pace. Logging comes after there are authentication and authorization events worth recording.

### Phase F — Resilience and final review

```text
A10-01 … A10-07, then SR-01 … SR-05
```

Failure handling builds on the error envelope, transactions, and routes established earlier. The final review must come last.

---

## Dependencies that commonly surprise

- `A01-04 → A07-04` — authorization requires verified identity.
- `A07-02 → A07-03` — login emits tokens.
- `A07-07 → A07-06` — password recovery revokes sessions.
- `A10-06 → A08-04` — idempotency reuses the verified webhook path.
- `A03-05 → A02-04` — image scanning needs the hardened image.

These are hard dependencies, not suggestions. A ticket may start only when every dependency is **Done**.

---

## Dependency graph

```mermaid
flowchart TD
  F[Foundation M0] --> A01[A01 Access Control]
  F --> A02[A02 Misconfiguration]
  F --> A03[A03 Supply Chain]
  F --> A04[A04 Cryptography]
  F --> A05[A05 Injection]
  F --> A06[A06 Insecure Design]
  F --> A07[A07 Authentication]
  F --> A08[A08 Integrity]
  F --> A09[A09 Logging]
  F --> A10[A10 Exceptional Conditions]

  A04 --> A07
  A07 --> A01
  A01 --> A05
  A01 --> A06
  A02 --> A03
  A03 --> A08
  A07 --> A09
  A01 --> A09
  A07 --> A10
  A05 --> A10

  A01 --> SR[M11 Final Review]
  A02 --> SR
  A03 --> SR
  A04 --> SR
  A05 --> SR
  A06 --> SR
  A07 --> SR
  A08 --> SR
  A09 --> SR
  A10 --> SR
```

The graph shows hard dependencies only. Soft recommendations appear in the phase order above.

---

## Definition of Done

A ticket is complete only when:

- [ ] The implementation works in the local environment.
- [ ] Every acceptance criterion is satisfied.
- [ ] Relevant automated tests pass, including at least one negative or abuse test.
- [ ] Security requirements are verified manually where automation is not practical.
- [ ] No secret, credential, or sensitive data is committed.
- [ ] Documentation is updated.
- [ ] The change is reviewed.
- [ ] The vulnerability, the control, its limitations, and production differences can be explained.

If any item is open, the ticket is **In Review**, not **Done**.

---

## Deliberate exclusions

To keep the project bounded:

- no frontend or mobile client;
- no real email/SMS delivery, social login, MFA, or SSO;
- no multi-tenancy;
- no file uploads or rich-text rendering;
- no Kubernetes, service mesh, secrets manager, or cloud deployment;
- no full ASVS certification or commercial penetration test.

Production concerns are documented rather than built. The environment is local Docker Compose.
