# syntax=docker/dockerfile:1
FROM node:24-slim

WORKDIR /app

RUN corepack enable

# Copy just the workspace manifests first so `pnpm install` is cached
# unless a package.json or the lockfile actually changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

# HUSKY=0: there is no .git in this build context (see .dockerignore), and
# the root "prepare" script (husky) fails without one. This never runs
# inside a container, so it does not skip the pre-commit hook for any
# actual commit.
RUN HUSKY=0 pnpm install --frozen-lockfile

COPY apps/api apps/api

# `prisma generate` only reads prisma/schema.prisma, but apps/api/prisma.config.ts
# validates DATABASE_URL even for that (CLAUDE.md's Gotchas). This placeholder is
# never a real credential; the real DATABASE_URL is supplied to the running
# container at `docker compose up` time and overrides it (ADR-0007).
ARG DATABASE_URL=mysql://placeholder:placeholder@placeholder:3306/placeholder
ENV DATABASE_URL=$DATABASE_URL
RUN pnpm --filter @mini-crm/api db:generate

WORKDIR /app/apps/api
EXPOSE 3000
# Built into node:24-slim; runs the app without root in the container.
USER node
CMD ["node", "src/main.ts"]
