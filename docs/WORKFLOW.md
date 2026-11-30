# Workflow

The real process used to build every feature in `docs/changelog.md`. Not the idealized version: the one actually followed, including where it broke.

## The agent

Claude Code: an agentic AI coding assistant with direct tool access. It reads and edits files, runs shell commands, uses git and `gh`, and calls other tools on its own. Not an autocomplete box. It wrote most of the code here, and drafted the specs, ADRs, and docs that guided it. Everything below exists because of that.

## The cycle

```mermaid
sequenceDiagram
    participant Human
    participant Agent as AI agent
    participant CI

    Agent->>Human: Drafts the spec
    Human->>Human: Reviews, approves
    opt tooling or architecture decision
        Agent->>Human: Drafts the ADR
        Human->>Human: Reviews, approves
    end
    Agent->>Agent: Writes the test (sees it fail)
    Agent->>Agent: Implements
    Agent->>Human: Hands over the diff
    Human->>Human: Reads the diff
    Human->>Human: Runs local gates (typecheck, lint, format:check, test)
    Human->>Human: Manual demo (real app, not just green tests)
    Human->>CI: Opens the pull request
    CI->>CI: Re-runs the same gates on the real commit
    Human->>Human: Merges
    Agent->>Agent: Updates the docs
```

Who does what, at a glance: the agent drafts, every time (spec, ADR, test, implementation, docs). The human reviews, approves, and executes every command along the way.

## Commands, end to end

What the steps from local gates to merge above actually look like, run from the repository root:

```bash
# local gates, before anything is called done
pnpm typecheck && pnpm lint && pnpm format:check && pnpm test

# commit (the pre-commit hook runs gitleaks, then prettier --check, then eslint)
git add <files>
git commit -m "..."
git push -u origin <branch>

# open the pull request, then wait for CI
gh pr create --title "..." --body "..."
gh pr checks <number> --watch

# once CI is green and the change has been reviewed
gh pr merge <number> --squash --delete-branch
```

None of this is run by the agent. It prints these commands; a human runs each one and pastes back the output, including a plain `git diff` or `gh pr checks` with no state-changing effect at all. See the incident below for why that distinction matters.

## Human-in-the-loop, concretely

| Rule                                             | What it means in practice                                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Agent never executes its own commands            | Prints the exact command; a human runs it, reads the output, pastes it back. True for `git push`, just as much for a read-only `git diff` or a CI check |
| No test changes without asking                   | Even when the agent is confident the change is correct                                                                                                  |
| Subjective or irreversible calls go to the human | Design direction, discarding a diff, merging a PR: asked, not guessed                                                                                   |

## Why CI still matters even with a pre-commit hook

The pre-commit hook (gitleaks, `prettier --check`, `eslint`) checks the **working tree at the moment it runs**, not the index actually being committed. Stage a file, then let an editor's format-on-save touch it again before commit, and the hook validates the newer on-disk version while the _older, staged_ version is what actually gets committed.

This happened for real, not just in theory. `docs/specs/0016-visual-polish.md` (PR #22) was committed in a non-compliant state while the hook kept passing, because the disk copy kept getting silently corrected after staging. CI, which checks out the real committed blob, caught it. This exact gap was predicted in `docs/adr/0002-pre-commit-checks.md` before it happened.

![CI catching the non-compliant commit from spec-0016, PR 22, that the pre-commit hook missed](screenshots/ci-failed.png)

![The same pipeline passing: typecheck, lint, format check, test, build, secret scan](screenshots/ci-success.png)

## Incident: the agent broke its own rule

Investigating that same CI failure, the agent ran `git diff`, `gh pr checks`, `gh run view --log-failed`, and `npx prettier --check` directly, and tried twice to watch CI itself, instead of handing the human a command to run. The rule against this had been written down the entire time. It took a human noticing live, and rejecting a tool call outright, to make it stop.

**The lesson:** a written rule is necessary, not sufficient. Enforcement has to be active.

## Takeaways for building something similar

- Commit the spec before the code: a reviewed statement of intent to hold the implementation against.
- "Tests pass" and "a human ran it and it worked" are two different gates. Keep both.
- Any check the agent can run, the agent can also skip or race. Put the check that has to hold somewhere the agent doesn't control.
- Draw a real line between "agent can propose" and "agent can execute" for anything touching shared state, and expect to enforce it in person at least once.
