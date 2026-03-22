import type { FastifyInstance } from "fastify";
import { db } from "../db/index.js";
import { productBodySchema } from "../schemas/product.js";
import { validate as isUuid } from "uuid";

export default async function productRoutes(server: FastifyInstance) {
  // GET /api/products
  server.get("/", async (_request, reply) => {
    const products = await db.getAll();
    return reply.status(200).send(products);
  });

  // GET /api/products/:productId
  server.get<{ Params: { productId: string } }>(
    "/:productId",
    async (request, reply) => {
      const { productId } = request.params;

      if (!isUuid(productId)) {
        return reply
          .status(400)
          .send({ error: "Invalid product ID, must be a UUID" });
      }

      const product = await db.getById(productId);
      if (!product) {
        return reply.status(404).send({ error: "Product not found" });
      }

      return reply.status(200).send(product);
    },
  );

  // POST /api/products
  server.post("/", async (request, reply) => {
    const parsed = productBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: parsed.error.issues[0].message });
    }

    const product = await db.create(parsed.data);
    return reply.status(201).send(product);
  });

  // PUT /api/products/:productId
  server.put<{ Params: { productId: string } }>(
    "/:productId",
    async (request, reply) => {
      const { productId } = request.params;

      if (!isUuid(productId)) {
        return reply
          .status(400)
          .send({ error: "Invalid product ID, must be a UUID" });
      }

      const parsed = productBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply
          .status(400)
          .send({ error: parsed.error.issues[0].message });
      }

      const product = await db.update(productId, parsed.data);
      if (!product) {
        return reply.status(404).send({ error: "Product not found" });
      }

      return reply.status(200).send(product);
    },
  );

  // DELETE /api/products/:productId
  server.delete<{ Params: { productId: string } }>(
    "/:productId",
    async (request, reply) => {
      const { productId } = request.params;

      if (!isUuid(productId)) {
        return reply
          .status(400)
          .send({ error: "Invalid product ID, must be a UUID" });
      }

      const deleted = await db.remove(productId);
      if (!deleted) {
        return reply.status(404).send({ error: "Product not found" });
      }

      return reply.status(204).send();
    },
  );
}
