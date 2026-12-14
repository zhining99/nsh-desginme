import { colorScheme, setColorScheme, signal } from "nsh";

export type ThemeStyle = "blueprint" | "soft" | "studio";
export type ColorMode = "light" | "dark";

export const styleSignal = signal<ThemeStyle>("blueprint");
export const modeSignal = signal<ColorMode>(colorScheme());

export function setStyle(style: ThemeStyle) {
  styleSignal.set(style);
}

export function toggleMode() {
  const next = modeSignal() === "dark" ? "light" : "dark";
  modeSignal.set(next);
  setColorScheme(next);
}

export function setMode(mode: ColorMode) {
  modeSignal.set(mode);
  setColorScheme(mode);
}

export interface Palette {
  page: string;
  stage: string;
  surface: string;
  raised: string;
  strip: string;
  fg: string;
  fg2: string;
  muted: string;
  faint: string;
  rail: string;
  line: string;
  fieldLine: string;
  lineStrong: string;
  fieldLineStrong: string;
  chip: string;
  hover: string;
  press: string;
  wash: string;
  row: string;
  rowOn: string;
  soft: string;
  softH: string;
  ghost: string;
  ghostH: string;
  dis: string;
  disFill: string;
  accent: string;
  accent2: string;
  accentFg: string;
  accentMark: string;
  accentBg: string;
  sel: string;
  onAccent: string;
  ink: string;
  onInk: string;
  onBtn: string;
  ok: string;
  okBg: string;
  okMark: string;
  warn: string;
  warnBg: string;
  warnMark: string;
  bad: string;
  badBg: string;
  badMark: string;
  merge: string;
  mergeBg: string;
  add: string;
  del: string;
  pb: string;
  pbBg: string;
  pl: string;
  plBg: string;
  pm: string;
  pmBg: string;
  pp: string;
  ppBg: string;
  pr: string;
  prBg: string;
  py: string;
  pyBg: string;
  pk: string;
  pkBg: string;
  pt: string;
  ptBg: string;
  c1: string;
  c2: string;
  c3: string;
  c4: string;
  c5: string;
  c6: string;
  tipBg: string;
  tipFg: string;
  hl: string;
  hlOk: string;
  ts: string;
  react: string;
}

export interface Radii {
  card: number;
  lg: number;
  inner: number;
  sm: number;
  xs: number;
  tiny: number;
  field: number;
  box: number;
  tag: number;
  pill: number;
}

export interface Shadows {
  card: string;
  pop: string;
  toast: string;
  lift: string;
  softRing: string;
  onTint: string;
  onTintHover: string;
}

export interface MotionTokens {
  fast: number;
  base: number;
  slow: number;
  enter: number;
  exit: number;
  press: number;
  glide: number;
  ease: `cubic-bezier(${string})`;
  easeIO: `cubic-bezier(${string})`;
  /** Scale and tilt overshoot by 3.5%, then settle: designme's --dm-ease-pop. */
  easePop: `cubic-bezier(${string})`;
  /** The style's own settle curve; designme maps --dm-ease-spring to --dm-ease. */
  easeSpring: `cubic-bezier(${string})`;
  blurIn: number;
  stagger: number;
}

export interface UI {
  style: ThemeStyle;
  mode: ColorMode;
  dark: boolean;
  c: Palette;
  r: Radii;
  shadow: Shadows;
  motion: MotionTokens;
  sans: string;
  mono: string;
  /** The scale factor of a style's corners: blueprint is square. */
  square: boolean;
}

const SANS = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

const softLight: Palette = {
  page: "#f7f7f7", stage: "#fafafa", surface: "#ffffff", raised: "#ffffff", strip: "#fafafa",
  fg: "#171717", fg2: "#525252", muted: "#6a6a6a", faint: "#c4c4c4", rail: "#d4d4d4",
  line: "#e8e8e8", fieldLine: "#d4d4d4", lineStrong: "#858585", fieldLineStrong: "#b3b3b3",
  chip: "#f3f3f3", hover: "#ebebeb", press: "#e3e3e3", wash: "#f9f9f9", row: "#fafafa", rowOn: "#f3f3f3",
  soft: "#ececec", softH: "#e3e3e3", ghost: "#f3f3f3", ghostH: "#ebebeb",
  dis: "#a6a6a6", disFill: "#ececec",
  accent: "#116ff8", accent2: "#0e5fdc", accentFg: "#0f5fd5", accentMark: "#0a66ff",
  accentBg: "rgba(17,111,248,0.09)", sel: "rgba(17,111,248,0.06)",
  onAccent: "#ffffff", ink: "#1b1b1b", onInk: "#ffffff", onBtn: "#ffffff",
  ok: "#0c7c39", okBg: "#daf8df", okMark: "#00a23d",
  warn: "#9a4704", warnBg: "#ffe5b8", warnMark: "#f76700",
  bad: "#d0111c", badBg: "#fee4e1", badMark: "#f04438",
  merge: "#7c4cd4", mergeBg: "#f2ecfd", add: "#187633", del: "#c7212c",
  pb: "#0963da", pbBg: "#e0ecfe", pl: "#7314fa", plBg: "#eae8fe",
  pm: "#0c7a38", pmBg: "#d5f5da", pp: "#ab4d0a", ppBg: "#fee6d3",
  pr: "#ce1141", prBg: "#fee4e4", py: "#8c610a", pyBg: "#f7ebc6",
  pk: "#c6107e", pkBg: "#fee3ed", pt: "#0c7679", ptBg: "#c5f6fb",
  c1: "#0a66ff", c2: "#7c4dff", c3: "#00a23d", c4: "#f76700", c5: "#ff4d6d", c6: "#00a2bf",
  tipBg: "#1b1b1b", tipFg: "#ffffff", hl: "#fdeb9a", hlOk: "#d3f1df",
  ts: "#2c6cb2", react: "#0a738b",
};

const softDark: Palette = {
  ...softLight,
  page: "#111111", stage: "#1c1c1c", surface: "#262626", raised: "#363636", strip: "#2c2c2c",
  fg: "#f2f2f2", fg2: "#c9c9c9", muted: "#c0c0c0", faint: "#555555", rail: "#414141",
  line: "#333333", fieldLine: "#747474", lineStrong: "#808080", fieldLineStrong: "#a3a3a3",
  chip: "#303030", hover: "#373737", press: "#3f3f3f", wash: "#2c2c2c", row: "#2a2a2a", rowOn: "#303030",
  soft: "#323232", softH: "#3a3a3a", ghost: "#303030", ghostH: "#373737",
  dis: "#737373", disFill: "#323232",
  accent: "#116ff8", accent2: "#2f86ff", accentFg: "#9dc4ff", accentMark: "#2f86ff",
  accentBg: "rgba(17,111,248,0.13)", sel: "rgba(17,111,248,0.09)",
  onAccent: "#ffffff", ink: "#f2f2f2", onInk: "#161616", onBtn: "#161616",
  ok: "#4ade80", okBg: "#14391e", okMark: "#1fd160",
  warn: "#ffc247", warnBg: "rgba(255,184,40,0.2)", warnMark: "#ffa940",
  bad: "#ffaca4", badBg: "#4c221f", badMark: "#f97066",
  merge: "#cbb8ff", mergeBg: "rgba(169,139,255,0.15)", add: "#63d998", del: "#ffa9ae",
  pb: "#9ac1fd", pbBg: "#1b3051", pl: "#c0b6fd", plBg: "#302a4f",
  pm: "#6ad485", pmBg: "#14391e", pp: "#fdab81", ppBg: "#472806",
  pr: "#fda8ab", prBg: "#4c2124", py: "#f5b23a", pyBg: "#3b2f04",
  pk: "#fda4cb", pkBg: "#492134", pt: "#21dce2", ptBg: "#05373c",
  c1: "#2f86ff", c2: "#9b7bff", c3: "#1fd160", c4: "#ffa033", c5: "#ff6b85", c6: "#22cce8",
  tipBg: "#3d3d3b", tipFg: "#f2f2f2", hl: "rgba(240,200,60,0.3)", hlOk: "rgba(60,207,126,0.24)",
  ts: "#8fbcff", react: "#3dd0ee",
};

const bpLight: Palette = {
  ...softLight,
  page: "#f3f3f0", stage: "#fafaf8", surface: "#ffffff", raised: "#ffffff", strip: "#f6f6f3",
  fg: "#121212", fg2: "#4a4a46", muted: "#666660", faint: "#bdbdb6", rail: "#d2d2cb",
  line: "#e3e3dd", fieldLine: "#d2d2cb", lineStrong: "#858580", fieldLineStrong: "#b0b0a9",
  chip: "#f1f1ed", hover: "#e8e8e3", press: "#dededa", wash: "#f6f6f3", row: "#fafaf8", rowOn: "#f1f1ed",
  soft: "#ebebe6", softH: "#e1e1db", ghost: "#f1f1ed", ghostH: "#e8e8e3",
  dis: "#a3a39c", disFill: "#ebebe6",
  accent: "#c2f23c", accent2: "#b4e12e", accentFg: "#121212", accentMark: "#00a23d",
  accentBg: "rgba(194,242,60,0.16)", sel: "rgba(194,242,60,0.07)",
  onAccent: "#121212", ink: "#121212", onInk: "#ffffff", onBtn: "#ffffff",
  c1: "#00a23d", c2: "#7c4dff", c3: "#0a66ff", c4: "#f76700", c5: "#ff4d6d", c6: "#00a2bf",
  tipBg: "#121212", tipFg: "#ffffff",
};

const bpDark: Palette = {
  ...softDark,
  page: "#111111", stage: "#1c1c1c", surface: "#262626", raised: "#363636", strip: "#2c2c2c",
  fg: "#f2f2f2", fg2: "#c9c9c9", muted: "#c0c0c0", faint: "#555555", rail: "#414141",
  line: "#333333", fieldLine: "#747474", lineStrong: "#80807a", fieldLineStrong: "#a3a3a3",
  chip: "#303030", hover: "#373737", press: "#3f3f3f", wash: "#2c2c2c", row: "#2a2a2a", rowOn: "#303030",
  soft: "#323232", softH: "#3a3a3a", ghost: "#303030", ghostH: "#373737",
  dis: "#737373", disFill: "#323232",
  accent: "#d4f84a", accent2: "#c2e93d", accentFg: "#d4f84a", accentMark: "#d4f84a",
  accentBg: "rgba(212,248,74,0.12)", sel: "rgba(212,248,74,0.1)",
  onAccent: "#121212", ink: "#f2f2f2", onInk: "#161616", onBtn: "#161616",
  c1: "#d4f84a", c2: "#9b7bff", c3: "#2f86ff", c4: "#ffa033", c5: "#ff6b85", c6: "#22cce8",
  tipBg: "#3d3d3b", tipFg: "#f2f2f2",
};

const studioLight: Palette = {
  ...softLight,
  page: "#f7f7f7", stage: "#f7f7f7", surface: "#ffffff", raised: "#ffffff", strip: "#fafafa",
  fg: "#0a0a0a", fg2: "#404040", muted: "#6b6b6b", faint: "#d4d4d4", rail: "#e5e5e5",
  line: "#e5e5e5", fieldLine: "#e0e0e0", lineStrong: "#8f8f8f", fieldLineStrong: "#b3b3b3",
  chip: "#f3f3f3", hover: "#ededed", press: "#e6e6e6", wash: "#fafafa", row: "rgba(0,0,0,0.04)", rowOn: "rgba(0,0,0,0.065)",
  soft: "#f3f3f3", softH: "#ededed", ghost: "#ededed", ghostH: "#e6e6e6",
  dis: "#a3a3a3", disFill: "#f3f3f3",
  accent: "#116ff8", accent2: "#0e5fdc", accentFg: "#0f5fd5", accentMark: "#0a66ff",
  accentBg: "rgba(17,111,248,0.09)", sel: "rgba(17,111,248,0.06)",
  onAccent: "#ffffff", ink: "#0a0a0a", onInk: "#ffffff", onBtn: "#ffffff",
  tipBg: "#ffffff", tipFg: "#0a0a0a",
};

const studioDark: Palette = {
  ...softDark,
  page: "#0a0a0a", stage: "#0a0a0a", surface: "#141414", raised: "#1c1c1c", strip: "#181818",
  fg: "#f5f5f5", fg2: "#cfcfcf", muted: "#bdbdbd", faint: "#474747", rail: "#2e2e2e",
  line: "#2a2a2a", fieldLine: "#4d4d4d", lineStrong: "#7a7a7a", fieldLineStrong: "#8f8f8f",
  chip: "#1f1f1f", hover: "#232323", press: "#2a2a2a", wash: "#181818", row: "rgba(255,255,255,0.07)", rowOn: "rgba(255,255,255,0.12)",
  soft: "#1f1f1f", softH: "#262626", ghost: "#262626", ghostH: "#2a2a2a",
  dis: "#666666", disFill: "#1f1f1f",
  accent: "#f5f5f5", accent2: "#ffffff", accentFg: "#f5f5f5", accentMark: "#f5f5f5",
  accentBg: "rgba(245,245,245,0.12)", sel: "rgba(245,245,245,0.1)",
  onAccent: "#0a0a0a", ink: "#f5f5f5", onInk: "#0a0a0a", onBtn: "#0a0a0a",
  tipBg: "#1f1f1f", tipFg: "#f5f5f5",
};

const radii = (style: ThemeStyle): Radii =>
  style === "blueprint"
    ? { card: 0, lg: 0, inner: 0, sm: 0, xs: 0, tiny: 0, field: 0, box: 0, tag: 0, pill: 0 }
    : style === "studio"
      ? { card: 22, lg: 24, inner: 10, sm: 8, xs: 6, tiny: 4, field: 10, box: 16, tag: 999, pill: 999 }
      : { card: 20, lg: 25, inner: 15, sm: 10, xs: 5, tiny: 3, field: 10, box: 14, tag: 7, pill: 999 };

const shadows = (style: ThemeStyle, dark: boolean): Shadows => {
  if (style === "blueprint") {
    return dark
      ? {
          card: "0 0 0 1px rgba(51,51,51,0.5)",
          pop: "0 0 0 1px rgba(128,128,122,0.45), 0 16px 32px -14px rgba(0,0,0,0.7)",
          toast: "0 0 0 1px rgba(128,128,122,0.45), 0 12px 28px -14px rgba(0,0,0,0.7)",
          lift: "0 0 0 1px rgba(201,201,201,0.5)",
          softRing: "inset 0 0 0 1px rgba(255,255,255,0.04)",
          onTint: "0 0 0 1px rgba(51,51,51,0.5)",
          onTintHover: "0 0 0 1px rgba(128,128,122,0.45), 0 16px 32px -14px rgba(0,0,0,0.7)",
        }
      : {
          card: "0 0 0 1px rgba(227,227,221,0.5)",
          pop: "0 0 0 1px rgba(210,210,203,0.5), 0 12px 28px -14px rgba(20,20,12,0.22)",
          toast: "0 0 0 1px rgba(210,210,203,0.5), 0 10px 24px -14px rgba(20,20,12,0.24)",
          lift: "0 0 0 1px rgba(20,20,12,0.5)",
          softRing: "inset 0 0 0 1px rgba(20,20,12,0.045)",
          onTint: "0 0 0 1px rgba(227,227,221,0.5)",
          onTintHover: "0 0 0 1px rgba(210,210,203,0.5), 0 12px 28px -14px rgba(20,20,12,0.18)",
        };
  }
  if (style === "studio") {
    return dark
      ? {
          card: "0 0 0 1px rgba(255,255,255,0.1), 0 1px 1px rgba(0,0,0,0.5), 0 2px 10px -4px rgba(0,0,0,0.6)",
          pop: "0 0 0 1px rgba(255,255,255,0.1), 0 1px 1px rgba(0,0,0,0.5), 0 12px 28px -12px rgba(0,0,0,0.8)",
          toast: "0 0 0 1px rgba(255,255,255,0.1), 0 1px 1px rgba(0,0,0,0.5), 0 12px 28px -12px rgba(0,0,0,0.8)",
          lift: "0 0 0 1px rgba(255,255,255,0.16)",
          softRing: "inset 0 0 0 1px rgba(255,255,255,0.06)",
          onTint: "inset 0 0 0 1px rgba(255,255,255,0.1)",
          onTintHover: "inset 0 0 0 1px rgba(255,255,255,0.16)",
        }
      : {
          card: "0 0 0 1px rgba(0,0,0,0.07), 0 1px 1px rgba(0,0,0,0.04), 0 2px 10px -4px rgba(0,0,0,0.12)",
          pop: "0 0 0 1px rgba(0,0,0,0.08), 0 1px 1px rgba(0,0,0,0.04), 0 12px 28px -12px rgba(0,0,0,0.22)",
          toast: "0 0 0 1px rgba(0,0,0,0.08), 0 1px 1px rgba(0,0,0,0.04), 0 12px 28px -12px rgba(0,0,0,0.22)",
          lift: "0 0 0 1px rgba(0,0,0,0.12)",
          softRing: "inset 0 0 0 1px rgba(0,0,0,0.06)",
          onTint: "inset 0 0 0 1px rgba(0,0,0,0.12)",
          onTintHover: "inset 0 0 0 1px rgba(0,0,0,0.16), inset 0 0 0 99px rgba(0,0,0,0.025)",
        };
  }
  return dark
    ? {
        card: "0 0 0 1px rgba(255,255,255,0.06), 0 1px 2px rgba(0,0,0,0.22), 0 4px 10px -4px rgba(0,0,0,0.24), 0 12px 24px -12px rgba(0,0,0,0.28)",
        pop: "0 0 0 1px rgba(255,255,255,0.12), 0 2px 4px rgba(0,0,0,0.26), 0 8px 20px -8px rgba(0,0,0,0.34), 0 20px 40px -18px rgba(0,0,0,0.4)",
        toast: "0 0 0 1px rgba(255,255,255,0.05), 0 4px 12px rgba(0,0,0,0.4)",
        lift: "0 0 0 1px rgba(255,255,255,0.08), 0 2px 4px rgba(0,0,0,0.26), 0 12px 24px -10px rgba(0,0,0,0.45)",
        softRing: "inset 0 0 0 1px rgba(255,255,255,0.035)",
        onTint: "inset 0 0 0 1px rgba(255,255,255,0.1)",
        onTintHover: "inset 0 0 0 1px rgba(255,255,255,0.16)",
      }
    : {
        card: "0 0 0 1px rgba(0,0,0,0.045), 0 1px 1px rgba(0,0,0,0.02), 0 2px 4px -2px rgba(0,0,0,0.025), 0 6px 12px -6px rgba(0,0,0,0.03), 0 12px 24px -12px rgba(0,0,0,0.035)",
        pop: "0 0 0 1px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.03), 0 4px 8px -4px rgba(0,0,0,0.04), 0 10px 20px -8px rgba(0,0,0,0.05), 0 20px 36px -16px rgba(0,0,0,0.07)",
        toast: "0 0 0 1px rgba(0,0,0,0.03), 0 4px 12px rgba(0,0,0,0.08)",
        lift: "0 0 0 1px rgba(0,0,0,0.05), 0 2px 4px rgba(0,0,0,0.035), 0 12px 24px -10px rgba(0,0,0,0.1)",
        softRing: "inset 0 0 0 1px rgba(0,0,0,0.03)",
        onTint: "inset 0 0 0 1px rgba(0,0,0,0.08)",
        onTintHover: "inset 0 0 0 1px rgba(0,0,0,0.14)",
      };
};

const motion = (style: ThemeStyle): MotionTokens =>
  style === "blueprint"
    ? {
        fast: 140, base: 300, slow: 440, enter: 220, exit: 120, press: 60, glide: 160,
        ease: "cubic-bezier(.65,0,.25,1)", easeIO: "cubic-bezier(.65,0,.25,1)",
        easePop: "cubic-bezier(.34,1.3,.64,1)", easeSpring: "cubic-bezier(.65,0,.25,1)",
        blurIn: 0, stagger: 14,
      }
    : style === "studio"
      ? {
          fast: 220, base: 340, slow: 560, enter: 340, exit: 220, press: 60, glide: 220,
          ease: "cubic-bezier(.23,1,.32,1)", easeIO: "cubic-bezier(.65,0,.35,1)",
          easePop: "cubic-bezier(.23,1,.32,1)", easeSpring: "cubic-bezier(.23,1,.32,1)",
          blurIn: 0, stagger: 30,
        }
      : {
          fast: 220, base: 450, slow: 700, enter: 360, exit: 160, press: 60, glide: 260,
          ease: "cubic-bezier(.22,1,.36,1)", easeIO: "cubic-bezier(.65,0,.35,1)",
          easePop: "cubic-bezier(.34,1.3,.64,1)",
          easeSpring: "cubic-bezier(.22,1,.36,1)", blurIn: 6, stagger: 24,
        };

let cached: UI | null = null;
let cachedKey = "";

export function ui(): UI {
  const style = styleSignal();
  const mode = modeSignal();
  const key = style + mode;
  if (cached && cachedKey === key) return cached;
  const dark = mode === "dark";
  const c =
    style === "soft" ? (dark ? softDark : softLight)
      : style === "studio" ? (dark ? studioDark : studioLight)
        : (dark ? bpDark : bpLight);
  const value: UI = {
    style, mode, dark, c,
    r: radii(style),
    shadow: shadows(style, dark),
    motion: motion(style),
    sans: SANS,
    mono: MONO,
    square: style === "blueprint",
  };
  cached = value;
  cachedKey = key;
  return value;
}

/** The ink on a colored fill (status tags, avatar chips). */
export function inkOn(color: string): string {
  const hex = color.replace("#", "");
  if (hex.length < 6) return "#ffffff";
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? "#121212" : "#ffffff";
}
