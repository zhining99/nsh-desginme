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
