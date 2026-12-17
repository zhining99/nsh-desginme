import { expect, open, test } from "nsh/test";

const harness = () => open("./controlled-harness.tsx", { width: 1000, height: 900, clock: {} });

test("composer controlled value follows the parent and send leaves the timer alone", async () => {
  const app = await harness();
  expect(app.value("label:Message")).toBe("from parent");
  await app.press("Set value");
  expect(app.value("label:Message")).toBe("replaced by parent");
  await app.clear("label:Message");
  await app.type("label:Message", "hello");
  expect(app.value("label:Message")).toBe("hello");
  await app.submit("label:Message");
  expect(app.texts()).toContain("SENT:hello");
  expect(app.value("label:Message")).toBe("hello");
  expect(app.shows("label:Stop")).toBe(false);
  await app.clock!.runFor(3000);
  expect(app.shows("label:Stop")).toBe(false);
});

test("composer keeps Shift+Enter as a newline while Enter submits", async () => {
  const app = await harness();
  await app.clear("label:Message");
  await app.type("label:Message", "first");
  await app.keyboard.press("shift+enter");
  await app.type("label:Message", "second");
  expect(app.value("label:Message")).toBe("first\nsecond");
  expect(app.texts()).not.toContain("SENT:first");
});

test("composer controlled running shows Stop and calls onStop", async () => {
  const app = await harness();
  await app.press("Running true");
  await app.waitFor("label:Stop");
  expect(app.shows("label:Send")).toBe(false);
  await app.press("label:Stop");
  expect(app.texts()).toContain("STOPPED:true");
  await app.press("Running false");
  expect(app.shows("label:Send")).toBe(true);
});

test("composer empty chips, attachments and mic toggle with props while slots stay", async () => {
  const app = await harness();
  expect(app.texts()).toContain("Parent context");
  expect(app.texts()).toContain("Parent mode");
  await app.press("Attach file");
  expect(app.texts()).toContain("spec.pdf");
  await app.press("Hide demo");
  expect(app.texts()).not.toContain("Parent context");
  expect(app.texts()).not.toContain("Parent mode");
  expect(app.texts()).not.toContain("spec.pdf");
  expect(app.shows("label:Attach a file")).toBe(false);
  expect(app.shows("label:Dictate")).toBe(false);
  expect(app.texts()).toContain("TOOLBAR SLOT");
  expect(app.texts()).toContain("FOOTER START");
  expect(app.texts()).toContain("FOOTER END");
});

test("composer beforeSend sits directly left of Send and Stop and follows live props", async () => {
  const app = await harness();
  expect(app.texts()).toContain("Model: Haiku");
  const before = app.layout("id:before-send");
  const mic = app.layout("label:Dictate");
  const send = app.layout("label:Send");
  expect(before).toBeTruthy();
  expect(before!.x).toBeGreaterThan(mic!.x);
  expect(before!.x + before!.width).toBeLessThanOrEqual(send!.x);
  expect(send!.x - (before!.x + before!.width)).toBeLessThanOrEqual(8);
  expect(Math.abs((before!.y + before!.height / 2) - (send!.y + send!.height / 2))).toBeLessThan(3);

  await app.press("Slot model");
  expect(app.texts()).toContain("Model: Sonnet");
  await app.press("Running true");
  await app.waitFor("label:Stop");
  expect(app.shows("label:Send")).toBe(false);
  const stop = app.layout("label:Stop");
  const busyBefore = app.layout("id:before-send");
  expect(stop!.x - (busyBefore!.x + busyBefore!.width)).toBeLessThanOrEqual(8);
  expect(Math.abs((busyBefore!.y + busyBefore!.height / 2) - (stop!.y + stop!.height / 2))).toBeLessThan(3);

  await app.press("Hide demo");
  expect(app.shows("label:Dictate")).toBe(false);
  const bareBefore = app.layout("id:before-send");
  const bareStop = app.layout("label:Stop");
  expect(bareStop!.x - (bareBefore!.x + bareBefore!.width)).toBeLessThanOrEqual(8);
  expect(Math.abs((bareBefore!.y + bareBefore!.height / 2) - (bareStop!.y + bareStop!.height / 2))).toBeLessThan(3);
  expect(app.texts()).toContain("Model: Sonnet");
});

test("composer without beforeSend keeps the original footer", async () => {
  const app = await harness();
  await app.press("Route composer-hidden");
  expect(app.count("id:before-send")).toBe(0);
  expect(app.shows("label:Send")).toBe(true);
  await app.type("label:Message", "plain");
  await app.submit("label:Message");
  expect(app.texts()).toContain("SENT:plain");
});

test("composer hidden thread does not add demo bubbles on send", async () => {
  const app = await harness();
  await app.press("Route composer-hidden");
  expect(app.shows("label:Attach a file")).toBe(false);
  expect(app.shows("label:Dictate")).toBe(false);
  await app.type("label:Message", "ghost");
  await app.submit("label:Message");
  await app.clock!.runFor(2000);
  expect(app.texts()).toContain("SENT:ghost");
  expect(app.count("text:ghost")).toBe(0);
  expect(app.value("label:Message")).toBe("");
});

test("reasoning trail controlled seconds and running do not start timers", async () => {
  const app = await harness();
  await app.press("Route trail");
  expect(app.texts()).toContain("0:42");
  await app.clock!.runFor(5000);
  expect(app.texts()).toContain("0:42");
  await app.press("Set seconds");
  expect(app.texts()).toContain("1:27");
  await app.clock!.runFor(5000);
  expect(app.texts()).toContain("1:27");
  await app.press("Trail running false");
  expect(app.texts()).toContain("Done controlled");
  expect(app.texts()).toContain("All 4 steps done");
});

test("reasoning trail controlled view and open follow parent and callbacks", async () => {
  const app = await harness();
  await app.press("Route trail");
  expect(app.accessibility("role:tab[Notes]")?.selected).toBe(true);
  await app.press("Trail view 2");
  expect(app.accessibility("role:tab[Sources]")?.selected).toBe(true);
  await app.press("Edits");
  expect(app.texts()).toContain("TAPS:view:3");
  await app.press("Trail close");
  await app.clock!.runFor(400);
  expect(app.texts()).not.toContain("checkout.tsx");
  await app.press("Trail open");
  await app.clock!.runFor(100);
  expect(app.texts()).toContain("checkout.tsx");
  await app.press("Controlled reasoning");
  expect(app.texts()).toContain("TAPS:open:false");
  expect(app.texts()).toContain("checkout.tsx");
});

test("reasoning trail explicit step states and hidden tabs render one view", async () => {
  const app = await harness();
  await app.press("Route trail");
  await app.press("Explicit plan");
  expect(app.texts()).toContain("done result");
  expect(app.texts()).toContain("now result");
  expect(app.texts()).toContain("next result");
  await app.press("Trail tabs off");
  expect(app.shows("label:Notes")).toBe(false);
  expect(app.texts()).toContain("Finished step");
});

test("decision prompt controlled single question reports a choice immediately", async () => {
  const app = await harness();
  await app.press("Route decision");
  await app.press("Use approval");
  expect(app.texts()).toContain("Pick one shape");
  await app.press("Soft, 12pt");
  expect(app.texts()).toContain("CHOICES:0");
  await app.press("Submit");
  expect(app.texts()).toContain("Agent started");
});

test("decision prompt controlled questionnaire advances and returns", async () => {
  const app = await harness();
  await app.press("Route decision");
  expect(app.texts()).toContain("Question 1 of 2");
  await app.press("Submit");
  expect(app.texts()).toContain("Question 2 of 2");
  await app.press("Back");
  expect(app.texts()).toContain("Question 1 of 2");
  await app.press("Decision index 1");
  expect(app.texts()).toContain("Question 2 of 2");
});

test("decision prompt multi-select and freeform submit through callbacks", async () => {
  const app = await harness();
  await app.press("Route decision");
  await app.press("Alpha");
  await app.press("Beta");
  expect(app.texts()).toContain("CHOICES:0+1");
  await app.type("label:Freeform answer", "custom note");
  expect(app.texts()).toContain("FREEFORM:custom note");
  await app.press("Submit");
  expect(app.texts()).toContain("Question 2 of 2");
  await app.press("Submit");
  expect(app.texts()).toContain("Agent started");
});

test("decision prompt freeform-only question and done and cancel states render", async () => {
  const app = await harness();
  await app.press("Route decision");
  await app.press("Use free text");
  await app.type("label:Freeform answer", "because");
  expect(app.texts()).toContain("FREEFORM:because");
  await app.press("Abort");
  expect(app.texts()).toContain("CANCELLED:true");
  await app.press("Decision done");
  expect(app.texts()).toContain("Agent started");
  expect(app.texts()).toContain("because");
});

test("terminal stream controlled shown and state render without timers", async () => {
  const app = await harness();
  await app.press("Route terminal");
  expect(app.texts()).toContain("Streaming 2 of 3 lines");
  expect(app.texts()).not.toContain("42 modules transformed.");
  await app.clock!.runFor(4000);
  expect(app.texts()).toContain("Streaming 2 of 3 lines");
  expect(app.texts()).toContain("EVENTS:none");
  await app.press("Shown 3");
  expect(app.texts()).toContain("✓ 42 modules transformed.");
  await app.press("State passed");
  expect(app.texts()).toContain("Passed · 6.1s");
  await app.press("State stopped");
  expect(app.texts()).toContain("Stopped after 1 command");
});

test("terminal stream follows appended lines and Stop calls back", async () => {
  const app = await harness();
  await app.press("Route terminal");
  await app.press("Add line");
  expect(app.texts()).toContain("Streaming 2 of 4 lines");
  await app.press("Shown 4");
  expect(app.texts()).toContain("✓ built in 6.1s");
  await app.press("text:Stop");
  expect(app.texts()).toContain("EVENTS:stop");
});

test("terminal stream demo still auto-plays its lines", async () => {
  const app = await harness();
  await app.press("Route terminal-demo");
  await app.waitUntil(() => app.texts().some((text) => text.includes("Ran 1 command")));
  expect(app.texts()).toContain("✓ built in 6.1s");
});

function luminance(value: string | null | undefined): number {
  const hex = (value ?? "").slice(0, 7);
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) throw new Error(`unreadable colour: ${value}`);
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((channel) => channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(foreground: string, background: string | null | undefined): number {
  const [bright, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (bright + 0.05) / (dark + 0.05);
}

for (const scheme of ["dark", "light"] as const) {
  test(`${scheme} theme tokens and terminal ink stay readable`, async () => {
    const app = await open("./controlled-harness.tsx", { width: 1000, height: 900, clock: {}, colorScheme: scheme });
    await app.press("Route terminal");
    const surface = app.viewStyle("id:contrast-surface")?.backgroundColor;
    expect(surface).toBeTruthy();
    for (const text of ["faint sample", "muted sample", "accent sample"]) {
      expect(contrast(app.spanStyle(`text:${text}`).color, surface)).toBeGreaterThanOrEqual(4.5);
    }
    const terminalBg = app.viewStyle("id:terminal-stream")?.backgroundColor;
    expect(terminalBg).toBeTruthy();
    if (scheme === "dark") expect(luminance(terminalBg)).toBeLessThan(0.02);
    else expect(luminance(terminalBg)).toBeGreaterThan(0.7);
    for (const text of ["> build started", "npm run build"]) {
      expect(contrast(app.spanStyle(`text:${text}`).color, terminalBg)).toBeGreaterThanOrEqual(4.5);
    }
  });
}
