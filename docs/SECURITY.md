# Security Policy

## Status and intended use

The Secure HelpDesk API is a **local learning and portfolio project**. It is not a production service, is not deployed publicly, and must not be used to store real data.

The project exists to study the OWASP Top 10:2025: each security control is implemented, tested, and documented, including its limitations.

---

## Supported versions

There are no released versions yet. The implementation starts at milestone M0. Until a release exists, only the current `main` branch is in scope.

---

## Reporting a vulnerability

Once this repository is public, report vulnerabilities through **GitHub private security advisories** (Security → Advisories → Report a vulnerability). Do not open a public issue for an unfixed vulnerability.

Please include:

- affected component and version/commit;
- reproduction steps against a local instance;
- impact and the abuse case;
- any suggested remediation;
- whether you used synthetic data only.

Do not include real credentials, personal data, or production data in a report.

If the repository has no advisory channel yet, open a minimal issue asking for a private contact channel without disclosing details.

---

## Scope

**In scope**

- The API code, configuration, Docker setup, CI workflows, and documentation in this repository.
- Authorization, authentication, input handling, cryptography usage, logging, error handling, and supply-chain configuration.
- Local reproduction using the documented environment.

**Out of scope**

- Third-party services, public websites, or systems not owned by this project.
- The Notion workspace or any external tracker.
- Denial-of-service testing against public infrastructure.
- Social engineering, phishing, or physical access.
- Findings that require real user data or production credentials.

---

## Safe testing rules

- Test only your own local instance, the local test database, and explicitly authorized local containers.
- Use synthetic data only. Never use real personal, customer, or employer data.
- Reproduce a vulnerability in an isolated branch, fixture, or disposable database.
- Do not point scanners or attack scripts at public sites, third-party APIs, or systems you do not own or have written authorization to test.
- Do not exfiltrate data, persist access, or disrupt services beyond your local environment.
- Remove or gate deliberately vulnerable reproductions before merging. They must never be reachable in a production configuration.
- Do not commit `.env` files, tokens, private keys, database dumps, or scan reports containing secrets.

If a test could affect anyone other than your local environment, stop.

---

## Secrets and sensitive data

- Secrets are loaded from environment variables and are never committed.
- `.env` files are git-ignored; `.env.example` contains names and safe placeholders only.
- Passwords, refresh tokens, cookies, authorization headers, and selected PII are redacted from logs.
- Test fixtures, screenshots, and reports contain synthetic data.
- If a secret is committed accidentally, rotate it first, then remove it from history. Deleting the file in a later commit is not enough.

---

## Dependency and supply-chain policy

- Installs use the committed lockfile (`npm ci`).
- `npm audit` findings are triaged with a documented decision, not silently ignored.
- Dependabot covers npm, Docker, and GitHub Actions.
- Semgrep SAST and Trivy SCA/image scans run in CI.
- GitHub Actions use least-privilege permissions and pinned action SHAs.
- New dependencies require a stated reason and an updated lockfile in the same change.

---

## Disclosure

Please allow reasonable time to investigate and fix a report before public disclosure. This is a learning project maintained on a best-effort basis; there is no bug bounty.

---

## Final review

Milestone M11 produces a control/evidence matrix, reruns SAST/SCA/container scans and OWASP ZAP, performs a manual review, and documents residual risk and production differences. Limitations are reported honestly rather than hidden.
