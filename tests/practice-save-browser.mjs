import { build } from "esbuild";
import { createServer } from "node:http";
import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";

const bundle = await build({
  stdin: { contents: 'import React from "react"; import {createRoot} from "react-dom/client"; import {StudySession} from "./src/components/study-session"; createRoot(document.getElementById("app")).render(<StudySession storage="account"/>);', resolveDir: process.cwd(), loader: "tsx" },
  bundle: true, write: false, outfile: "test.js", platform: "browser", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  loader: { ".woff": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl" },
});
const js = bundle.outputFiles.find(f => f.path.endsWith(".js")).text;
const server = createServer((req, res) => {
  res.setHeader("Content-Type", req.url === "/test.js" ? "text/javascript" : "text/html");
  res.end(req.url === "/test.js" ? js : '<!doctype html><meta charset="utf-8"><div id="app"></div><script src="/test.js"></script>');
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  let finish;
  const pending = new Promise(resolve => { finish = resolve; });
  let posted;
  await page.route("**/api/attempts", async route => {
    if (route.request().method() === "GET") return route.fulfill({ json: [] });
    posted = route.request().postDataJSON();
    await pending;
    await route.fulfill({ json: { saved: true, attempt: posted } });
  });
  await page.goto("http://127.0.0.1:" + server.address().port);
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "核对答案", exact: true }).click();
  await page.getByRole("button", { name: "确认并保存记录" }).click();
  await expect(page.getByLabel("选择专项")).toBeDisabled();
  await expect(page.getByLabel("记录本次情况")).toBeDisabled();
  finish();
  await expect(page.getByText("已保存，复习已安排。")).toBeVisible();
  assert.equal(posted.topic, "model");
  await page.getByLabel("选择专项").selectOption("sets");
  await expect(page.getByRole("button", { name: "核对答案", exact: true })).toBeVisible();
  await expect(page.getByText("已保存，复习已安排。")).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log("PASS: pending account save locks topic and attribution; next topic starts unsaved.");
} finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
