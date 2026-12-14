import { expect, open, test } from "nsh/test";
import { ENTRIES } from "./src/gallery/registry";

test("every component page renders", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  for (const entry of ENTRIES) {
    await app.press(`label:${entry.name}`);
    expect(app.texts()).toContain(entry.name);
    await app.press("label:Back to library");
  }
  expect(ENTRIES).toHaveLength(55);
}, 180000);

test("every usage example passes props", () => {
  const missing = ENTRIES.filter((entry) => {
    const tag = entry.code.match(/<([A-Z][A-Za-z0-9]*)[\s\S]*?>/);
    return !tag || !/\s[a-zA-Z][A-Za-z0-9-]*=/.test(tag[0]);
  });
  expect(missing.map((entry) => entry.id)).toEqual([]);
});

test("the style switcher reskins the surface", async () => {
  const app = await open("./App.tsx", { width: 1280, height: 900 });
  const before = app.viewStyle("id:gallery-page")?.backgroundColor;
  await app.press("Blueprint");
  await app.press("Studio");
  const after = app.viewStyle("id:gallery-page")?.backgroundColor;
  expect(after).not.toBe(before);
});
