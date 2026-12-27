/**
 * Poytaxt Mall Portal — Production-Grade E2E Smoke & Contract Suite (10 checks)
 *
 * Usage:
 *   BASE_URL=https://poytaxt-mall-portal-demo.vercel.app \
 *   API_URL=https://poytaxt-mall-portal-demo-production.up.railway.app \
 *   node frontend/e2e/smoke.mjs
 */

import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// Resolve playwright from frontend/node_modules, root, or scripts/demo/node_modules
let chromium;
for (const candidate of [
  "playwright",
  path.resolve(__dirname, "../../scripts/demo/node_modules/playwright"),
]) {
  try {
    ({ chromium } = require(candidate));
    break;
  } catch {
    // try next
  }
}
if (!chromium) {
  console.error("Playwright not found. Install with: npm i -D playwright");
  process.exit(1);
}

const BASE_URL = (
  process.env.BASE_URL || "https://poytaxt-mall-portal-demo.vercel.app"
).replace(/\/$/, "");
const API_URL = (
  process.env.API_URL || "https://poytaxt-mall-portal-demo-production.up.railway.app"
).replace(/\/$/, "");
const DEMO_ANALYST_USER = process.env.DEMO_ANALYST_USER || "demo_analyst";
const DEMO_ANALYST_PASS = process.env.DEMO_ANALYST_PASS || "";

const results = [];

async function runCheck(name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    const ms = Date.now() - t0;
    results.push({ name, ok: true, ms, detail: detail || "" });
    console.log(`PASS [${ms}ms] ${name}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    const ms = Date.now() - t0;
    const msg = err instanceof Error ? err.message : String(err);
    results.push({ name, ok: false, ms, detail: msg });
    console.error(`FAIL [${ms}ms] ${name} — ${msg}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function checkImagesLoaded(page) {
  // Wait briefly for lazy images in viewport & trigger eager decode
  await page.evaluate(async () => {
    const imgs = Array.from(document.querySelectorAll("img"));
    for (const img of imgs) {
      img.loading = "eager";
    }
    await Promise.all(
      imgs.map(
        (img) =>
          img.complete ||
          new Promise((res) => {
            img.addEventListener("load", res, { once: true });
            img.addEventListener("error", res, { once: true });
            setTimeout(res, 6000);
          })
      )
    );
  });
  const broken = await page.evaluate(() =>
    Array.from(document.querySelectorAll("img"))
      .filter((img) => img.offsetParent !== null && (!img.complete || img.naturalWidth === 0))
      .map((img) => img.getAttribute("src") || img.alt || "unknown")
  );
  return broken;
}

async function launchBrowser() {
  for (const opts of [{ headless: true }, { headless: true, channel: "chrome" }, { headless: true, channel: "msedge" }]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next browser channel
    }
  }
  throw new Error("No Chromium/Chrome/Edge executable found. Run: npx playwright install chromium");
}

const browser = await launchBrowser();

try {
  // 1. API Health & Version Contract
  await runCheck("1. API Health & DB Contract", async () => {
    const res = await fetch(`${API_URL}/api/health/`);
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert(data.status === "ok", `Unexpected status: ${data.status}`);
    assert(data.database === "ok", `Unexpected database: ${data.database}`);
    return `version=${data.version}, db=${data.database}`;
  });

  // 2. Home Page: Zero Console Errors, Zero Broken Images, Live Cyrillic Search
  await runCheck("2. Home Page + Live Cyrillic Search + Zero Broken Images", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    const badResponses = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    page.on("response", (r) => {
      if (r.url().startsWith(API_URL) && r.status() >= 400) {
        badResponses.push(`${r.status()} ${r.url()}`);
      }
    });

    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("h1", { timeout: 10000 });
    const broken = await checkImagesLoaded(page);
    assert(broken.length === 0, `Broken images on Home: ${broken.join(", ")}`);
    assert(pageErrors.length === 0, `Uncaught JS errors: ${pageErrors.join(" | ")}`);
    assert(badResponses.length === 0, `Failed API calls: ${badResponses.join(" | ")}`);

    // Test Hero live search with Cyrillic Uzbek ("оёқ")
    const searchInput = page.locator("input[type='search'], input[placeholder*='qidir' i], input[placeholder*='Do' i]").first();
    await searchInput.fill("оёқ");
    await page.waitForTimeout(700);
    const bodyText = await page.locator("body").innerText();
    assert(
      /Passo|SportLine|Urban Kicks/i.test(bodyText),
      "Cyrillic search 'оёқ' did not surface footwear stores"
    );
    await ctx.close();
    return "0 JS errors, 0 broken images, Cyrillic search OK";
  });

  // 3. Stores Catalog: 26 Stores, 26/26 Unique Covers, Zero Broken Images
  await runCheck("3. Stores Catalog (26/26 Unique Covers & All Loaded)", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/stores`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("article img", { timeout: 15000 });
    const broken = await checkImagesLoaded(page);
    assert(broken.length === 0, `Broken images on /stores: ${broken.join(", ")}`);

    const srcs = await page.evaluate(() =>
      Array.from(document.querySelectorAll("article img")).map((i) => i.getAttribute("src") || "")
    );
    assert(srcs.length >= 26, `Expected >=26 stores, got ${srcs.length}`);
    const unique = new Set(srcs);
    assert(
      unique.size === srcs.length,
      `Duplicate store cover images detected: ${unique.size}/${srcs.length} unique`
    );
    await ctx.close();
    return `${unique.size}/${srcs.length} unique store covers loaded`;
  });

  // 4. Domain-Aware Store Details (Cinema, Food Portions, Gallery)
  await runCheck("4. Domain Store Details (Cinema, Choyxona Portions, Passo Gallery)", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();

    // Cinema
    await page.goto(`${BASE_URL}/stores/poytaxt-cinema`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("h1", { timeout: 10000 });
    const cinemaText = await page.locator("body").innerText();
    assert(/Seanslar va chiptalar|Сеансы и билеты/i.test(cinemaText), "Cinema missing domain heading");
    assert(/Kino chiptasi|Билет в кино/i.test(cinemaText), "Cinema has no seeded ticket offerings (run seed_demo on Railway!)");

    // Choyxona Loft
    await page.goto(`${BASE_URL}/stores/choyxona-loft`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("h1", { timeout: 10000 });
    const foodText = await page.locator("body").innerText();
    assert(/Menyu va narxlar|Меню и цены/i.test(foodText), "Food store missing menu heading");

    // Passo 4-photo gallery
    await page.goto(`${BASE_URL}/stores/passo`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("h1", { timeout: 10000 });
    const thumbBtns = await page.locator("section button img").count();
    assert(thumbBtns >= 2, `Expected interactive store gallery thumbnails on /stores/passo, got ${thumbBtns}`);
    await ctx.close();
    return `Cinema tickets OK, Food menu OK, Passo gallery (${thumbBtns} thumbs) OK`;
  });

  // 5. Interactive 2D Floor Map: Strict 1-2-3 Ordering + Route
  await runCheck("5. 2D Floor Map (Strict 1-2-3 Floor Order & SVG Route)", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/map`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForSelector("svg", { timeout: 15000 });

    const floorButtons = await page.evaluate(() =>
      Array.from(document.querySelectorAll("button"))
        .map((b) => (b.textContent || "").trim())
        .filter((t) => /^\d-qavat$|^\d-й этаж$/i.test(t))
    );
    assert(floorButtons.length === 3, `Expected 3 floor tabs, got: ${JSON.stringify(floorButtons)}`);
    const nums = floorButtons.map((t) => Number(t[0]));
    assert(
      nums[0] === 1 && nums[1] === 2 && nums[2] === 3,
      `Floors out of order! Got: ${floorButtons.join(" -> ")}`
    );

    // Switch to 2-qavat and ensure map updates
    await page.locator("button", { hasText: /2-qavat|2-й этаж/ }).first().click();
    await page.waitForTimeout(500);
    const mapText = await page.locator("body").innerText();
    assert(/Navbahor Silk|Sartoria|Urban Kicks/i.test(mapText), "2nd floor stores did not load");
    await ctx.close();
    return `Floors order: ${floorButtons.join(" · ")}`;
  });

  // 6. Products + Variant Picker + Cart Persistence
  await runCheck("6. Products -> Variant -> Add to Cart -> /cart Persistence", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/products`, { waitUntil: "networkidle", timeout: 30000 });
    const firstProdLink = page.locator("a[href^='/products/']").first();
    await firstProdLink.waitFor({ timeout: 15000 });
    await firstProdLink.click();
    await page.waitForURL(/\/products\/\d+/, { timeout: 15000 });
    await page.waitForSelector("h1", { timeout: 10000 });

    const addBtn = page.locator("button", { hasText: /Savatga|В корзину/i }).first();
    await addBtn.click();
    await page.waitForTimeout(300);

    await page.goto(`${BASE_URL}/cart`, { waitUntil: "networkidle", timeout: 20000 });
    const cartText = await page.locator("body").innerText();
    assert(!/Savat bo'sh|Корзина пуста/i.test(cartText), "Cart is empty after adding a product");
    await ctx.close();
    return "Add-to-cart & /cart persistence OK";
  });

  // 7. Promos (No Expired Promos) & Events
  await runCheck("7. Promos (No Expired Leaked) & Events Page", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/promos`, { waitUntil: "networkidle", timeout: 30000 });
    const promoText = await page.locator("body").innerText();
    assert(!/tugagan|завершена/i.test(promoText), "Expired demo promo leaked onto /promos!");
    const promoBroken = await checkImagesLoaded(page);
    assert(promoBroken.length === 0, `Broken images on /promos: ${promoBroken.join(", ")}`);

    await page.goto(`${BASE_URL}/events`, { waitUntil: "networkidle", timeout: 30000 });
    const evCount = await page.locator("article").count();
    assert(evCount >= 1, "No events rendered on /events");
    await ctx.close();
    return `Active promos clean, ${evCount} events rendered`;
  });

  // 8. Bilingual UZ <-> RU Switch + SEO Contracts
  await runCheck("8. Bilingual UZ <-> RU Switch + robots.txt & sitemap.xml", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
    await page.locator("header button", { hasText: /^RU$/ }).first().click();
    await page.waitForTimeout(300);
    const ruText = await page.locator("header").innerText();
    assert(/Магазины|Карта|Акции/i.test(ruText), "RU language switch did not update header");

    const robots = await fetch(`${BASE_URL}/robots.txt`);
    assert(robots.status === 200, `robots.txt returned ${robots.status}`);
    const sitemap = await fetch(`${BASE_URL}/sitemap.xml`);
    assert(sitemap.status === 200, `sitemap.xml returned ${sitemap.status}`);
    const xml = await sitemap.text();
    assert(xml.includes("/stores"), "sitemap.xml missing /stores URLs");
    await ctx.close();
    return "RU switch OK, robots.txt & sitemap.xml 200 OK";
  });

  // 9. Mobile Viewport (390x844) Zero Horizontal Overflow + /mini Smoke
  await runCheck("9. Mobile Viewport (390x844) Zero Overflow & /mini App", async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    for (const route of ["/", "/stores", "/mini"]) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: "networkidle", timeout: 30000 });
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      assert(overflow <= 2, `Horizontal overflow on mobile ${route}: +${overflow}px`);
    }
    await ctx.close();
    return "0px overflow on /, /stores, /mini (390x844)";
  });

  // 10. Panel Auth Guard + RBAC + DEMO_SANDBOX_MODE Verification
  await runCheck("10. Panel Auth Redirect & RBAC / Sandbox Guard", async () => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}/panel`, { waitUntil: "networkidle", timeout: 30000 });
    await page.waitForURL(/\/panel\/login/, { timeout: 15000 });

    let detail = "Unauthenticated redirect to /panel/login OK";
    if (DEMO_ANALYST_PASS) {
      await page.locator("input[type='text'], input[name='username']").first().fill(DEMO_ANALYST_USER);
      await page.locator("input[type='password']").first().fill(DEMO_ANALYST_PASS);
      await page.locator("button[type='submit']").first().click();
      await page.waitForURL(/\/panel(\/analytics)?$/, { timeout: 15000 });
      const token = await page.evaluate(
        () => localStorage.getItem("poytaxt_panel_token") || sessionStorage.getItem("poytaxt_panel_token") || ""
      );
      assert(token.length > 10, "Login did not store auth token");

      // Verify Analyst cannot access /api/panel/users/ (RBAC 403)
      const usersRes = await fetch(`${API_URL}/api/panel/users/`, {
        headers: { Authorization: `Token ${token}` },
      });
      assert(usersRes.status === 403, `Expected 403 for analyst on /panel/users/, got ${usersRes.status}`);

      // Verify DEMO_SANDBOX_MODE blocks password change (403)
      const pwRes = await fetch(`${API_URL}/api/auth/change-password/`, {
        method: "POST",
        headers: {
          Authorization: `Token ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          current_password: DEMO_ANALYST_PASS,
          new_password: "ShouldBeBlocked123",
        }),
      });
      assert(pwRes.status === 403, `Expected 403 from DEMO_SANDBOX_MODE on change-password, got ${pwRes.status}`);
      detail += ", demo_analyst login + RBAC 403 + DEMO_SANDBOX_MODE 403 OK";
    }
    await ctx.close();
    return detail;
  });
} finally {
  await browser.close();
}

const passed = results.filter((r) => r.ok).length;
const failed = results.length - passed;
console.log(`\n=== E2E SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED ===`);
if (failed > 0) {
  process.exit(1);
}
