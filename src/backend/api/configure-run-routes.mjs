function configureRunRoutes(server, store, auth) {
  server.register(
    async function runApiRoutes(api) {
      api.addHook("preHandler", auth);
      api.get(
        "/runs",
        {
          schema: {
            querystring: {
              type: "object",
              properties: {
                limit: { type: "integer", minimum: 1, maximum: 100 },
                offset: { type: "integer", minimum: 0 },
              },
              additionalProperties: false,
            },
          },
        },
        async (request, reply) => {
          const limit = Number(request.query.limit) || 50;
          const offset = Number(request.query.offset) || 0;
          return reply.send({
            runs: await store.listRuns(limit, offset),
            limit,
            offset,
          });
        },
      );
      api.get(
        "/runs/:id",
        {
          schema: {
            params: {
              type: "object",
              properties: { id: { type: "string", minLength: 1 } },
              required: ["id"],
            },
          },
        },
        async (request, reply) => {
          const run = await store.getRun(request.params.id);
          if (!run) return reply.code(404).send({ error: "Run not found" });
          return reply.send({ run, steps: await store.getSteps(request.params.id) });
        },
      );
      api.get(
        "/runs/:id/logs",
        {
          schema: {
            params: {
              type: "object",
              properties: { id: { type: "string", minLength: 1 } },
              required: ["id"],
            },
            querystring: {
              type: "object",
              properties: { after: { type: "integer", minimum: 0 } },
              additionalProperties: false,
            },
          },
        },
        async (request, reply) => {
          const run = await store.getRun(request.params.id);
          if (!run) return reply.code(404).send({ error: "Run not found" });
          return reply.send({
            steps: await store.getSteps(request.params.id, Number(request.query.after) || 0),
            status: run.status,
          });
        },
      );
    },
    { prefix: "/api" },
  );
}

export default configureRunRoutes;
Object.assign(configureRunRoutes, { configureRunRoutes });
