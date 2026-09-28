import Fastify from "fastify";
import packageJson from "../../package.json" with { type: "json" };

export function buildApp() {
  const app = Fastify();

  app.get("/health", (_request, reply) =>
    reply.send({ status: "ok", version: packageJson.version }),
  );

  return app;
}
