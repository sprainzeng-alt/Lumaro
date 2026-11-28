import { pathToFileURL } from "node:url";
import path from "node:path";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  const offline = process.argv[2] === "--offline";
  const base = offline
    ? pathToFileURL(
        path.resolve(process.argv[3] || "artifacts/打开学习系统.html"),
      ).href + "#"
    : (process.argv[2] ?? "http://127.0.0.1:3040");
  if (offline) await context.setOffline(true);
  await page.goto(base);
  await page.getByRole("heading",{name:"数学学习工作台"}).waitFor();
  assert.equal(await page.getByRole("link",{name:/资料库/}).count(),0);
  assert.equal(await page.locator("#corpus").count(),0);
  await page.getByRole("link", { name: "开始专项练习" }).click();
  await page.getByRole("radio").first().check();
  await page.getByRole("button", { name: "核对答案" }).click();
  await page.getByRole("heading", {name:/答对了|答错了/}).waitFor();
  assert.equal(await page.getByText("查看完整解析",{exact:true}).count(),1);
  await page.getByText("查看解题提示",{exact:true}).click();
  await page.getByLabel("记录本次情况").selectOption("建模困难");
  await page.getByRole("button", { name: "确认并保存记录" }).click();
  await page.getByRole("link", { name: "查看学习分析" }).click();
  await page.waitForURL("**/analysis");
  await page.reload();
  await page.getByRole("button", { name: "生成复习建议" }).click();
  await page.getByRole("button", { name: "确认本次计划" }).click();
  await page.reload();
  await page.getByRole("link", { name: "去练一题" }).waitFor();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出 Markdown" }).click();
  assert.equal((await download).suggestedFilename(), "专项学习记录.md");
  await page.locator("summary").filter({hasText:/分段利润建模/}).first().click();
  await page.getByText("归因：建模困难").waitFor();
  await page.getByRole("link", { name: "重练该知识点" }).click();
  await page.getByText(/每份再扣4元配送费/).waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    "mobile overflow",
  );
  await page.goto(base + "/learn");
  const canvasData = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 240;
    c.height = 90;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 240, 90);
    ctx.fillStyle = "black";
    ctx.font = "28px sans-serif";
    ctx.fillText("x + y = 2", 10, 45);
    return c.toDataURL("image/png").split(",")[1];
  });
  await page.getByLabel("从相册选图").setInputFiles({
    name: "math.png",
    mimeType: "image/png",
    buffer: Buffer.from(canvasData, "base64"),
  });
  const image = page.getByRole("img", { name: "题图 1" });
  await image.waitFor();
  const original = await image.getAttribute("src");
  const rect = await image.boundingBox();
  await page.mouse.move(rect.x + 8, rect.y + 5);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.7, rect.y + rect.height * 0.8, {
    steps: 5,
  });
  await page.mouse.up();
  await page.getByRole("button", { name: "裁剪选区" }).click();
  await page.waitForFunction(
    (src) =>
      document.querySelector(".crop-surface img")?.getAttribute("src") !== src,
    original,
  );
  await page.getByRole("button", { name: "恢复整图" }).click();
  assert.equal(await image.getAttribute("src"), original);
  await page.getByLabel("题干", { exact: true }).fill("求集合交集");
  await page.getByRole("button", { name: "保存本机草稿" }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "已保存到本浏览器" })
    .waitFor();
  await page.reload();
  await page.waitForFunction(
    () => document.querySelector("textarea")?.value === "求集合交集",
  );
  assert.equal(await image.getAttribute("src"), original);
  await page.getByLabel("错因或收获（选填）").fill("符号判断");
  await page.getByRole("button", { name: "确认归档此题" }).click();
  await page.getByText("已归档到本机错题本。").waitFor();
  await page.getByRole("link", { name: "打开错题本" }).click();
  await page.getByText("自录题 · 求集合交集").click();
  await page.getByLabel("我的错因或收获").fill("漏看端点");
  await page.getByRole("button", { name: "保存归因" }).click();
  await page.getByText("归因已保存。").waitFor();
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(base+"/materials/pep-a1?page=17");
  await page.getByRole("heading",{name:"数学学习工作台"}).waitFor();
  await page.goto(base+"/learn?source=pep-a1&page=17");
  await page.getByRole("heading",{name:"拍照与文字问答"}).waitFor();
  assert.equal(await page.getByLabel("在下框选中要问的文字").count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"desktop overflow");
  console.log("PASS: practice, review, drafts, photos, retired material routes and student navigation");
} finally {
  await browser.close();
}
