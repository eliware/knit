function configureErrorHandler(server, log) {
  server.setErrorHandler((error, request, reply) => {
    log.error("HTTP request failed", {
      requestId: request.id,
      method: request.method,
      url: request.url.split("?")[0],
      statusCode: error.statusCode || 500,
      code: error.code,
    });
    reply.code(error.statusCode || 500).send({ error: "Request failed" });
  });
}

export default configureErrorHandler;
Object.assign(configureErrorHandler, { configureErrorHandler });
