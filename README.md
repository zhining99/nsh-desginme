# Designme for NSH

The 55 components of [designme.dev/library](https://designme.dev/library) rebuilt as a
Native Shell component library, in TSX, with the library's three visual styles, light
and dark mode, its motion and its gallery.

- **55 components** from the designme library: agent conversation, agent status, review
  and approval, sources and output, workspace chrome, charts, dates, forms,
  collaboration and product limits.
- **Storybook-like gallery**: categories, search, live cards, detail pages, variants,
  Replay, usage code, copy.
- **Three styles, two modes**: Blueprint, Soft and Studio, each with designme's exact
  palette, radii, shadows and motion pace; light and dark.
- **SVG icon set**: all 120 designme sprite icons ship as tintable SVG assets, plus
  Kubai line fallbacks; the terminal keeps compact glyphs.
- **One TSX codebase** for web, macOS, Windows, Linux and the terminal. No Rust added.

## Run it

```sh
nsh component add web tui   # development hosts, once
nsh run --target web        # the gallery in a browser
nsh run --target tui        # the gallery in the terminal
nsh run                     # the desktop host for this machine
nsh check                   # TypeScript
nsh test                    # headless tests
```

The web host serves the gallery at the printed localhost URL. `nsh run --target tui`
uses the terminal's colors and draws the same gallery; component cards show a compact
specimen there, and every detail page is live.

## Gallery

The sidebar groups components the way designme.dev does:

| Group | Sections |
| --- | --- |
| Agent components | Conversation (7), Agent status (15), Review and approve (5), Sources and output (3), Workspace (9) |
| App basics | Charts and tables (3), Dates (4), Forms and inputs (3), Collaboration (5), Product (1) |

 Each card opens a detail page with a large live stage, variant switcher, Replay,
 interaction hint, and a copyable TSX snippet. The style switcher in the top bar
 re-skins the entire gallery and every demo; the moon/sun toggles light and dark.
 
 Navigation is kept in the URL (`#/components/<id>`, `#/categories/<id>`), so a
 component page survives a reload, can be shared as a deep link, and browser
 back and forward walk the same history.

## Use a component

```tsx
import { StatusPill, Composer, LineChart, DatePicker } from "./src/designme";

function RunHeader() {
  return (
    <StatusPill
      state="working"
      label="Applying the discount"
      file={{ name: "PricingCard.tsx", type: "tsx" }}
      meta="3 of 4"
      progress={60}
      variant="bar"
    />
  );
}
```

Components are self-styling and read the library's theme. Set it once for the app:

```tsx
import { setStyle, setMode } from "./src/designme";

setStyle("soft");   // "blueprint" | "soft" | "studio"
setMode("dark");    // "light" | "dark"
```

`sandboxTheme` values come from designme.dev: Blueprint is the square technical sheet
with the lime accent; Soft is the quiet, plush blue; Studio is the black-and-white
chrome with fully round controls. Status colors, tags, chart series and avatars keep
designme's values in every style, and dark mode follows the style's own rules.

## 作为包使用

This repository is also an installable package, `nsh-designme` (v0.3.1). It ships the
TSX sources directly: nsh's bundler reads `package.json` `exports`, so there is no
`dist/` build step. Install from Git, a local checkout, or a tarball made with
`bun pm pack`:

```sh
bun add github:zhining99/nsh-desginme          # package name: nsh-designme
bun add file:/path/to/nsh-desginme             # local checkout
bun add file:/path/to/nsh-designme-0.3.1.tgz   # packed tarball
```

The root export carries every component plus the theme helpers; each group has its
own subpath, as do the theme, icons and primitives:

| Import | Examples |
| --- | --- |
| `nsh-designme` | `StatusPill`, `Composer`, `LineChart`, `setStyle`, `setMode`, `ui` |
| `nsh-designme/conversation` | `LiveAnswer`, `Composer`, `ModelPicker` |
| `nsh-designme/agent-status` | `StatusPill`, `Thinking`, `DelegationTree` |
| `nsh-designme/review-sources` | `PlanReview`, `PermissionGate`, `InlineTextDiff` |
| `nsh-designme/workspace` | `ToolRail`, `CommandPalette`, `RunDrawer` |
| `nsh-designme/charts-dates` | `LineChart`, `HealthScore`, `DatePicker` |
| `nsh-designme/forms-collab` | `Tooltip`, `SearchInput`, `Comments` |
| `nsh-designme/theme` | `setStyle`, `setMode`, `styleSignal`, `ui` |
| `nsh-designme/icons` | `ICON_ASSETS`, `IconName` |
| `nsh-designme/primitives` | `Icon`, `Panel`, `Row`, `Col` |

```tsx
import { mount } from "nsh";
import { StatusPill, Composer, setStyle, setMode } from "nsh-designme";
import { LiveAnswer } from "nsh-designme/conversation";
import { Icon } from "nsh-designme/primitives";
import { ICON_ASSETS } from "nsh-designme/icons";

setStyle("blueprint");
setMode("light");

function App() {
  return (
    <>
      <Icon name="spark" size={16} />
      <StatusPill state="working" label="Applying the discount" meta="3 of 4" />
      <LiveAnswer />
      <Composer placeholder="Ask something" />
    </>
  );
}

mount(App);
```

SVG assets resolve relative to the package's sources, so nsh collects them into the
consuming app's build; no copying of `src/icons/` is needed. The package does not set
`sideEffects: false`: nsh's headless test runner skips test files in a package that
declares it, and this repository's own tests must keep running.

## Controlled usage（受控模式）

Four composite components can be driven by real app state. Their props are read
**live** (`props.value` inside JSX/accessors, never snapshotted into a signal at
mount), so a parent update on any render is reflected immediately. Omitting the
controlled props keeps the gallery demo's internal state machine unchanged.

### Composer（`conversation`）

`value` + `onChange` make the input controlled; the parent clears the value after
`onSend`, and the component never starts its 1400 ms fake busy timer or demo thread
bubbles in that mode. `running` + `onStop` replace that timer with a real Stop button;
`running` is otherwise uncontrolled. Demo chrome switches are `showThread`,
`showAttachments`, `showMic` (all default `true`); `contexts={[]}` and `modes={[]}`
hide those chips, and `attachments={[]}` hides the default `brand-guide.pdf`.
`maxWidth` defaults to 430 and accepts numbers or percentage strings such as
`"100%"`. Footer slots render in order: `footerStart`, clip, context chip, `toolbar`,
spacer, mode chip, mic, `beforeSend`, send/stop, `footerEnd`. `beforeSend` is read live
from props and sits directly left of Send/Stop in both idle and running states, even
when the mic is hidden; use it for right-side controls such as a model selector or
context ring. Omitting it keeps the original footer unchanged.

```tsx
<Composer
  value={draft()}
  onChange={setDraft}
  running={agent.running()}
  onStop={agent.stop}
  onSend={({ text, attachments, context, mode }) => agent.send({ text, attachments, context, mode })}
  attachments={files()}
  contexts={[]}
  modes={[]}
  showThread={false}
  showAttachments={false}
  showMic={false}
  maxWidth="100%"
  footerStart={<PermissionPicker />}
  toolbar={<ModelChip model={agent.model()} />}
  footerEnd={<AttachmentPlaceholder />}
/>
```

### ReasoningTrail（`agent-status`）

`running` (true: shimmer + timer; false: done title + summary footer),
`seconds` (elapsed seconds; supplying it stops the counter), `view` + `onViewChange`,
`open` + `onOpenChange`, and `showTabs` are all controlled. Explicit plan steps use
`state: "done" | "now" | "next"` with an optional `result`; steps without `state`
keep the original auto-play. Controlled props stop both the phase timer and the
seconds timer; `views={["Plan"]}` also hides the tab strip.

```tsx
<ReasoningTrail
  running={agent.running()}
  seconds={agent.seconds()}
  view={tab()}
  onViewChange={(i) => setTab(i)}
  open={expanded()}
  onOpenChange={setExpanded}
  showTabs={false}
  plan={steps()}
  doneTitle="Finished in 6s"
/>
```

### DecisionPrompt（`review-sources`）

Legacy calls with no props still auto-pick, use number keys and advance on Enter.
For a controlled questionnaire the parent owns `index`, `answers` and `done`:
`onChosenChange` fires immediately on each selection (including multi-select and
free text), `onIndexChange` asks the parent to move to the next/previous question,
`onComplete` fires on the last submit, and `onCancel` is wired to `cancelLabel`.
`submitLabel` replaces Continue with e.g. Submit. A `DecisionAnswer` is
`{ chosen: number[]; freeform?: string; skipped?: boolean }`; `multiple`,
`allowFreeform`, `description`, `id` and `value` extend questions/options without
breaking the old `(number | null)[]` callbacks.

```tsx
<DecisionPrompt
  questions={survey()}
  index={index()}
  answers={answers()}
  done={submitted()}
  onChosenChange={setAnswers}
  onIndexChange={setIndex}
  onComplete={() => setSubmitted(true)}
  onCancel={close}
  cancelLabel="Abort"
  submitLabel="Submit"
/>
```

### TerminalStream（`review-sources`）

`autoPlay={false}`, `shown` and `state` make playback controlled and stop every
interval; unshown lines never call `onLine`/`onComplete` and are not counted as run.
`lines` is read live, so appending lines updates the stream. Stop/Run still call
`onStop`/`onRun` in controlled mode; Copy keeps its clipboard fallback.

```tsx
<TerminalStream
  lines={logLines()}
  shown={visibleLines()}
  state={processState()}
  autoPlay={false}
  onStop={stopProcess}
  onRun={startProcess}
/>
```

Not yet controlled (follow-up): `PermissionGate` still uses `initialSelected` /
`initialStatus`, `ApprovalQueue` owns its `rows` in a signal, and `RunCost` uses
`initial*` values with `autoPlay`; `ContextMeter` is already fully prop-driven.

Verified with nsh 0.9.0 and bun 1.4.5:

- this repo: `nsh check` exit 0, `nsh test` 29 passed, `nsh run --target web` built and
  served the gallery (HTTP 200);
- `bun pm pack`: 142 files — `package.json`, `README.md`, `src/designme/`, `src/icons/`,
  `src/icons.ts`, `src/primitives.tsx`, `src/theme.ts`; no gallery or screenshots;
- a minimal fixture app installed from the tarball with `bun add file:…tgz`, importing
  the root and `conversation`, `primitives`, `icons`, `theme` subpaths: `nsh check`
  exit 0, `nsh build` built `App.tsx` with **128 assets** (the SVG icon set).

## Motion

The rebuild keeps designme's motion language rather than a generic fade:

- style transitions with the style's own duration and ease
  (`ui().motion.fast/base/slow`);
- live work shimmers, spinners radar and pulse, progress moves;
- streams, thinking traces, toasts, uploads and run costs run on timers and animated
  values;
- entrance and replay use `createMotion`; reduced-motion users get the end state.

All of it is TSX over nsh's native animated values and transitions; nothing calls back
into JS per frame.

## The 55

| Section | Components |
| --- | --- |
| Conversation | Live answer, Composer, Answer action bar, Response versions, Model picker, Attachment tray, Feedback sheet |
| Agent status | Thinking, Reasoning trail, Parallel agents, Delegation tree, Approval queue, Trace view, Web search, Agent run timeline, Context meter, Run cost, Toast stack, Toast, Status pill, Step loader, Thinking states |
| Review and approve | Plan review, Permission gate, Decision prompt, Action cards, Inline text diff |
| Sources and output | Terminal stream, Citation hover card, Source stack |
| Workspace | Tool rail, Zoom bar, Run drawer, Command palette, Team memory, Tools and connections, Knowledge sources, Recurring jobs, File explorer |
| Charts and tables | Line chart, Health score, Stat cards |
| Dates | Date picker, Segmented control, Event calendar, Meeting card |
| Forms and inputs | Tooltip, Search input, Form |
| Collaboration | Banner, Comments, Notifications, Profile menu, Context menu |
| Product | Set limit |

## Structure

```
App.tsx                        mounts the gallery, remounts it on a theme change
src/theme.ts                   palettes, radii, shadows, motion, ui()
src/primitives.tsx             shared type, surfaces, controls, icons, motion helpers
src/icons.ts                   IconName -> SVG asset map with legacy aliases
src/icons/                     120 designme SVG icons + Kubai line fallbacks
src/designme/                  the components, grouped by section
src/designme/index.ts          the library's public exports
src/gallery/gallery.tsx        the gallery shell
src/gallery/entries/           one ComponentEntry per component
src/gallery/registry.ts        all entries, in library order
docs/authoring.md              how a component and its entry are written
```

## Credits

 Components, visual design and motion are by [DesignMe](https://designme.agency) and
 the [designme-dev](https://github.com/bydesignme/designme-dev) project, MIT licensed.
 This repository is an independent TSX port to Native Shell; it keeps the design
 language and component behavior and reuses no React code. The icon assets come from
 the designme inline sprite (MIT), with missing line symbols from
 [Kubai Icons](https://icons.kubai.design/) (MIT).
