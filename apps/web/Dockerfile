# syntax=docker/dockerfile:1
FROM node:24-slim AS build

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json

# See apps/api/Dockerfile for why HUSKY=0 is needed here.
RUN HUSKY=0 pnpm install --frozen-lockfile

COPY apps/web apps/web
RUN pnpm --filter @mini-crm/web build

# nginx/nginx-unprivileged runs as a non-root user end-to-end (master
# included), unlike the official nginx image, which only drops its worker
# processes. It listens on 8080, not 80, since a non-root process cannot
# bind a privileged port. No 1.29 tag exists for this image (ADR-0007).
FROM nginx/nginx-unprivileged:1.31-alpine

COPY --from=build /app/apps/web/dist /usr/share/nginx/html
COPY apps/web/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 8080
