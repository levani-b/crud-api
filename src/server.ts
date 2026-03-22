import Fastify from "fastify";
import productRoutes from "./routes/products.js";

const server = Fastify({
  logger: true,
});

server.register(productRoutes, { prefix: "/api/products" });

server.setNotFoundHandler((_request, reply) => {
  reply.status(404).send({ error: "Route not found" });
});

server.setErrorHandler((error, _request, reply) => {
  server.log.error(error);
  reply.status(500).send({ error: "Internal server error" });
});

export default server;
