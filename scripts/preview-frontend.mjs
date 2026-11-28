import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { networkInterfaces } from "node:os";

const html = await readFile(new URL("../artifacts/frontend/index.html", import.meta.url));
const server = createServer((request, response) => {
  if (!["GET", "HEAD"].includes(request.method) || !["/", "/index.html"].includes(request.url)) {
    response.writeHead(404); response.end("Not found"); return;
  }
  response.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  response.end(request.method === "HEAD" ? undefined : html);
});
server.on("error", error => { console.error(error.message); process.exitCode = 1; });
server.listen(4173, "0.0.0.0", () => {
  console.log("Lumora 前端预览。手机连接同一 Wi-Fi 后打开以下地址；Ctrl+C 结束：");
  for (const entries of Object.values(networkInterfaces())) for (const entry of entries || []) {
    if (entry.family === "IPv4" && !entry.internal) console.log(`http://${entry.address}:4173`);
  }
});
