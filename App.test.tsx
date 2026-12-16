import { expect, open, test } from "nsh/test";

test("the gallery opens on the library", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const texts = app.texts();
  expect(texts).toContain("Components for agent-powered products");
  expect(texts).toContain("Status pill");
  expect(texts).toContain("Agent status");
});

test("a component page opens and replays", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Status pill");
  expect(app.texts()).toContain("One live line for what the agent is doing right now, with an optional file, count and action.");
  await app.press("Replay");
  expect(app.texts()).toContain("USAGE");
});

test("folding a delegation branch removes its rows from layout", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Delegation tree");
  expect(app.texts()).toContain("Web search");
  await app.press("label:Fold Research");
  await app.waitFor("label:Open Research");
  await app.waitUntil(() => !app.texts().includes("Web search"));
  expect(app.texts()).toContain("Orchestrator");
});

test("citation hover card follows its source mark", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900, platform: "web" });
  await app.press("label:Live answer");
  await app.waitFor("label:Show sources");
  await app.press("label:Source 3");
  await app.waitFor("Onboarding.fig");
  expect(app.texts()).toContain("Figma, step 2");
});

test("the decision prompt advances and starts the agent", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Decision prompt");
  expect(app.texts()).toContain("Question 1 of 2");
  await app.press("label:Continue");
  expect(app.texts()).toContain("Question 2 of 2");
  await app.press("label:Continue");
  await app.waitFor("label:Agent started");
});

test("copy feedback does not wait on the clipboard", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Status pill");
  await app.press("label:Copy code");
  await app.waitFor("label:Copied");
  expect(app.texts()).toContain("Copied");
});

test("reasoning trail keeps the picked view across rapid tab switches", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Reasoning trail");
  await app.press("Edits");
  await app.press("Notes");
  await app.press("Sources");
  await app.press("Edits");
  expect(app.texts()).toContain("PricingCard.tsx");
});

test("thinking states settles on the last rapid tab switch", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  await app.press("label:Thinking states");
  await app.press("Morph");
  await app.press("Stream");
  await app.press("Matrix");
  await app.press("Stack");
  expect(app.accessibility("label:Stack")?.selected).toBe(true);
});
