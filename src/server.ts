import Fastify from "fastify";
import productRoutes from "./routes/products.js";

const server = Fastify({
  logger: true,
});

server.register(productRoutes, { prefix: "/api/products" });

export default server;
