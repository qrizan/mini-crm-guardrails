import Fastify from "fastify";

export function buildApp() {
  const app = Fastify();

  app.get("/health", (_request, reply) => reply.send({ status: "ok" }));

  return app;
}
