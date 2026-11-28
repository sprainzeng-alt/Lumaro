import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const result = await build({
  entryPoints: ["offline/app.tsx"],
  alias: { "next/link": "./offline/link.tsx" },
  bundle: true,
  write: false,
  outfile: "offline-bundle/app.js",
  loader: { ".woff": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl" },
  minify: true,
  format: "iife",
  target: "es2022",
  legalComments: "eof",
  define: { "process.env.NODE_ENV": '"production"' },
});
const css = (await readFile("src/app/globals.css", "utf8")) + "\n" + result.outputFiles.filter(file => file.path.endsWith(".css")).map(file => file.text).join("\n");
const javascript = result.outputFiles.find(file => file.path.endsWith(".js"));
if (!javascript) throw new Error("Offline JavaScript output is missing");
const licenses = (
  await Promise.all(
    ["react", "react-dom", "scheduler", "zod", "katex"].map(
      async (name) =>
        name +
        "\n" +
        (await readFile("node_modules/" + name + "/LICENSE", "utf8")),
    ),
  )
).join("\n\n");
const html =
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lumora · 高一数学离线工作台</title><style>' +
  css +
  '</style></head><body><div id="root"></div><script type="text/plain" id="licenses">' +
  licenses +
  "</script><script>" +
  javascript.text.replace(/<\/script/gi, "<\\/script") +
  "</script></body></html>";
await mkdir("artifacts", { recursive: true });
await writeFile(path.join("artifacts", "打开学习系统.html"), html);
await writeFile("打开学习系统.html", html);
console.log("本机学习入口已更新。");

