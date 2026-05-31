import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

import { diagnoseMistake } from "./diagnosis.js";
import { loadEnvFile } from "./env.js";
import { ManusAiClient } from "./manusClient.js";
import { getProblems } from "./problems.js";
import { isSafeStaticPath } from "./staticSecurity.js";

const root = normalize(join(fileURLToPath(new URL("..", import.meta.url))));
loadEnvFile(root);
const port = Number(process.env.PORT || 4173);

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const server = createServer(async (req, res) => {
  try {
    if (req.method === "POST" && req.url === "/api/diagnose") {
      const body = await readJson(req);
      const problem = getProblems().find((item) => item.id === body.questionId);
      if (!problem) return sendJson(res, 404, { error: "problem_not_found" });

      const diagnosis = await diagnoseMistake({
        problem,
        selectedAnswer: body.selectedAnswer,
        client: new ManusAiClient(),
        timeoutMs: Number(process.env.MANUS_DIAGNOSIS_TIMEOUT_MS || 20_000),
      });
      return sendJson(res, 200, diagnosis);
    }

    const urlPath = new URL(req.url || "/", `http://${req.headers.host}`).pathname;
    const relative = urlPath === "/" ? "index.html" : urlPath.slice(1);
    if (!isSafeStaticPath(relative)) return sendText(res, 404, "Not found");
    const filePath = normalize(join(root, relative));
    if (!filePath.startsWith(root)) return sendText(res, 403, "Forbidden");

    const content = await readFile(filePath);
    res.writeHead(200, { "content-type": mime[extname(filePath)] || "application/octet-stream" });
    res.end(content);
  } catch (error) {
    if (error.code === "ENOENT") return sendText(res, 404, "Not found");
    sendJson(res, 500, { error: "server_error", message: error.message });
  }
});

server.listen(port, () => {
  console.log(`ConceptMaster CodeFair app listening on http://localhost:${port}`);
});

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        reject(new Error("request_too_large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body || "{}"));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function sendText(res, status, text) {
  res.writeHead(status, { "content-type": "text/plain; charset=utf-8" });
  res.end(text);
}
