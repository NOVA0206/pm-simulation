// Plays all five rounds through the real screens in separate browser sessions, using the installed Chrome.
//   npm run test:browser   (needs Docker; add --no-build to reuse the last test build)
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { ADMIN, APP, startStack } from "./stack.mjs";

const shots = process.env.SHOTS_DIR || path.join(tmpdir(), "campusmate-shots");
mkdirSync(shots, { recursive: true });

let passed = 0;
const step = (label) => {
  passed++;
  console.log(`  ok  ${label}`);
};

const stack = await startStack({ build: !process.argv.includes("--no-build") });
const browser = await chromium.launch({ channel: "chrome" });
const problems = [];

async function session(name, viewport) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(30_000);
  page.on("pageerror", (e) => problems.push(`${name}: ${e.message}`));
  page.on("response", (r) => r.status() >= 500 && problems.push(`${name}: HTTP ${r.status()} ${r.url()}`));
  return page;
}

const shot = (page, name) => page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
const button = (page, name) => page.getByRole("button", { name });
/** Two-click confirm buttons keep their position, so click the same element twice. */
async function confirmClick(locator) {
  const handle = await locator.elementHandle();
  await handle.click();
  await handle.click();
}
const noSideScroll = async (page, label) => {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(extra <= 1, `${label} scrolls sideways by ${extra}px`);
};

const sentence = (key, team) => `${team} says the ${key} point matters because first year students miss classes often.`;

async function writeAll(page, team) {
  const fields = page.locator("textarea, input.input:not([type=radio])");
  for (let i = 0; i < (await fields.count()); i++) {
    const field = fields.nth(i);
    const id = await field.getAttribute("id");
    if (id === "productName") await field.fill(`${team} Radar`);
    else await field.fill(sentence(id, team));
  }
}

async function choose(page, round) {
  if (round === 1) {
    for (const t of [/miss important college announcements/, /cannot find classrooms/, /lose track of assignment/]) await button(page, t).click();
    await page.locator("input[name=primary]").first().check();
    await page.getByLabel("First-year student").check();
  }
  if (round === 2) {
    await button(page, "First-year student").click();
    await page.getByLabel("Problem 2 is the most important need").check();
  }
  if (round === 3) {
    const features = page.locator("section", { hasText: "Choose your features" });
    for (const t of [/^Classroom finder/, /^College announcements/, /^Assignment reminders/]) await features.getByRole("button", { name: t }).click();
    // The ranking chips are the second set of buttons with these names.
    for (const t of ["College announcements", "Classroom finder", "Assignment reminders"]) await features.getByRole("button", { name: t, exact: true }).click();
    await page.locator("input[name=firstFeature]").first().check();
  }
  if (round === 4) await button(page, "Our own response").click();
  // Round 5 arrives pre-filled with the Round 3 features.
}

async function playRound(page, team, round) {
  await page.getByText(`Round ${round} of 5`).waitFor();
  await choose(page, round);
  await writeAll(page, team);
  await noSideScroll(page, `round ${round} form (${team})`);
  await shot(page, `${team}-round${round}`);
  await confirmClick(button(page, round === 5 ? "Launch your product" : "Submit round"));
  await page.getByText("Your response has been submitted successfully.").waitFor();
}

try {
  const admin = await session("admin", { width: 1366, height: 800 });
  const phone = await session("phone team", { width: 375, height: 740 });
  const laptop = await session("laptop team", { width: 1280, height: 800 });

  await admin.goto(`${APP}/admin`);
  await admin.getByLabel("Email").fill(ADMIN.email);
  await admin.getByLabel("Password").fill(ADMIN.password);
  await button(admin, "Sign in").click();
  await button(admin, "Open registration").click();
  await button(admin, "Close registration").waitFor();
  step("instructor signs in and opens registration");

  for (const [page, team] of [[phone, "CampusX"], [laptop, "PixelCrew"]]) {
    await page.goto(APP);
    await page.getByRole("link", { name: "Enter Competition" }).click();
    await page.getByLabel("Team name").fill(team);
    await page.getByLabel("Student 1 name").fill(`${team} One`);
    await page.getByLabel("Student 2 name").fill(`${team} Two`);
    await button(page, "Register team").click();
    await page.getByText(`Welcome, Team ${team}`).waitFor();
    assert.ok(await button(page, "Start Competition").isDisabled());
    await noSideScroll(page, "welcome screen");
  }
  step("two teams register; Start Competition is locked");

  await button(admin, "Start competition").click();
  for (const page of [phone, laptop]) await button(page, "Start Competition").click();
  step("teams start once the instructor does");

  for (let round = 1; round <= 5; round++) {
    await confirmClick(button(admin, new RegExp(`Start: Round ${round}`)));
    if (round === 4) {
      await phone.getByText("Something is about to happen").waitFor();
      await admin.getByLabel("Challenge", { exact: true }).selectOption({ index: 1 });
      await confirmClick(button(admin, "Reveal to teams"));
    }
    if (round === 1) {
      // A refresh in the middle of writing must not lose the draft.
      await phone.getByLabel("What is the biggest problem?").fill("Half written answer about room changes.");
      await phone.reload();
      assert.equal(await phone.getByLabel("What is the biggest problem?").inputValue(), "Half written answer about room changes.");
      // Submitting with nothing chosen shows field messages instead of sending.
      await confirmClick(button(laptop, "Submit round"));
      await laptop.getByText("Some answers need more detail").waitFor();
      step("draft survives a refresh; incomplete submission is explained");
    }
    await Promise.all([playRound(phone, "CampusX", round), playRound(laptop, "PixelCrew", round)]);
    step(`round ${round} submitted from a phone and a laptop`);
  }

  for (const page of [phone, laptop]) {
    const text = await page.locator("body").innerText();
    assert.ok(!/score|rank|leaderboard|\/100/i.test(text), "student screen mentions scores");
  }
  step("student screens show no scores or ranking");

  await button(admin, "Process queue now").click();
  await admin.getByText("Evaluated 10").waitFor();
  await shot(admin, "admin-control");
  await admin.getByRole("button", { name: "Teams", exact: true }).click();
  await shot(admin, "admin-teams");
  await button(admin, "Leaderboard").click();
  await shot(admin, "admin-leaderboard");
  await admin.getByRole("link", { name: "CampusX" }).click();
  await admin.getByRole("heading", { name: "Round 5: The Grand Product Launch" }).waitFor();
  await admin.getByLabel("New score").first().fill("19");
  await admin.getByLabel("Reason", { exact: true }).first().fill("Strong evidence in discussion");
  await button(admin, "Save override").first().click();
  await admin.getByText("Overridden to 19").waitFor();
  await shot(admin, "admin-team-detail");
  step("instructor reviews a team and overrides a score");

  await admin.goto(`${APP}/admin/finale`);
  await confirmClick(button(admin, "REVEAL THE CHAMPIONS"));
  await admin.getByText("PRODUCT CHAMPION").waitFor();
  await admin.waitForTimeout(2500);
  await shot(admin, "admin-finale");
  step("finale reveals the podium");

  await phone.goto(`${APP}/admin/finale`);
  await phone.waitForURL("**/admin/login");
  step("a student cannot open the finale");

  assert.deepEqual(problems, [], "page errors or server errors");
  console.log(`\nPASS: ${passed} browser checks. Screenshots: ${shots}`);
} catch (error) {
  for (const [i, context] of browser.contexts().entries()) {
    for (const page of context.pages()) await shot(page, `failure-${i}`).catch(() => {});
  }
  console.log(problems);
  throw error;
} finally {
  await browser.close();
  stack.stop();
}
