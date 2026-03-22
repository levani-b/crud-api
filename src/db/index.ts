import { randomUUID } from "crypto";
import cluster from "cluster";
import type { Product, CreateProductDto } from "../types/product.js";

// used by primary
let products: Product[] = [];

// pending ipc calls waiting for response from primary
const pending = new Map<string, (value: unknown) => void>();

// listen for replies from primary - worker side
if (cluster.isWorker) {
  process.on("message", (msg: { msgId: string; result: unknown }) => {
    const resolve = pending.get(msg.msgId);
    if (resolve) {
      resolve(msg.result);
      pending.delete(msg.msgId);
    }
  });
}

// send a message to primary and wait for reply
function ipcCall<T>(payload: Record<string, unknown>): Promise<T> {
  return new Promise((resolve) => {
    const msgId = randomUUID();
    pending.set(msgId, resolve as (value: unknown) => void);
    process.send!({ msgId, ...payload });
  });
}

// called in cluster.ts for each worker to handle its db messages
export function handleWorkerMessage(
  worker: cluster.Worker,
  msg: Record<string, unknown>,
) {
  const { msgId, type } = msg;
  let result: unknown;

  switch (type) {
    case "GET_ALL":
      result = products;
      break;
    case "GET_BY_ID":
      result = products.find((p) => p.id === msg.id) ?? null;
      break;
    case "CREATE": {
      const newProduct: Product = {
        id: randomUUID(),
        ...(msg.data as CreateProductDto),
      };
      products.push(newProduct);
      result = newProduct;
      break;
    }
    case "UPDATE": {
      const idx = products.findIndex((p) => p.id === msg.id);
      if (idx === -1) {
        result = null;
        break;
      }
      products[idx] = {
        id: msg.id as string,
        ...(msg.data as CreateProductDto),
      };
      result = products[idx];
      break;
    }
    case "REMOVE": {
      const idx = products.findIndex((p) => p.id === msg.id);
      if (idx === -1) {
        result = false;
        break;
      }
      products.splice(idx, 1);
      result = true;
      break;
    }
  }

  worker.send({ msgId, result });
}

export const db = {
  async getAll(): Promise<Product[]> {
    if (cluster.isPrimary) return products;
    return ipcCall<Product[]>({ type: "GET_ALL" });
  },

  async getById(id: string): Promise<Product | undefined> {
    if (cluster.isPrimary) return products.find((p) => p.id === id);
    return ipcCall<Product | undefined>({ type: "GET_BY_ID", id });
  },

  async create(data: CreateProductDto): Promise<Product> {
    if (cluster.isPrimary) {
      const newProduct: Product = { id: randomUUID(), ...data };
      products.push(newProduct);
      return newProduct;
    }
    return ipcCall<Product>({ type: "CREATE", data });
  },

  async update(
    id: string,
    data: CreateProductDto,
  ): Promise<Product | undefined> {
    if (cluster.isPrimary) {
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return undefined;
      products[idx] = { id, ...data };
      return products[idx];
    }
    return ipcCall<Product | undefined>({ type: "UPDATE", id, data });
  },

  async remove(id: string): Promise<boolean> {
    if (cluster.isPrimary) {
      const idx = products.findIndex((p) => p.id === id);
      if (idx === -1) return false;
      products.splice(idx, 1);
      return true;
    }
    return ipcCall<boolean>({ type: "REMOVE", id });
  },
};
