# Security

Personal learning/portfolio project, not a production service: no live deployment, no real user data. This is a transparent record of what's implemented, not a formal policy.

## Implemented

| Layer             | Measure                                                                                                              | Where                             |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Authorization     | RBAC (Admin/Manager/Sales) checked on every endpoint, including ownership                                            | `docs/adr/0004`, specs 0002-0006  |
| Authorization     | `404`, not `403`, on records outside access, so existence isn't revealed                                             | `docs/specs/0002-companies.md`    |
| Auth              | Session cookie, scrypt-hashed passwords, no self-registration                                                        | `docs/adr/0004-authentication.md` |
| Audit             | Actor/action/entity/timestamp logged on every create/update/delete                                                   | `docs/specs/0005-audit-trail.md`  |
| HTTP              | `@fastify/helmet` default headers                                                                                    | `docs/adr/0007`                   |
| Rate limiting     | `POST /auth/login` limited to 10 req/min per IP                                                                      | `docs/adr/0007`                   |
| Containers        | Both `apps/api`/`apps/web` run as non-root; nginx non-root end to end                                                | `docs/adr/0007`                   |
| Network           | `web` cannot reach `db` at the network layer, not just by convention                                                 | `compose.yaml`, `docs/adr/0007`   |
| Secrets           | gitleaks on every commit (pre-commit) and again in CI                                                                | `docs/adr/0002`, `docs/adr/0003`  |
| Dependencies      | Dependabot alerts and security updates enabled                                                                       | repo settings                     |
| Static analysis   | CodeQL, default setup, on every push/PR to `main` and weekly                                                         | repo settings, `docs/adr/0003`    |
| Branch protection | `main` requires the `ci` status check and an up-to-date branch, enforced for admins too; no force pushes or deletion | repo settings, `docs/adr/0003`    |

![Dependabot update runs, active on this repo](screenshots/dependabot.png)

## Known gaps

| Gap                             | Why                                                                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| No CSRF token                   | Skipped on purpose: the `sameSite: "lax"` cookie plus same-origin already closes this vector                              |
| Audit write isn't transactional | Business write and audit write are two separate calls; a crash between them is possible, and accepted (`docs/specs/0005`) |

## Found something?

No live deployment to triage a report against, so no formal disclosure process. If something in the code looks wrong, open an issue.
