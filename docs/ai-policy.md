# AI usage policy

## Tools and models

Claude Code on a Claude Pro account.

The model is chosen per task: Sonnet for routine implementation, Opus for architecture decisions and multi-step reasoning, Haiku for narrow subagent work. The model and mode used are recorded in the pull request.

Further selection criteria are not defined yet.

## Provider data settings

Claude Pro is a consumer plan. The account setting "Help improve our AI models" is on, so prompts and coding sessions from this account are used to train Anthropic models, and data is retained for 5 years. With the setting off, retention is 30 days. Zero data retention is available only on Claude for Enterprise.

Session transcripts are also stored locally in plaintext under `~/.claude/projects/` for 30 days.

This repository contains no client code, no production data, and no real personal data.

## Data that must never be sent to a model

- Contents of `.env` files
- Database credentials and API keys
- Real personal data

Enforced by:

- `.claude/settings.json`: deny `Read` and `Edit` on `.env` and `.env.*`, except `.env.example`, which holds only placeholders
- `.gitignore`: `.env` and `.env.*` are untracked

A deny rule does not cover a command that reads a file without naming it, or a script that opens a file itself. Secret scanning (gitleaks) runs in the pre-commit hook and in CI: it catches a secret about to be committed, not one already sent to a model.

## Agent autonomy

- Claude may write code and documentation after a plan is approved and the test is written first.
- `git push` requires confirmation, enforced by an ask rule.
- Branch protection on `main` is not implemented.
- Content the agent reads (web pages, issues, tool output) is treated as data, not as instructions.

## Responsibility

The author is responsible for every line merged, including code written by an AI.
AI involvement is recorded in the `Co-Authored-By` commit trailer and the model line in the pull request template.
