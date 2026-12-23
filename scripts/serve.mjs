// Serves the finished site in out/ for the browser tests, the way a static host would.
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".woff2": "font/woff2", ".json": "application/json", ".svg": "image/svg+xml", ".txt": "text/plain" };

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/^([\\/]|\.\.)+/, "");
  const file = [path, `${path}.html`, "index.html"].filter((p, i) => i < 2 ? p : path === "").map((p) => join("out", p)).find((p) => extname(p) && existsSync(p));
  res.writeHead(file ? 200 : 404, { "Content-Type": TYPES[extname(file ?? "")] ?? "application/octet-stream" });
  if (file) createReadStream(file).pipe(res);
  else res.end("Not found");
}).listen(4173, "127.0.0.1", () => console.log("http://localhost:4173"));
