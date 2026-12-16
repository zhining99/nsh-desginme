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
