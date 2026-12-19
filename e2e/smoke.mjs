// Smoke test against a running app: BASE_URL=http://localhost:3000 CHROME_PATH=/path/to/chrome npm run e2e
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
const page = await browser.newPage();
const title = `テスト ${Date.now()}`;

try {
  await page.goto(base);
  await page.fill('input[name="title"]', title);
  await page.fill('textarea[name="body"]', "最初の投稿です");
  await page.click("text=スレッドを作成");
  await page.waitForURL(/\/threads\/\d+$/);
  assert.equal(await page.textContent("h1"), title);

  await page.fill('input[name="author"]', "Koji");
  await page.fill('textarea[name="body"]', "2つ目の投稿\n改行あり");
  await page.click('button:has-text("書き込む")');
  await page.locator(".posts li").nth(1).waitFor();
  assert.match(await page.locator(".posts li").nth(1).innerText(), /Koji[\s\S]*2つ目の投稿\n改行あり/);
  assert.equal(await page.inputValue('textarea[name="body"]'), "", "form resets after posting");

  // Empty body: the browser blocks it, so remove `required` to exercise server validation.
  await page.evaluate(() => document.querySelector('textarea[name="body"]').removeAttribute("required"));
  await page.fill('textarea[name="body"]', "   ");
  await page.click('button:has-text("書き込む")');
  assert.equal(await page.locator(".form .error").innerText(), "本文を入力してください");

  // Favorite the 2nd post, see it on /favorites, then unfavorite it there.
  await page.locator(".posts li").nth(1).locator(".fav-button").click();
  await page.locator(".posts li").nth(1).locator('.fav-button[aria-pressed="true"]').waitFor();
  await page.goto(base + "/favorites");
  assert.match(await page.locator(".posts").innerText(), /2つ目の投稿/);
  await page.locator(".posts li", { hasText: "2つ目の投稿" }).locator(".fav-button").click();
  await page.locator(".posts li", { hasText: "2つ目の投稿" }).waitFor({ state: "detached" });
  await page.goto(base);
  await page.click(`text=${title}`);
  await page.waitForURL(/\/threads\/\d+$/);
  assert.equal(await page.locator('.fav-button[aria-pressed="true"]').count(), 0, "unfavorited on /favorites");

  await page.locator(".posts li").nth(1).locator("text=削除").click();
  await page.waitForFunction(() => document.querySelectorAll(".posts li").length === 1);

  await page.goto(base);
  assert.ok(await page.locator(`text=${title}`).isVisible(), "thread is listed on the top page");

  await page.click(`text=${title}`);
  await page.locator(".posts li").first().locator("text=削除").click();
  await page.waitForURL(base + "/");
  assert.equal(await page.locator(`text=${title}`).count(), 0, "deleting the last post removes the thread");
  console.log("e2e smoke: OK");
} finally {
  await page.screenshot({ path: "/tmp/bbs-final.png", fullPage: true }).catch(() => {});
  await browser.close();
}
