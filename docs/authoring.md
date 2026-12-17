# Authoring components for the Designme NSH library

This app is a TSX-only Native Shell app. It rebuilds the 55 components of
[designme.dev/library](https://designme.dev/library) as reusable nsh components and
shows them in a Storybook-like gallery. The design reference (tokens, markup, CSS and
motion) is checked out at `/tmp/designme-dev`; the React source of every component is
`r/react/<name>.json` and the plain CSS is next to it.

## Layout

```
src/theme.ts                 ui(): palette, radii, shadows, motion for the current style
src/primitives.tsx           T, Row, Col, Panel, Pill, Chip, Tag, Icon, Field, ...
src/icons.ts                 ICON_ASSETS: IconName -> SVG asset, with legacy aliases
src/icons/                   the designme SVG sprite (120 icons) + Kubai fallbacks
src/designme/<group>.tsx     the components themselves, exported by name
src/gallery/entries/<group>.tsx  one ComponentEntry per component
src/gallery/gallery.tsx      the shell (do not edit from a component task)
src/gallery/types.ts         ComponentEntry, Category, CATEGORIES
```

## Style

- Use `ui()` for every visual value. It follows Blueprint / Soft / Studio and light /
  dark. Call `ui()` inside a style expression or a function called from one, never
  into a variable in the component body (components run once).
- Use `T`, `Row`, `Col`, `Panel`, `Pill`, `Chip`, `Tag`, `Icon`, `Field`, `Spinner`,
  `LiveDot`, `ProgressBar`, `Switch`, `Checkbox`, `Segmented`, `Slider`, `Popover`,
  `MenuRow`, `Badge`, `Kbd`, `Avatar` from `../primitives` instead of raw `View`/`Text`
  where they fit. `T` defaults to 13pt Inter, 1.45 line height, `fg`.
- Demo roots should be `width: "100%"`, `maxWidth: 440` and centered, so they fit a
  gallery card and the detail stage. Height is set by the entry's `stageHeight`.
- Use the design's exact colors through `ui().c.*`; never hard-code a palette color
  inside a component except file-type or avatar accents that the design fixes.
- Blueprint is square; `ui().r.*` already says so. Do not add a radius by hand.

## Reactivity and interaction

- Components run once. A signal read in the component body is not tracked; read it in
  JSX (`{count()}`), in an attribute expression, or in a function called from one.
- State is `signal(...)`. `Each` renders dynamic arrays: `<Each of={rows()}>{(row, i) => ...}</Each>`.
  `If` renders conditionals. Static `.map()` is fine but rows that change must use `Each`.
- nsh components take no `key` prop. Use `Each`'s `key` when rows are reordered.
- Timers go in `effect(() => { const id = setInterval(...); return () => clearInterval(id); })`.
- Inputs: `Field` wraps `nsh/base`'s `Input` with the library's surface and focus edge.
  Use `onPress`, `role="button"`, `focusable` on pressable views.

## Icons

`<Icon name="..." size={16} tone="muted" />` renders a real SVG asset everywhere except
the terminal, which falls back to the compact glyph table in `primitives.tsx`. Use the
canonical designme sprite names (`chev-d`, `chev-r`, `file-text`, `up-thumb`, `ok`,
`spark`, `figma`, …) so drawings stay identical to the reference. The old aliases
(`chevron-down`, `thumb-up`, `check-circle`, `paperclip`, …) still resolve through
`ICON_ASSETS`, but new code should use the canonical names. Do not use Unicode
characters as icons in components.

## Motion

Use the shared primitives from `src/primitives.tsx` before writing motion by hand:

- `Reveal` — fade, 4pt rise and 70% of the style's blur clearing on entrance. Pass
  `delay={staggerDelay(index)}` for rows and cards (designme's 40ms lead plus its
  `--dm-mx-step`).
- `Shimmer` — a highlight sweeping through live text, for streamed answers,
  status lines and terminal output.
- `Fold` — clips a panel open from its top edge with the spring easing; use it
  instead of a hard `If` for expandable areas.
- `GlideSurface` — a row whose hover highlight glides under the pointer; use it
  for menus, tool rails, lists and command palettes.

The timing, blur and stagger tokens live in `ui().motion`. They follow designme's
per-style CSS: Blueprint is fast and square, Soft is longer and blurs on
entrance, and Studio is longer with no entrance blur. `easePop` overshoots for
scale/tilt in Blueprint and Soft; Studio
uses its own ease for pops. `easeSpring` follows each style's settle curve,
and `ease` is the style's normal curve.

For motion a primitive does not cover:

- Style changes animate through `transitionProperty`, `transitionDuration` (ms)
  and `transitionTimingFunction`. Animate `opacity`, `transform`, `filter`,
  `clip-path` and colors. `left` and `width` are not valid transition properties
  in nsh web; use an animated `translate` instead.
- Use `createAnimatedValue` with `.timing`, `.spring`, `Animated.sequence` and
  `Animated.loop` for progress, sweeps and shimmer.
- Looping native keyframes: `animationName: "spin" | "ping" | "pulse" | "bounce"`,
  with `animationDelay` for staggered dots.
- Respect `reduceMotion()` for every loop and auto-play.

## Props

Every exported component has an optional `*Props` interface next to it. Props carry
the data, labels, selection and callbacks the component should use; gallery demos
render with no props so the defaults reproduce the designme specimen. Keep those
defaults equal to the current demo content and never make a required prop that the
gallery demo would have to pass.

```tsx
export interface StatCard {
  label: string;
  value: string;
  delta?: string;
}

export interface StatCardsProps {
  cards?: StatCard[];
  onSelect?: (card: StatCard) => void;
}

export function StatCards(props: StatCardsProps = {}) {
  const cards = () => props.cards ?? DEFAULT_CARDS;
  // ...
}
```

Usage snippets in `src/gallery/entries` must pass representative props, not a bare
`<MyComponent />`: a reader should see the component's real API and be able to change
it. Callbacks are written as arrows in the snippet.

### Controlled props（受控约定）

A component that owns a demo state machine may also expose a controlled mode. Read
controlled props in accessors that are called from JSX (`const value = () => props.value ?? fallback`),
never `signal(props.value)` at mount: the latter freezes the parent's first value.
Use `props.value !== undefined` (not truthiness) to decide whether a value is
controlled, so `""`, `0`, `false` and `[]` are valid controlled states. When controlled,
do not advance internal state on user input; fire the callback and let the parent
write the prop back. Timers that belong to the demo (fake busy, auto-play,
recommendation animations) must not run in controlled mode. Keep the no-props demo
call site unchanged, and cover both modes in tests — see `controlled.test.tsx` and
`controlled-harness.tsx` for the parent-driven pattern. The README's "Controlled usage"
section documents the four composite components that support it.

## Gallery entry

`src/gallery/entries/<group>.tsx` exports an array:

```tsx
import type { ComponentEntry } from "../types";
import { MyComponent } from "../../designme/my-group";

export const myGroupEntries: ComponentEntry[] = [{
  id: "my-component",              // kebab-case, the designme URL slug
  name: "My component",            // title case
  category: "conversation",        // one of CATEGORIES' ids
  description: "One sentence in the designme voice.",
  demo: MyDemo,                    // a component that renders the live piece
  variants: [{ label: "Default", demo: MyDemo }, ...], // optional
  hint: "What a person can do in the stage.",
  code: `import { MyComponent } from "./designme";\n\n<MyComponent title="My title" items={items} onSelect={setSelected} />`,
  tags: ["live", "status"],
  stageHeight: 260,                // optional, default 340
}];
```

The demo must be alive: buttons work, selections change, animation runs (and replays
when the gallery remounts it). Avoid demos that need more than ~440×360 points.

## Verification

Run `nsh check` in the repo root. Optionally `nsh test` must stay green. Do not edit
`src/theme.ts`, `src/primitives.tsx`, `src/gallery/gallery.tsx`,
`src/gallery/registry.ts` or `App.tsx`; your task owns only its component and entry
files. If a shared primitive is missing, build the piece inside your component group.
