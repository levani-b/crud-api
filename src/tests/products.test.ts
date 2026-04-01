import { describe, it, expect, beforeEach } from "vitest";
import server from "../server.js";

describe("Products API", () => {
  // reset server state between tests
  beforeEach(async () => {
    await server.ready();
  });

  // #1 GET all products - empty array
  it("GET /api/products - returns empty array initially", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/products",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  // #2 POST /api/products - create product
  it("POST /api/products - creates a new product", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Laptop",
        description: "laptop for gaming :)",
        price: 999,
        category: "electronics",
        inStock: true,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.id).toBeDefined();
    expect(body.name).toBe("Laptop");
    expect(body.price).toBe(999);
  });

  // #3 GET by id - returns created product
  it("GET /api/products/:id - returns the created product", async () => {
    const created = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Phone",
        description: "A phone",
        price: 499,
        category: "electronics",
        inStock: true,
      },
    });

    const { id } = created.json();

    const response = await server.inject({
      method: "GET",
      url: `/api/products/${id}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().id).toBe(id);
  });

  // #4 PUT - update a product
  it("PUT /api/products/:id - updates the product", async () => {
    const created = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Tablet",
        description: "A tablet",
        price: 299,
        category: "electronics",
        inStock: true,
      },
    });

    const { id } = created.json();

    const response = await server.inject({
      method: "PUT",
      url: `/api/products/${id}`,
      payload: {
        name: "Tablet Pro",
        description: "A pro tablet",
        price: 599,
        category: "electronics",
        inStock: false,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.id).toBe(id);
    expect(body.name).toBe("Tablet Pro");
    expect(body.price).toBe(599);
  });

  // #5 DELETE - delete a product
  it("DELETE /api/products/:id - deletes the product", async () => {
    const created = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Headphones",
        description: "Wireless headphones",
        price: 199,
        category: "electronics",
        inStock: true,
      },
    });

    const { id } = created.json();

    const response = await server.inject({
      method: "DELETE",
      url: `/api/products/${id}`,
    });

    expect(response.statusCode).toBe(204);
  });

  // #6 GET deleted product - returns 404
  it("GET /api/products/:id - returns 404 after deletion", async () => {
    const created = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Camera",
        description: "A camera",
        price: 799,
        category: "electronics",
        inStock: true,
      },
    });

    const { id } = created.json();

    await server.inject({
      method: "DELETE",
      url: `/api/products/${id}`,
    });

    const response = await server.inject({
      method: "GET",
      url: `/api/products/${id}`,
    });

    expect(response.statusCode).toBe(404);
  });

  // Edge cases
  it("GET /api/products/:id - returns 400 for invalid UUID", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/api/products/not-a-uuid",
    });

    expect(response.statusCode).toBe(400);
  });

  it("POST /api/products - returns 400 for missing fields", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: { name: "Laptop" },
    });

    expect(response.statusCode).toBe(400);
  });

  it("POST /api/products - returns 400 for negative price", async () => {
    const response = await server.inject({
      method: "POST",
      url: "/api/products",
      payload: {
        name: "Laptop",
        description: "A laptop",
        price: -10,
        category: "electronics",
        inStock: true,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it("GET unknown route - returns 404", async () => {
    const response = await server.inject({
      method: "GET",
      url: "/some/random/route",
    });

    expect(response.statusCode).toBe(404);
  });
});
