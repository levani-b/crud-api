import cluster from "node:cluster";
import os from "node:os";
import http from "node:http";
import "dotenv/config";
import { handleWorkerMessage } from "./db/index.js";

const PORT = process.env.PORT ? parseInt(process.env.PORT) : 4000;
const WORKERS_COUNT = os.availableParallelism() - 1;

if (cluster.isPrimary) {
  console.log(`Primary ${process.pid} started`);
  console.log(`Forking ${WORKERS_COUNT} workers...`);

  // for workers each gets itws own port from env
  for (let i = 0; i < WORKERS_COUNT; i++) {
    const worker = cluster.fork();

    // handle db messages from this worker
    worker.on("message", (msg) => handleWorkerMessage(worker, msg));
  }

  // round ribbon counter
  let current = 0;

  // load balancer - proxies requests to workers
  const lb = http.createServer((req, res) => {
    current = (current % WORKERS_COUNT) + 1;
    const workerPort = PORT + current;

    const proxy = http.request(
      {
        hostname: "localhost",
        port: workerPort,
        path: req.url,
        method: req.method,
        headers: req.headers,
      },
      (workerRes) => {
        res.writeHead(workerRes.statusCode!, workerRes.headers);
        workerRes.pipe(res);
      },
    );

    proxy.on("error", () => {
      res.writeHead(500);
      res.end(JSON.stringify({ error: "Internal server error" }));
    });

    req.pipe(proxy);
  });

  lb.listen({ port: PORT, exclusive: true }, () => {
    console.log(`Load balancer listening on port ${PORT}`);
    for (let i = 1; i <= WORKERS_COUNT; i++) {
      console.log(`Worker ${i} on port ${PORT + i}`);
    }
  });
} else {
  // worker process - start fastify on its assigned port
  const workerId = cluster.worker!.id;
  const workerPort = PORT + workerId;

  const { default: server } = await import("./server.js");
  await server.listen({ port: workerPort, host: "0.0.0.0" });
  console.log(`Worker ${process.pid} listening on port ${workerPort}`);
}
