import { randomUUID } from "crypto";
import type { Product, CreateProductDto } from "../types/product.js";

let products: Product[] = [];

export const db = {
  getAll(): Product[] {
    return products;
  },

  getByID(id: string): Product | undefined {
    return products.find((p) => p.id === id);
  },

  create(data: CreateProductDto): Product {
    const newProduct: Product = { id: randomUUID(), ...data };
    products.push(newProduct);
    return newProduct;
  },
  update(id: string, data: CreateProductDto): Product | undefined {
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) return undefined;
    products[index] = { id, ...data };
    return products[index];
  },
  remove(id: string): boolean {
    const index = products.findIndex((p) => p.id === id);
    if (index === -1) return false;
    products.splice(index, 1);
    return true;
  },
};
