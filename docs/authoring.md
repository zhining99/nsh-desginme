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

## Motion

- Entrances: `createMotion({ enter: { keyframes: { opacity: [0, 1], translateY: [6, 0] }, duration: ui().motion.enter, easing: Easing.out(Easing.cubic) } })`
  and bind `motion.style`; or use `Reveal` from primitives.
- Style changes animate through `transitionProperty`, `transitionDuration` (ms) and
  `transitionTimingFunction` (`ui().motion.ease`). Animate `opacity`, `transform`,
  `background-color`, `width`-free properties. Use animated values for bars:
  `createAnimatedValue`, `.timing`, `.spring`, `Animated.sequence/stagger/loop`.
- Looping native keyframes: `animationName: "spin" | "ping" | "pulse" | "bounce"`.
- Respect `reduceMotion()` for every loop and auto-play.
- Match the style's pace: `ui().motion.{fast,base,slow,enter,exit}`.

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
  code: `import { MyComponent } from "./designme";\n\n<MyComponent />`,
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
