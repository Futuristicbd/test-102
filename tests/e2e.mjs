// End-to-end checks against a running server with a fresh database.
// Usage: BASE_URL=http://localhost:3000 SUPERADMIN_USERNAME=.. SUPERADMIN_PASSWORD=.. npm run test:e2e
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright-core";
import sharp from "sharp";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR;
const SUPER = { username: process.env.SUPERADMIN_USERNAME, password: process.env.SUPERADMIN_PASSWORD };
if (SHOTS) await mkdir(SHOTS, { recursive: true });

const png = (svg) => sharp(Buffer.from(svg)).png().toBuffer();
const frameFile = async (color, height = 1200) => ({
  name: "frame.png",
  mimeType: "image/png",
  buffer: await png(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}"><path fill-rule="evenodd" d="M0 0h1200v${height}H0z M100 100h1000v900H100z" fill="${color}"/></svg>`,
  ),
});

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" });
const problems = [];
async function newPage(options = {}) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 390, height: 844 }, ...options });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  page.on("dialog", (d) => d.accept(d.type() === "prompt" ? "test note" : undefined));
  return page;
}
const shot = async (page, name) => {
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(wide <= 0, `${name}: page scrolls sideways by ${wide}px`);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: true });
};
let count = 0;
async function check(name, fn) {
  await fn();
  console.log(`ok ${++count} ${name}`);
}
const call = (page, url, method, data, headers = {}) =>
  page.request.fetch(url, { method, headers: { origin: BASE, ...headers }, ...(data !== undefined && { data }) });
const errorOf = async (res) => `${res.status()} ${(await res.json()).error}`;
const login = async (page, { username, password }) => {
  await page.goto("/login");
  await page.fill("[name=username]", username);
  await page.fill("[name=password]", password);
  await page.click("form .btn.primary");
};

const anon = await newPage();
let slug, manageUrl, publicId;

await check("home page works on a phone", async () => {
  await anon.goto("/");
  await anon.waitForLoadState("networkidle");
  await shot(anon, "home-mobile");
  await anon.setInputFiles("[data-testid=hero-photo]", {
    name: "me.jpg",
    mimeType: "image/jpeg",
    buffer: await sharp({ create: { width: 600, height: 800, channels: 3, background: "#ff0000" } }).jpeg().toBuffer(),
  });
  await anon.waitForFunction(() =>
    [...document.querySelectorAll(".hero-wall canvas")].every((c) => {
      const [r, g] = c.getContext("2d").getImageData(c.width / 2, c.height * 0.45, 1, 1).data;
      return r > 240 && g < 20;
    }),
  );
});

await check("anyone can make a frame and launch a campaign without an account", async () => {
  await anon.goto("/create");
  await anon.fill(".input-big", "বিজয় দিবস ২০২৬");
  await anon.getByRole("button", { name: "এখানেই ফ্রেম বানান" }).click();
  await shot(anon, "maker-mobile");
  await anon.getByRole("button", { name: "এই ফ্রেম যোগ করুন" }).click();
  await anon.waitForSelector(".frame-list li");
  await anon.getByRole("button", { name: "এটার portrait সাইজও বানান" }).click();
  await anon.waitForFunction(() => document.querySelector(".maker canvas").height === 1350);
  await shot(anon, "maker-portrait-mobile");
  await anon.getByRole("button", { name: "এই ফ্রেম যোগ করুন" }).click();
  await anon.waitForSelector(".frame-list li:nth-child(2)");
  await anon.setInputFiles("[data-testid=frame]", await frameFile("#0a6bb8"));
  await anon.waitForSelector(".frame-list li:nth-child(3)");
  await anon.setInputFiles("[data-testid=frame]", await frameFile("#0f6b4f", 1500));
  await anon.waitForSelector(".frame-list li:nth-child(4)");
  await anon.fill(".caption-input textarea", "বিজয়ের শুভেচ্ছা! #বিজয়দিবস");
  await shot(anon, "create-mobile");
  await anon.click(".submit .btn");
  await anon.waitForSelector(".launched");
  await shot(anon, "launched-mobile");
  slug = (await anon.inputValue(".link-box input")).split("/c/")[1];
  await anon.getByRole("button", { name: "গোপন লিংক কপি" }).click();
  manageUrl = await anon.evaluate(() => navigator.clipboard.readText());
  assert.match(manageUrl, /\/manage\/[\w-]{32}$/);
  publicId = (await anon.evaluate(() => JSON.parse(localStorage["my-campaigns"])))[0].id;
});

const guest = await newPage();
await check("a visitor adds a photo, switches frame, adjusts and downloads square 1080x1080 and portrait 1080x1350 with the caption", async () => {
  await guest.goto(`/c/${slug}`);
  await guest.setInputFiles("[data-testid=photo]", {
    name: "me.jpg",
    mimeType: "image/jpeg",
    buffer: await sharp({ create: { width: 900, height: 1600, channels: 3, background: "#ff0000" } }).jpeg().toBuffer(),
  });
  await guest.waitForSelector(".tools");
  await guest.click(".frames button:nth-of-type(3)");
  await guest.waitForLoadState("networkidle");
  const box = await guest.locator(".editor canvas").boundingBox();
  await guest.mouse.move(box.x + 150, box.y + 150);
  await guest.mouse.down();
  await guest.mouse.move(box.x + 180, box.y + 170, { steps: 4 });
  await guest.mouse.up();
  await guest.getByRole("button", { name: "ঘোরান" }).click();
  await guest.getByRole("button", { name: "আগের মতো" }).click();
  const [download] = await Promise.all([guest.waitForEvent("download"), guest.click(".editor-side .btn.primary")]);
  assert.equal(download.suggestedFilename(), `${slug}.png`);
  const verify = async (path, size, frameColor) => {
    const { data, info } = await sharp(path).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], size);
    const at = (x, y) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)];
    const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 12);
    assert.ok(near(at(540, 400), [254, 0, 0]), `photo shows in the window: ${at(540, 400)}`);
    assert.ok(near(at(20, 20), frameColor), `the chosen frame is on top: ${at(20, 20)}`);
    assert.ok(near(at(540, size[1] - 20), frameColor), `the frame reaches the bottom: ${at(540, size[1] - 20)}`);
  };
  await verify(await download.path(), [1080, 1080], [10, 107, 184]);
  await guest.waitForSelector(".result[open]");
  assert.equal(await guest.evaluate(() => navigator.clipboard.readText()), "বিজয়ের শুভেচ্ছা! #বিজয়দিবস");
  await shot(guest, "result-mobile");
  await guest.getByRole("button", { name: "বন্ধ করুন" }).click();
  await guest.click(".frames button:nth-of-type(4)");
  await guest.waitForFunction(() => document.querySelector(".editor canvas").height === 1350);
  await guest.waitForLoadState("networkidle");
  const [tall] = await Promise.all([guest.waitForEvent("download"), guest.click(".editor-side .btn.primary")]);
  await verify(await tall.path(), [1080, 1350], [15, 107, 79]);
  await guest.waitForSelector(".result[open]");
  await shot(guest, "result-portrait-mobile");
  await guest.getByRole("button", { name: "বন্ধ করুন" }).click();
  await guest.click(".frames button:nth-of-type(2)");
  await guest.waitForLoadState("networkidle");
  await shot(guest, "campaign-mobile");
});

await check("link previews have a title and a JPEG image", async () => {
  const html = await (await guest.request.get(`/c/${slug}`)).text();
  assert.match(html, /property="og:title" content="বিজয় দিবস ২০২৬"/);
  assert.match(html, /property="og:image" content="[^"]*\/api\/og\//);
  const og = await guest.request.get(`/api/og/${slug}`);
  assert.equal(og.headers()["content-type"], "image/jpeg");
  if (SHOTS) await sharp(await og.body()).toFile(`${SHOTS}/og.jpg`);
});

await check("the server refuses bad images", async () => {
  const send = (body) => guest.request.post("/api/frames", { data: body, headers: { origin: BASE } });
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>');
  assert.equal(await errorOf(await send(svg)), "400 imageType");
  assert.equal(await errorOf(await send(await png('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><path d="M0 0h500v500H0z"/></svg>'))), "400 imageOpaque");
  assert.equal(await errorOf(await send(await png('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="300"/>'))), "400 imageShape");
});

await check("strangers can't change a campaign, the private link can", async () => {
  assert.equal(await errorOf(await call(guest, `/api/campaigns/${publicId}`, "DELETE")), "404 notFound");
  assert.equal(await errorOf(await call(guest, `/api/campaigns/${publicId}`, "DELETE", undefined, { "x-manage-key": "wrong" })), "404 notFound");
  const evil = await guest.request.post("/api/campaigns", { data: {}, headers: { origin: "https://evil.example" } });
  assert.equal(await errorOf(evil), "403 forbidden");
  await anon.goto(manageUrl);
  assert.match(await anon.innerText(".stats"), /২/); // two downloads counted
  await anon.fill(".input-big", "বিজয় দিবস, নতুন নাম");
  await anon.click(".submit .btn");
  await anon.waitForSelector(".submit .ok");
  await shot(anon, "manage-mobile");
  await guest.goto(`/c/${slug}`);
  assert.equal(await guest.innerText("h1"), "বিজয় দিবস, নতুন নাম");
  await anon.getByRole("button", { name: "সাময়িক বন্ধ" }).click();
  await anon.getByRole("button", { name: "আবার চালু করুন" }).waitFor();
  assert.equal((await guest.goto(`/c/${slug}`)).status(), 404);
  await anon.getByRole("button", { name: "আবার চালু করুন" }).click();
  await anon.getByRole("button", { name: "সাময়িক বন্ধ" }).waitFor();
  assert.equal((await guest.goto(`/c/${slug}`)).status(), 200);
});

const boss = await newPage({ viewport: { width: 1280, height: 800 } });
await check("the super admin logs in and must change the first password", async () => {
  await login(boss, { ...SUPER, password: "wrong-password" });
  await boss.waitForSelector(".error");
  await login(boss, SUPER);
  await boss.waitForURL("**/staff/account");
  assert.equal(await errorOf(await call(boss, "/api/settings", "PUT", {})), "403 forbidden");
  await boss.fill("[name=current]", SUPER.password);
  await boss.fill("[name=next]", "boss-new-password");
  await boss.click("form .btn.primary");
  await boss.waitForURL("**/staff");
});

const admin = await newPage({ viewport: { width: 1280, height: 800 } });
let adminUrl;
await check("the super admin adds an admin, who logs in with the one-time password", async () => {
  await boss.goto("/staff/admins");
  await boss.fill("[name=displayName]", "রাফি");
  await boss.fill("[name=username]", "rafi");
  await boss.click(".inline-form .btn");
  const password = await boss.innerText("[data-testid=temp-password]");
  await boss.waitForSelector(".rows a");
  await shot(boss, "admins");
  adminUrl = await boss.getAttribute(".rows a", "href");
  await login(admin, { username: "rafi", password });
  await admin.waitForURL("**/staff/account");
  await admin.fill("[name=current]", password);
  await admin.fill("[name=next]", "rafi-new-password");
  await admin.click("form .btn.primary");
  await admin.waitForURL("**/staff");
});

const makeEvent = async (page, title, link) => {
  await page.goto("/create");
  await page.fill(".input-big", title);
  await page.setInputFiles("[data-testid=frame]", await frameFile("#c2185b"));
  await page.waitForSelector(".frame-list li");
  await page.click("summary");
  await page.fill(".prefixed input", link);
  await page.click(".submit .btn");
};
let adminCampaign;
await check("an admin makes a separate page for each event", async () => {
  await makeEvent(admin, "Campus Fest", "campus-fest");
  await admin.waitForSelector(".launched");
  await makeEvent(admin, "Rafi's Wedding", "campus-fest");
  assert.match(await admin.innerText(".submit .error"), /আগেই নেওয়া/);
  await admin.fill(".prefixed input", "rafi-wedding");
  await admin.click(".submit .btn");
  await admin.waitForSelector(".launched");
  await admin.goto("/staff");
  assert.equal(await admin.locator(".rows li").count(), 2);
  adminCampaign = (await admin.getAttribute(".rows a", "href")).split("/").pop();
  await shot(admin, "admin-list");
  assert.equal((await guest.goto("/c/rafi-wedding")).status(), 200);
});

await check("an admin can't reach other people's campaigns or super admin tools", async () => {
  assert.equal(await errorOf(await call(admin, `/api/campaigns/${publicId}`, "DELETE")), "404 notFound");
  assert.equal(await errorOf(await call(admin, "/api/settings", "PUT", {})), "403 forbidden");
  assert.equal(await errorOf(await call(admin, "/api/admins", "POST", {})), "403 forbidden");
  assert.equal((await admin.goto(`/staff/campaigns/${publicId}`)).status(), 404);
  await admin.goto("/staff/settings");
  assert.match(admin.url(), /\/staff$/);
});

await check("the super admin's limits are enforced by the server", async () => {
  await boss.goto(adminUrl);
  await boss.fill('input[type=number] >> nth=0', "2");
  await boss.selectOption("select >> nth=4", "true"); // needs approval
  await boss.click("form.stack > .btn.primary");
  await boss.waitForSelector(".ok");
  await shot(boss, "admin-limits");
  await makeEvent(admin, "Third", "third-event");
  assert.match(await admin.innerText(".submit .error"), /সীমা পূর্ণ/);
});

await check("with approval on, edits go back to review until the super admin approves", async () => {
  await admin.goto(`/staff/campaigns/${adminCampaign}`);
  await admin.click(".submit .btn");
  await admin.waitForSelector(".submit .ok");
  assert.equal((await guest.goto("/c/rafi-wedding")).status(), 404);
  await boss.goto("/staff/all?status=pending");
  await shot(boss, "moderation");
  await boss.getByRole("button", { name: "অনুমোদন", exact: true }).click();
  await boss.waitForSelector(".rows li", { state: "detached" });
  assert.equal((await guest.goto("/c/rafi-wedding")).status(), 200);
});

await check("a reported campaign shows up for the super admin, who can take it down", async () => {
  await guest.goto(`/c/${slug}`);
  await guest.getByRole("button", { name: "রিপোর্ট করুন" }).click();
  await guest.getByRole("button", { name: "রিপোর্ট পাঠান" }).click();
  await guest.getByText("রিপোর্ট পাওয়া গেছে").waitFor();
  const frame = await guest.locator(".frames img").first().getAttribute("src");
  await boss.goto("/staff/all?status=reported");
  await boss.getByRole("button", { name: "সরিয়ে দিন" }).click();
  await boss.waitForSelector(".rows li", { state: "detached" });
  assert.equal((await guest.goto(`/c/${slug}`)).status(), 404);
  assert.equal((await guest.request.get(frame)).status(), 404);
  assert.equal(await errorOf(await call(anon, `/api/campaigns/${publicId}`, "PATCH", { paused: false }, { "x-manage-key": manageUrl.split("/").pop() })), "403 forbidden");
});

await check("disabling an admin logs them out and hides their campaigns", async () => {
  await boss.goto(adminUrl);
  await boss.getByRole("button", { name: "Admin বন্ধ করুন" }).click();
  await boss.getByRole("button", { name: "আবার চালু করুন" }).waitFor();
  await admin.goto("/staff");
  assert.match(admin.url(), /\/login$/);
  assert.equal((await guest.goto("/c/rafi-wedding")).status(), 404);
  await boss.getByRole("button", { name: "আবার চালু করুন" }).click();
  await boss.getByRole("button", { name: "Admin বন্ধ করুন" }).waitFor();
  assert.equal((await guest.goto("/c/rafi-wedding")).status(), 200);
});

await check("the super admin can close public creation and rename the site", async () => {
  await boss.goto("/staff/settings");
  await shot(boss, "settings");
  await boss.getByLabel("সাইটের নাম").fill("ইভেন্ট ফ্রেম");
  await boss.getByLabel("অ্যাকাউন্ট ছাড়াই যে কেউ ক্যাম্পেইন বানাতে পারবেন").uncheck();
  await boss.click("form.stack > .btn.primary");
  await boss.waitForSelector(".ok");
  await guest.goto("/");
  assert.equal(await guest.innerText(".brand"), "ইভেন্ট ফ্রেম");
  assert.equal(await guest.locator('a[href="/create"]').count(), 0);
  assert.equal(await errorOf(await call(guest, "/api/campaigns", "POST", {})), "403 closed");
  assert.equal(await errorOf(await call(guest, "/api/frames", "POST", Buffer.from("x"))), "403 closed");
  await boss.getByLabel("সাইটের নাম").fill("FrameMela");
  await boss.getByLabel("অ্যাকাউন্ট ছাড়াই যে কেউ ক্যাম্পেইন বানাতে পারবেন").check();
  await boss.click("form.stack > .btn.primary");
  await boss.waitForSelector(".ok");
});

await check("deleting a campaign removes its page and frames", async () => {
  const c = await guest.goto("/c/campus-fest");
  assert.equal(c.status(), 200);
  await guest.waitForLoadState("networkidle");
  const src = await guest.evaluate(() => performance.getEntriesByType("resource").map((r) => r.name).find((n) => n.includes("/api/frames/")));
  await login(admin, { username: "rafi", password: "rafi-new-password" });
  await admin.waitForURL("**/staff");
  await admin.click(".rows li:nth-child(2) a");
  await admin.getByRole("button", { name: "মুছে ফেলুন" }).click();
  await admin.waitForURL("**/staff");
  assert.equal((await guest.goto("/c/campus-fest")).status(), 404);
  assert.equal((await guest.request.get(src)).status(), 404);
  await boss.goto("/staff/log");
  await shot(boss, "log");
});

await check("too many wrong passwords are blocked", async () => {
  let last;
  for (let i = 0; i < 6; i++) last = await call(guest, "/api/login", "POST", { username: "rafi", password: "nope" });
  assert.equal(await errorOf(last), "429 tooMany");
});

await check("English and desktop layouts", async () => {
  const page = await newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await shot(page, "home-desktop");
  await page.getByRole("button", { name: "English" }).click();
  await page.getByText("Create a campaign").waitFor();
  await page.goto("/c/rafi-wedding");
  await page.waitForLoadState("networkidle");
  await shot(page, "campaign-desktop-en");
  await page.goto("/explore");
  await shot(page, "explore-en");
});

assert.deepEqual(problems, [], "no script errors in the browser");
await browser.close();
console.log(`\n${count} checks passed`);
