import "./build-offline.mjs";
import { mkdir, readFile, writeFile } from "node:fs/promises";

// This directory is the entire publishable surface. Never copy the project root.
await mkdir("artifacts/frontend", { recursive: true });
await writeFile("artifacts/frontend/index.html", await readFile("打开学习系统.html"));
await writeFile("artifacts/frontend/.nojekyll", "");
console.log("纯前端发布目录：artifacts/frontend（浏览器本机数据，不包含服务端或密钥）");
