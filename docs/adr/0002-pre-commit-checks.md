# ADR-0002: Pre-commit checks and secret scanning

Status: Accepted

## Context

The repository is meant to be published, and a secret that reaches a commit cannot be taken back once the history is public. AI agents write code and fixtures in this repository, which is one more way a credential can end up in a file. A check has to run before the commit exists, not only after it is pushed.

The same selection criteria as ADR-0001 apply, in the same order: supported release, compatibility with the rest of the stack, wide use and maturity, and the fewest moving parts.

Versions were read from the npm registry and the release pages of each tool on 2026-09-25.

## Options considered

| Category        | Chosen                                                  | Also considered                           | Why not                                                                                                                                                                                                                                        |
| --------------- | ------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hook manager    | husky 9.1.7                                             | `core.hooksPath` to a committed directory | Husky is that mechanism with the install step already written: a `prepare` script points Git at the hooks. It has no install script of its own, so `allowBuilds` in `pnpm-workspace.yaml` is untouched. Its latest release is from 2024-11-18. |
|                 |                                                         | lefthook 2.1.14                           | It runs a `postinstall` script, which pnpm blocks until it is allowed, so it adds a decision and a supply-chain exception that husky does not.                                                                                                 |
|                 |                                                         | the pre-commit framework                  | It is installed outside the pnpm workspace, which adds a second toolchain to set up on every machine.                                                                                                                                          |
| Format and lint | `pnpm format:check` and `pnpm lint` over the whole tree | lint-staged 17.5.1                        | lint-staged is one more dependency, and this repository is small enough that the full checks take seconds. The cost is that the checks read the working tree, not what is staged; see Consequences.                                            |
| Secret scanner  | gitleaks 8.30.1 (MIT, released 2026-03-21)              | Docker image of gitleaks                  | The image needs the Docker daemon running for every commit. The release binary does not.                                                                                                                                                       |
| Scanner mode    | `gitleaks git --staged --redact -v`                     | scanning the working tree                 | `--staged` scans exactly what the commit would contain. `--redact` keeps the value out of the terminal, and `-v` prints the rule, file, and line, which the default output omits.                                                              |

Other secret scanners were not compared, and gitleaks' adoption was not measured against them. It is chosen because it has a mode built for this hook and a current release (2026-03-21), not because it beat an alternative on evidence.

## Decision

A husky pre-commit hook runs three commands in this order and stops at the first failure:

1. `gitleaks git --staged --redact -v`: secrets in the staged changes.
2. `pnpm format:check`: formatting.
3. `pnpm lint`: ESLint, including the layering rule from ADR-0001.

Husky is pinned in `package.json`. Its `prepare` script installs the hook on `pnpm install`.

gitleaks is not a pnpm dependency. Each developer installs the 8.30.1 release binary and checks the download against the checksums published with the release.

## Consequences

- The hook fails closed. If `gitleaks` is not on `PATH`, the commit is rejected with code 127 instead of passing unchecked.
- A commit that contains a token-shaped string, a formatting error, or a layering violation is rejected, each by its own step. Later steps do not run once one fails.
- The format and lint checks read the working tree, not the index. A file staged in a bad state and then fixed in the working copy passes, and the staged version is what gets committed. The secret scan reads the index and is not affected. CI has to repeat the format and lint checks on what is actually committed.
- The hook can be skipped with `git commit --no-verify` or `HUSKY=0`. A CI job must repeat the same checks; until one exists, a skipped hook is not caught.
- The hook scans staged changes only, not existing history. History has to be scanned separately.
- `pnpm install` does not install gitleaks. The required version has to be documented, and CI has to use the same one.
- The hook runs with the `PATH` of the process that started `git commit`. An IDE that does not have Node.js or `~/.local/bin` on its `PATH` gets a rejected commit with a "command not found" message.
- Husky's latest release is from 2024-11-18. If it is abandoned, replacing it is a small change, because the hook file is plain shell.
