// Isolated component browser checks. Requests below are explicit test fixtures,
// never model responses shown by the application in normal use.
import { build } from "esbuild";
import { createServer } from "node:http";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const bundle = await build({
  stdin: { contents: 'import React from "react"; import {createRoot} from "react-dom/client"; import {Tutor} from "./src/components/tutor"; createRoot(document.getElementById("app")).render(<Tutor enabled localNotebook draftKey="test" currentUnit=""/>);', resolveDir: process.cwd(), loader: "tsx" },
  bundle: true, write: false, outfile: "test.js", platform: "browser", jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"', "process.env": "{}" },
  loader: { ".woff": "dataurl", ".woff2": "dataurl", ".ttf": "dataurl" },
});
const js = bundle.outputFiles.find((f) => f.path.endsWith(".js")).text;
const css = bundle.outputFiles.find((f) => f.path.endsWith(".css")).text;
const server = createServer((req, res) => {
  res.setHeader("Content-Type", req.url === "/test.js" ? "text/javascript" : "text/html");
  res.end(req.url === "/test.js" ? js : `<!doctype html><meta charset="utf-8"><style>${css}</style><div id="app"></div><script src="/test.js"></script>`);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.on("pageerror", (error) => console.error("Browser:", error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  const question = page.getByRole("textbox", { name: "题干", exact: true });
  await question.fill("计算分式");
  let requests = 0;
  let response = "success";
  await page.route("**/api/tutor", async (route) => {
    requests++;
    if (response === "wait") return;
    await route.fulfill({ status: response === "error" ? 502 : 200, contentType: "application/json", body: JSON.stringify(response === "error" ? { error: "测试网络失败" } : { reply: '测试讲解 $\\frac{1}{2}$ <img src=x onerror=alert(1)> $$x^2$$' }) });
  });
  const send = page.getByRole("button", { name: "发送给模型" });
  await send.click();
  await page.waitForTimeout(300);

  await page.locator(".katex").first().waitFor();
  assert.equal(await page.locator(".math-content img").count(), 0);
  assert.equal(await page.locator(".katex-display").count(), 1);
  response = "error";
  await send.click();
  await page.getByText("测试网络失败", { exact: true }).waitFor();
  assert.equal(await question.inputValue(), "计算分式");
  assert.equal(await page.locator(".katex-display").count(), 1);
  response = "wait";
  const before = requests;
  await send.evaluate((el) => { el.click(); el.click(); });
  await page.getByRole("button", { name: "取消等待" }).click();
  await page.getByText(/已取消等待/).waitFor();
  assert.equal(requests, before + 1);
  assert.equal(await page.locator(".katex-display").count(), 1);
  await page.clock.install();
  await send.click();
  await page.clock.fastForward(76000);
  await page.getByText(/等待超过75秒/).waitFor();
  assert.equal(await question.inputValue(), "计算分式");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1kAAAAASUVORK5CYII=", "base64");
  await page.getByLabel("从相册选图").setInputFiles({ name: "test.png", mimeType: "image/png", buffer: png });
  await page.getByText("已添加1张图片。请检查公式和文字是否清晰。", { exact: true }).waitFor();
  assert.equal(await page.locator(".photo-item").count(), 1);
  await page.locator(".photo-item img").evaluate((img) => img.dispatchEvent(new Event("error")));
  await page.getByText(/图1加载失败/).waitFor();
  await page.getByRole("button", { name: "移除", exact: true }).click();
  assert.equal(await page.locator(".photo-item").count(), 0);
  console.log("PASS: math rendering/XSS, failed-response retention, cancel, duplicate guard, timeout, image upload/error/remove");
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

