import {
  Animated,
  Canvas,
  Easing,
  Path2D,
  Text,
  View,
  platform,
  createMotion,
  createAnimatedValue,
  effect,
  signal,
  reduceMotion,
  split,
  type ColorValue,
  type JSX,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
  type StyleProp,
} from "nsh";
import { Input } from "nsh/base";
import { ui } from "./theme";

/* ------------------------------------------------------------------ type */

export type Tone =
  | "fg" | "fg2" | "muted" | "faint" | "accent" | "accentFg" | "onAccent"
  | "ok" | "warn" | "bad" | "ink" | "onInk" | "dis"
  | "pb" | "pl" | "pm" | "pp" | "pr" | "py" | "pk" | "pt";

export function toneColor(tone: Tone = "fg"): string {
  const c = ui().c;
  return c[tone] as string;
}

export interface TProps extends Omit<TextProps, "style" | "children"> {
  size?: number;
  weight?: TextStyle["fontWeight"];
  tone?: Tone;
  color?: ColorValue;
  mono?: boolean;
  italic?: boolean;
  caps?: boolean;
  align?: TextStyle["textAlign"];
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  children?: JSX.Element;
}

/** Text with designme's type defaults: 14pt Inter, 1.5 line height, fg. */
export function T(props: TProps) {
  const { size = 14, weight = 400, tone = "fg", color, mono, italic, caps, align, style, numberOfLines, children, ...rest } = props;
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: mono ? ui().mono : ui().sans,
          fontSize: size,
          fontWeight: weight,
          lineHeight: Math.round(size * 1.5),
          color: color ?? toneColor(tone),
          fontStyle: italic ? "italic" : undefined,
          textTransform: caps ? "uppercase" : undefined,
          letterSpacing: caps ? 0.5 : undefined,
          textAlign: align,
          numberOfLines,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export interface RowProps extends ViewProps {
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
  wrap?: boolean;
}

export function Row(props: RowProps) {
  const { gap = 8, align = "center", justify, wrap, style, children, ...rest } = props;
  return (
    <View
      {...rest}
      style={[
        { display: "flex", flexDirection: "row", alignItems: align, justifyContent: justify, gap, flexWrap: wrap ? "wrap" : undefined },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface ColProps extends ViewProps {
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
}

export function Col(props: ColProps) {
  const { gap = 8, align, justify, style, children, ...rest } = props;
  return (
    <View
      {...rest}
      style={[{ display: "flex", flexDirection: "column", alignItems: align, justifyContent: justify, gap }, style]}
    >
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ icons */

export type IconName =
  | "check" | "x" | "plus" | "arrow-right" | "arrow-left" | "arrow-up" | "arrow-down"
  | "arrow-up-right" | "chevron-down" | "chevron-right" | "chevron-left" | "chevron-up"
  | "search" | "sparkles" | "spark" | "file" | "clock" | "dots" | "copy" | "refresh"
  | "play" | "pause" | "stop" | "mic" | "paperclip" | "send" | "bell" | "message"
  | "folder" | "calendar" | "chart" | "command" | "settings" | "lock" | "external"
  | "user" | "users" | "tools" | "terminal" | "eye" | "trash" | "info" | "alert"
  | "branch" | "layers" | "grid" | "filter" | "undo" | "star" | "zap" | "dollar"
  | "code" | "link" | "history" | "cpu" | "database" | "shield" | "globe"
  | "download" | "upload" | "volume" | "moon" | "sun" | "pin" | "flag" | "circle"
  | "check-circle" | "x-circle" | "plus-circle" | "minus" | "sliders" | "activity"
  | "corner" | "split" | "merge" | "thumb-up" | "thumb-down" | "bookmark" | "key";

/** Lucide-style line paths in a 24pt box, drawn natively on every visual
 * platform; the terminal keeps the compact glyphs below. */
const ICON_PATHS: Partial<Record<IconName, string>> = {
  check: "M5 12l4 4L19 6", x: "M6 6l12 12M18 6L6 18", plus: "M12 5v14M5 12h14", minus: "M5 12h14",
  "arrow-right": "M4 12h16M14 6l6 6-6 6", "arrow-left": "M20 12H4M10 6l-6 6 6 6",
  "arrow-up": "M12 20V4M6 10l6-6 6 6", "arrow-down": "M12 4v16M6 14l6 6 6-6",
  "arrow-up-right": "M7 17L17 7M8 7h9v9", "chevron-down": "m6 9 6 6 6-6",
  "chevron-up": "m6 15 6-6 6 6", "chevron-right": "m9 6 6 6-6 6", "chevron-left": "m15 6-6 6 6 6",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",
  sparkles: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z",
  file: "M6 3h8l4 4v14H6zM14 3v5h5", clock: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v4l3 2",
  dots: "M5 12h.01M12 12h.01M19 12h.01", copy: "M8 8h11v11H8zM5 16V5h11",
  refresh: "M20 11a8 8 0 0 0-14-5L4 8M4 4v4h4M4 13a8 8 0 0 0 14 5l2-2M20 20v-4h-4",
  play: "M8 5l11 7-11 7z", pause: "M8 5v14M16 5v14", stop: "M6 6h12v12H6z",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3",
  paperclip: "M20 11.5l-7.8 7.8a5 5 0 0 1-7-7L13 4.5a3.5 3.5 0 0 1 5 5l-7.8 7.8a2 2 0 0 1-2.8-2.8L14 9",
  send: "M12 20V4M6 10l6-6 6 6", bell: "M18 15V10a6 6 0 0 0-12 0v5l-2 3h16zM10 21h4",
  message: "M4 5h16v11H9l-5 4z", folder: "M3 7h6l2 2h10v10H3z",
  calendar: "M4 6h16v14H4zM8 3v4M16 3v4M4 10h16", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  command: "M9 6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-2-3-2 1-2-1V4h-4v4l-2 1-2-1-2 3 2 1v2l-2 1 2 3 2-1 2 1v4h4v-4l2-1 2 1 2-3-2-1z",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3", external: "M14 4h6v6M20 4l-9 9M18 14v5H5V6h5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  users: "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 5a4 4 0 0 1 0 8M18 14a7 7 0 0 1 4 7",
  tools: "M14 6a5 5 0 0 0 6 6l-8 8-6-6 8-8zM4 4l4 4", terminal: "m5 7 5 5-5 5M13 17h6",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6", info: "M12 11v6M12 7h.01M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  alert: "M12 4L2 21h20zM12 10v5M12 18h.01", branch: "M6 4v10a4 4 0 0 0 4 4h8M6 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  layers: "m12 3 9 5-9 5-9-5zM3 13l9 5 9-5", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  filter: "M4 5h16l-6 7v6l-4 2v-8z", undo: "M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 12",
  star: "m12 3 3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1z", zap: "M13 2L4 14h7l-1 8 9-12h-7z",
  dollar: "M12 3v18M16 7H9a2 2 0 0 0 0 4h6a2 2 0 0 1 0 4H8", code: "m9 8-5 4 5 4M15 8l5 4-5 4",
  link: "M10 14a4 4 0 0 0 6 .5l2-2a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6-.5l-2 2a4 4 0 0 0 6 6l1-1",
  history: "M3 12a9 9 0 1 0 3-7M3 4v5h5M12 7v5l4 2", cpu: "M7 7h10v10H7zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3",
  database: "M12 3c5 0 8 1.5 8 3s-3 3-8 3-8-1.5-8-3 3-3 8-3zM4 6v12c0 1.5 3 3 8 3s8-1.5 8-3V6",
  shield: "M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z", globe: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM4 12h16M12 4c3 4 3 12 0 16M12 4c-3 4-3 12 0 16",
  download: "M12 3v13M7 12l5 5 5-5M4 21h16", upload: "M12 21V8M7 12l5-5 5 5M4 3h16",
  volume: "M4 10h4l5-5v14l-5-5H4zM17 9a4 4 0 0 1 0 6", moon: "M20 15.5A8 8 0 1 1 8.5 4 6.5 6.5 0 0 0 20 15.5z",
  sun: "M12 5v2M12 17v2M5 12H3M21 12h-2M6 6l1.5 1.5M16.5 16.5L18 18M18 6l-1.5 1.5M7.5 16.5L6 18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  pin: "M12 21v-8M8 3h8l-1 6 3 3H6l3-3z", flag: "M5 21V4h12l-2 4 2 4H5", circle: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z",
  "check-circle": "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM8 12l3 3 5-6", "x-circle": "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9 9l6 6M15 9l-6 6",
  "plus-circle": "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8v8M8 12h8", sliders: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M8 14v6",
  activity: "M3 12h4l3 7 4-14 3 7h4", corner: "M9 5v9a3 3 0 0 0 3 3h8M17 14l3 3-3 3", split: "M6 3v6a3 3 0 0 0 3 3h9M6 21v-6a3 3 0 0 1 3-3M15 9l3 3-3 3",
  merge: "M6 3v6a3 3 0 0 0 3 3h9M18 9l3 3-3 3", "thumb-up": "M7 10v11H3V10zM7 10l4-7 1 1v5h6a2 2 0 0 1 2 2l-2 8H7",
  "thumb-down": "M7 14V3H3v11zM7 14l4 7 1-1v-5h6a2 2 0 0 0 2-2l-2-8H7", bookmark: "M6 3h12v18l-6-4-6 4z",
  key: "M14 7a4 4 0 1 0-4 4l-6 6v3h3l2-2h3v-3h3v-3h3V7z",
};

const REVEAL_EASE = {
  blueprint: Easing.bezier(0.65, 0, 0.25, 1),
  soft: Easing.bezier(0.22, 1, 0.36, 1),
  studio: Easing.bezier(0.23, 1, 0.32, 1),
};

const GLYPH: Record<IconName, string> = {
  check: "✓", x: "✕", plus: "+", "arrow-right": "→", "arrow-left": "←", "arrow-up": "↑",
  "arrow-down": "↓", "arrow-up-right": "↗", "chevron-down": "▾", "chevron-right": "›",
  "chevron-left": "‹", "chevron-up": "▴", search: "⌕", sparkles: "✦", spark: "✦", file: "▤",
  clock: "◷", dots: "⋯", copy: "⧉", refresh: "⟳", play: "▶", pause: "❚❚", stop: "■",
  mic: "◉", paperclip: "⌁", send: "↑", bell: "◔", message: "▢", folder: "▣",
  calendar: "▦", chart: "▥", command: "⌘", settings: "⚙", lock: "▮", external: "↗",
  user: "●", users: "◉", tools: "⚒", terminal: "❯", eye: "◉", trash: "⌫", info: "i",
  alert: "!", branch: "⑂", layers: "≡", grid: "⊞", filter: "▽", undo: "↶", star: "★",
  zap: "↯", dollar: "$", code: "</>", link: "∞", history: "↺", cpu: "▩", database: "▤",
  shield: "◇", globe: "⊕", download: "↓", upload: "↑", volume: "◖", moon: "◐", sun: "☀",
  pin: "⌖", flag: "⚑", circle: "○", "check-circle": "◉", "x-circle": "⊗",
  "plus-circle": "⊕", minus: "−", sliders: "☷", activity: "⌁", corner: "↳", split: "⑂",
  merge: "⤵", "thumb-up": "↑", "thumb-down": "↓", bookmark: "▮", key: "⚿",
};

export interface IconProps {
  name: IconName;
  size?: number;
  tone?: Tone;
  color?: ColorValue;
  style?: StyleProp<ViewStyle>;
}

/** A line icon at the design system's stroke weight; the terminal gets a glyph. */
export function Icon(props: IconProps) {
  const { name, size = 16, tone = "fg2", color, style } = props;
  const path = ICON_PATHS[name];
  if (platform.idiom !== "terminal" && path) {
    return (
      <Canvas
        accessibilityElementsHidden
        style={[{ width: size, height: size }, style]}
        draw={(cx, bounds) => {
          cx.save();
          cx.scale(bounds.width / 24, bounds.height / 24);
          cx.strokeStyle = color ?? toneColor(tone);
          cx.lineWidth = ui().style === "studio" ? 1.5 : 1.7;
          cx.lineCap = ui().square ? "butt" : "round";
          cx.lineJoin = ui().square ? "miter" : "round";
          cx.stroke(new Path2D(path));
          cx.restore();
        }}
      />
    );
  }
  return (
    <Text
      accessibilityElementsHidden
      style={[
        {
          width: size,
          height: size,
          lineHeight: size,
          fontFamily: ui().sans,
          fontSize: Math.round(size * 0.88),
          color: color ?? toneColor(tone),
          textAlign: "center",
          textAlignVertical: "center",
        },
        style,
      ]}
    >
      {GLYPH[name] ?? "·"}
    </Text>
  );
}

/* ------------------------------------------------------------------ surfaces */

export interface PanelProps extends ViewProps {
  pad?: number;
  elevation?: "card" | "pop" | "toast" | "none";
  radius?: number;
  tone?: "surface" | "raised" | "stage" | "strip" | "wash";
}

export function Panel(props: PanelProps) {
  const { pad = 16, elevation = "card", radius, tone = "surface", style, children, ...rest } = props;
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: ui().c[tone],
          borderRadius: radius ?? ui().r.card,
          boxShadow: elevation === "none" ? undefined : ui().shadow[elevation],
          padding: pad,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export interface PillProps extends ViewProps {
  variant?: "primary" | "line" | "soft" | "ghost" | "warn" | "ink" | "accent";
  size?: "sm" | "md";
  icon?: IconName;
  trailing?: IconName;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  children?: JSX.Element;
}

export function Pill(props: PillProps) {
  const { variant = "line", size = "md", icon, trailing, disabled, onPress, style, textStyle, children, ...rest } = props;
  const h = size === "sm" ? 28 : 32;
  const pad = size === "sm" ? 11 : 14;
  const fs = size === "sm" ? 12.5 : 13;
  const fgColor = () => {
    const c = ui().c;
    if (disabled) return c.dis;
    if (variant === "primary" || variant === "accent") return c.onAccent;
    if (variant === "ink") return c.onInk;
    if (variant === "warn") return c.warn;
    if (variant === "ghost") return c.fg2;
    return c.fg;
  };
  const fill = () => {
    const c = ui().c;
    if (disabled) return { backgroundColor: c.disFill, boxShadow: ui().shadow.softRing };
    if (ui().style === "studio") {
      if (variant === "primary" || variant === "accent") {
        return {
          backgroundImage: `linear-gradient(180deg, ${ui().dark ? "#ffffff" : "#2a2a2a"}, ${ui().dark ? "#e0e0e0" : "#0a0a0a"})`,
          boxShadow: ui().dark
            ? "inset 0 0 0 1px rgba(255,255,255,0.12), 0 1px 3px rgba(0,0,0,0.5)"
            : "inset 0 0 0 1px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.18)",
        };
      }
      if (variant === "line" || variant === "soft") {
        return {
          backgroundImage: `linear-gradient(180deg, ${ui().dark ? "#1f1f1f" : "#ffffff"}, ${ui().dark ? "#1f1f1f" : "#ffffff"})`,
          boxShadow: ui().dark ? "inset 0 0 0 1px rgba(255,255,255,0.1)" : "inset 0 0 0 1px rgba(0,0,0,0.12)",
        };
      }
    }
    switch (variant) {
      case "primary": case "accent": return { backgroundColor: c.accent, boxShadow: undefined };
      case "ink": return { backgroundColor: c.ink, boxShadow: undefined };
      case "soft": return { backgroundColor: c.soft, boxShadow: ui().shadow.softRing };
      case "warn": return { backgroundColor: c.warnBg, boxShadow: undefined };
      case "ghost": return { backgroundColor: "transparent", boxShadow: undefined };
      default: return { backgroundColor: c.surface, boxShadow: `inset 0 0 0 1px ${ui().square ? c.rail : c.line}` };
    }
  };
  return (
    <View
      {...rest}
      role="button"
      focusable={!disabled}
      onPress={disabled ? undefined : onPress}
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: 7, height: h, paddingHorizontal: pad, borderRadius: ui().r.pill,
          cursor: disabled ? "not-allowed" : onPress ? "pointer" : undefined,
        },
        fill(),
        style,
      ]}
      hoverStyle={disabled || !onPress ? undefined : variant === "primary" || variant === "accent"
        ? { backgroundColor: ui().c.accent2 }
        : { backgroundColor: variant === "ghost" ? ui().c.row : ui().c.row }}
      activeStyle={disabled ? undefined : ui().style === "studio" && (variant === "primary" || variant === "accent") ? { opacity: 0.86, scale: 0.97 } : { opacity: 0.86 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      {icon ? <Icon name={icon} size={14} color={fgColor()} /> : null}
      <T size={fs} weight={500} color={fgColor()} style={textStyle}>{children}</T>
      {trailing ? <Icon name={trailing} size={13} tone={disabled ? "dis" : "muted"} /> : null}
    </View>
  );
}

export interface IconButtonProps extends ViewProps {
  icon: IconName;
  size?: number;
  variant?: "ghost" | "fill" | "on";
  label?: string;
  disabled?: boolean;
  onPress?: () => void;
}

export function IconButton(props: IconButtonProps) {
  const { icon, size = 30, variant = "ghost", label, disabled, onPress, style, ...rest } = props;
  const fgColor = () => {
    const c = ui().c;
    if (disabled) return c.dis;
    if (variant === "on") return c.accentFg;
    return c.fg2;
  };
  const box = () => {
    const c = ui().c;
    if (disabled) return { backgroundColor: "transparent" };
    if (variant === "fill") return { backgroundColor: c.soft, boxShadow: ui().shadow.softRing };
    if (variant === "on") return { backgroundColor: c.accentBg };
    return { backgroundColor: "transparent" };
  };
  return (
    <View
      {...rest}
      role="button"
      accessibilityLabel={label}
      focusable={!disabled}
      onPress={disabled ? undefined : onPress}
      style={[
        { width: size, height: size, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", display: "flex" },
        box(),
        style,
      ]}
      hoverStyle={disabled ? undefined : { backgroundColor: variant === "on" ? ui().c.accentBg : ui().c.row }}
      activeStyle={{ opacity: 0.7 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <Icon name={icon} size={Math.round(size * 0.53)} color={fgColor()} />
    </View>
  );
}

export interface ChipProps extends ViewProps {
  active?: boolean;
  size?: "sm" | "md";
  tone?: Tone;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: JSX.Element;
}

export function Chip(props: ChipProps) {
  const { active, size = "md", tone, onPress, style, children, ...rest } = props;
  const h = size === "sm" ? 24 : 30;
  return (
    <View
      {...rest}
      role={onPress ? "button" : undefined}
      focusable={!!onPress}
      onPress={onPress}
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: "center", gap: 6,
          height: h, paddingHorizontal: size === "sm" ? 9 : 12, borderRadius: ui().r.pill,
          backgroundColor: active ? ui().c.surface : ui().c.row,
          boxShadow: active ? `inset 0 0 0 1px ${ui().c.rail}` : undefined,
          cursor: onPress ? "pointer" : undefined,
        },
        style,
      ]}
      hoverStyle={onPress ? { backgroundColor: active ? ui().c.surface : ui().c.hover } : undefined}
      activeStyle={{ opacity: 0.8 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <T size={size === "sm" ? 12 : 13} tone={tone ?? (active ? "fg" : "fg2")} style={{ lineHeight: h }}>{children}</T>
    </View>
  );
}

export interface TagProps extends ViewProps {
  tone?: "neutral" | "b" | "l" | "m" | "p" | "r" | "y" | "k" | "t" | "ok" | "warn" | "bad";
  style?: StyleProp<ViewStyle>;
  children?: JSX.Element;
}

export function Tag(props: TagProps) {
  const { tone = "neutral", style, children, ...rest } = props;
  const fgColor = () => {
    const c = ui().c;
    switch (tone) {
      case "b": return c.pb;
      case "l": return c.pl;
      case "m": return c.pm;
      case "p": return c.pp;
      case "r": return c.pr;
      case "y": return c.py;
      case "k": return c.pk;
      case "t": return c.pt;
      case "ok": return c.ok;
      case "warn": return c.warn;
      case "bad": return c.bad;
      default: return c.fg2;
    }
  };
  const bgColor = () => {
    const c = ui().c;
    switch (tone) {
      case "b": return c.pbBg;
      case "l": return c.plBg;
      case "m": return c.pmBg;
      case "p": return c.ppBg;
      case "r": return c.prBg;
      case "y": return c.pyBg;
      case "k": return c.pkBg;
      case "t": return c.ptBg;
      case "ok": return c.okBg;
      case "warn": return c.warnBg;
      case "bad": return c.badBg;
      default: return c.chip;
    }
  };
  return (
    <View
      {...rest}
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: "center", gap: 4,
          height: 20, paddingHorizontal: 7, borderRadius: ui().r.tag, alignSelf: "flex-start",
        },
        { backgroundColor: bgColor() },
        style,
      ]}
    >
      <T size={11.5} weight={500} color={fgColor()} caps={ui().square}>{children}</T>
    </View>
  );
}

export function Kbd(props: { children: JSX.Element; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 4, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center", display: "flex" }, props.style]}>
      <T size={11} tone="fg2" mono style={{ lineHeight: 18 }}>{props.children}</T>
    </View>
  );
}

const AVATAR_COLORS = ["b", "l", "r", "k", "m", "t", "y", "p"] as const;

export function Avatar(props: { initials: string; size?: number; color?: (typeof AVATAR_COLORS)[number]; image?: string; style?: StyleProp<ViewStyle> }) {
  const { initials, size = 22, color = "b", style } = props;
  const fill = () => {
    const c = ui().c;
    switch (color) {
      case "l": return [c.pl, "#ffffff"];
      case "r": return [c.pr, "#ffffff"];
      case "k": return [c.pk, "#ffffff"];
      case "m": return ["#27cf86", "#052616"];
      case "t": return ["#28c9d8", "#042428"];
      case "y": return ["#e9ac1a", "#2a1d03"];
      case "p": return ["#fda154", "#301804"];
      default: return ["#126fe6", "#ffffff"];
    }
  };
  return (
    <View style={[{ width: size, height: size, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", display: "flex", flexShrink: 0 }, { backgroundColor: fill()[0] }, style]}>
      <T size={Math.round(size * 0.45)} weight={500} color={fill()[1]} style={{ lineHeight: size }}>{initials}</T>
    </View>
  );
}

/* ------------------------------------------------------------------ feedback */

export function Spinner(props: { size?: number; color?: string; duration?: number }) {
  const { size = 12, color, duration = 800 } = props;
  return (
    <View
      style={{
        width: size, height: size, borderRadius: 999, borderWidth: 1.5,
        borderColor: color ?? ui().c.fg, borderRightColor: "transparent",
        animationName: "spin", animationDuration: duration, animationIterationCount: "infinite",
        animationTimingFunction: "linear", flexShrink: 0,
      }}
    />
  );
}

export function LiveDot(props: { color?: string; size?: number }) {
  const { color, size = 6 } = props;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <View style={{ width: size, height: size, borderRadius: 999, backgroundColor: color ?? ui().c.muted }} />
      <View
        style={{
          position: "absolute", width: size, height: size, borderRadius: 999,
          backgroundColor: color ?? ui().c.muted, opacity: 0.35,
          animationName: "ping", animationDuration: 1800, animationIterationCount: "infinite",
        }}
      />
    </View>
  );
}

export function ProgressBar(props: { value: number; height?: number; color?: string; track?: string; style?: StyleProp<ViewStyle> }) {
  const { value, height = 4, color, track, style } = props;
  return (
    <View style={[{ height, borderRadius: ui().r.pill, backgroundColor: track ?? ui().c.rail, overflow: "hidden", width: "100%" }, style]}>
      <View style={{ height, width: `${Math.max(0, Math.min(100, value))}%`, borderRadius: ui().r.pill, backgroundColor: color ?? ui().c.accentMark }} />
    </View>
  );
}

export function Divider(props: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: ui().c.line, width: "100%" }, props.style]} />;
}

export function SectionLabel(props: { children: JSX.Element; style?: StyleProp<TextStyle> }) {
  return <T size={11} weight={500} tone="muted" caps style={[{ letterSpacing: 0.7 }, props.style]}>{props.children}</T>;
}

/* ------------------------------------------------------------------ fields */

export interface FieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: IconName;
  multiline?: boolean;
  onSubmit?: () => void;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
  trailing?: JSX.Element;
  accessibilityLabel?: string;
}

export function Field(props: FieldProps) {
  const { value, onChange, placeholder, icon, multiline, onSubmit, style, inputStyle, trailing, accessibilityLabel } = props;
  const focused = signal(false);
  return (
    <View
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: multiline ? "flex-start" : "center",
          gap: 8, minHeight: multiline ? 64 : 40, paddingHorizontal: 12, paddingVertical: multiline ? 10 : 0,
          backgroundColor: ui().c.surface, borderRadius: multiline ? ui().r.box : ui().r.field,
          boxShadow: `inset 0 0 0 1px ${focused() ? ui().c.fieldLineStrong : ui().c.fieldLine}`,
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={15} tone="muted" /> : null}
      <Input
        value={value}
        onChange={(e) => onChange(e.value)}
        onFocus={() => focused.set(true)}
        onBlur={() => focused.set(false)}
        onSubmit={onSubmit ? () => onSubmit() : undefined}
        placeholder={placeholder}
        multiline={multiline}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        style={[
          { flex: 1, fontFamily: ui().sans, fontSize: 13, color: ui().c.fg, padding: 0, backgroundColor: "transparent" },
          inputStyle,
        ]}
      />
      {trailing}
    </View>
  );
}

/* ------------------------------------------------------------------ motion */

/** designme's row entrance: 40ms lead, then a style-sized step per row. */
export function staggerDelay(index: number): number {
  return 40 + index * ui().motion.stagger;
}

/** Wraps a demo (or any content) in designme's entrance: fade, rise and a
 * style-sized blur that clears as the content settles. */
export function Reveal(props: { children: JSX.Element; style?: StyleProp<ViewStyle>; delay?: number }) {
  const clear = signal(false);
  effect(() => {
    const id = setTimeout(() => clear.set(true), props.delay ?? 0);
    return () => clearTimeout(id);
  });
  const motion = createMotion({
    enter: {
      keyframes: { opacity: [0, 1], translateY: [4, 0] },
      duration: ui().motion.enter,
      delay: props.delay ?? 0,
      easing: REVEAL_EASE[ui().style],
    },
  });
  return (
    <View style={[
      props.style,
      motion.style,
      {
        filter: clear() ? "none" : `blur(${ui().motion.blurIn * 0.7}px)`,
        transitionProperty: "filter",
        transitionDuration: ui().motion.enter,
        transitionTimingFunction: ui().motion.ease,
      },
    ]}>
      {props.children}
    </View>
  );
}

/** A highlight that sweeps across work in progress, like designme's .dm-shim. */
export function Shimmer(props: { children: JSX.Element; style?: StyleProp<TextStyle>; active?: boolean }) {
  const value = createAnimatedValue(0);
  effect(() => {
    if (props.active === false || reduceMotion()) return;
    const anim = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: 2200, easing: Easing.linear }),
    );
    anim.start();
    return () => anim.stop();
  });
  const c = ui().c;
  const color = value.interpolate({
    inputRange: [0, 0.3, 0.5, 0.7, 1],
    outputRange: [c.fg, c.faint, c.fg, c.faint, c.fg],
  });
  return <T size={13} style={[props.style, { color }]}>{props.children}</T>;
}

/** Folds a panel open from its top edge, the way designme's grid folds work. */
export function Fold(props: { open: boolean; children: JSX.Element; style?: StyleProp<ViewStyle>; duration?: number }) {
  const duration = props.duration ?? ui().motion.base;
  const mounted = signal(false);
  const shown = signal(false);
  effect(() => {
    const instant = reduceMotion() || duration === 0;
    if (props.open) {
      mounted.set(true);
      if (instant) {
        shown.set(true);
        return;
      }
      const id = setTimeout(() => shown.set(true), 16);
      return () => clearTimeout(id);
    }
    if (instant) {
      shown.set(false);
      mounted.set(false);
      return;
    }
    shown.set(false);
    const id = setTimeout(() => mounted.set(false), duration);
    return () => clearTimeout(id);
  });
  return (
    <If when={mounted()}>
      <View style={[
        {
          overflow: "hidden",
          opacity: shown() ? 1 : 0,
          clipPath: shown() ? "inset(0px)" : "inset(0px 0px 100% 0px)",
          transitionProperty: "opacity, clip-path",
          transitionDuration: duration,
          transitionTimingFunction: ui().motion.ease,
        },
        props.style,
      ]}
      accessibilityElementsHidden={!props.open}
      >
        {props.children}
      </View>
    </If>
  );
}

/** A list row whose hovered highlight glides under the pointer. */
export function GlideSurface(props: ViewProps & { children: JSX.Element; glideColor?: string }) {
  const [own, rest] = split(props, ["children", "style", "glideColor", "onMouseMove", "onMouseEnter", "onMouseLeave"]);
  const x = createAnimatedValue(-200);
  const hovered = signal(false);
  return (
    <View
      {...rest}
      onMouseEnter={(e) => {
        hovered.set(true);
        own.onMouseEnter?.(e);
      }}
      onMouseMove={(e) => {
        x.timing(e.position.x - 96, { duration: ui().motion.glide, easing: Easing.out(Easing.quad) });
        own.onMouseMove?.(e);
      }}
      onMouseLeave={(e) => {
        hovered.set(false);
        own.onMouseLeave?.(e);
      }}
      style={[{ position: "relative", overflow: "hidden" }, own.style]}
    >
      <View
        style={{
          position: "absolute", top: 0, bottom: 0, left: 0, width: 192,
          translate: [x, 0],
          opacity: hovered() ? 1 : 0,
          pointerEvents: "none",
          borderRadius: ui().r.sm,
          backgroundColor: own.glideColor ?? ui().c.row,
          transitionProperty: "opacity",
          transitionDuration: ui().motion.fast,
        }}
      />
      {own.children}
    </View>
  );
}

/** The terminal's own glyph for an icon, for places where a View cannot sit. */
export function glyph(name: IconName): string {
  return GLYPH[name] ?? "·";
}

/* ------------------------------------------------------------------ controls */

export function Switch(props: { checked: boolean; onChange: (value: boolean) => void; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      role="switch"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: props.checked }}
      focusable
      onPress={() => props.onChange(!props.checked)}
      style={[
        {
          width: 30, height: 18, borderRadius: ui().r.pill, padding: 2,
          backgroundColor: props.checked ? ui().c.accent : ui().c.rail,
          justifyContent: "center", cursor: "pointer",
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        },
        ui().square ? { boxShadow: `inset 0 0 0 1px ${ui().c.lineStrong}` } : undefined,
        props.style,
      ]}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <View
        style={{
          width: 14, height: 14, borderRadius: ui().square ? 0 : 999,
          backgroundColor: props.checked ? ui().c.onAccent : ui().c.surface,
          translate: [props.checked ? 12 : 0, 0],
          boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
          transitionProperty: "transform, background-color",
          transitionDuration: ui().motion.base,
          transitionTimingFunction: ui().motion.ease,
        }}
      />
    </View>
  );
}

export function Checkbox(props: { checked: boolean; onChange: (value: boolean) => void; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      role="checkbox"
      accessibilityLabel={props.label}
      accessibilityState={{ checked: props.checked }}
      focusable
      onPress={() => props.onChange(!props.checked)}
      style={[
        {
          width: 16, height: 16, borderRadius: ui().square ? 0 : 4,
          alignItems: "center", justifyContent: "center", cursor: "pointer",
          backgroundColor: props.checked ? ui().c.accent : ui().c.surface,
          boxShadow: props.checked ? undefined : `inset 0 0 0 1px ${ui().c.fieldLine}`,
        },
        props.style,
      ]}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      {props.checked ? <Icon name="check" size={11} color={ui().c.onAccent} /> : null}
    </View>
  );
}

export function Segmented(props: { options: string[]; value: number; onChange: (index: number) => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Row gap={2} style={[{ padding: 2, borderRadius: ui().r.pill, backgroundColor: ui().c.chip, alignSelf: "flex-start" }, props.style]}>
      {props.options.map((option, i) => (
        <View
          role="button"
          focusable
          onPress={() => props.onChange(i)}
          style={{
            height: 26, paddingHorizontal: 11, borderRadius: ui().r.pill,
            backgroundColor: props.value === i ? ui().c.surface : "transparent",
            boxShadow: props.value === i ? "0 1px 2px rgba(0,0,0,0.08)" : undefined,
            justifyContent: "center", cursor: "pointer",
            transitionProperty: "background-color, box-shadow", transitionDuration: ui().motion.fast,
          }}
          hoverStyle={{ backgroundColor: props.value === i ? ui().c.surface : ui().c.hover }}
        >
          <T size={12.5} tone={props.value === i ? "fg" : "fg2"}>{option}</T>
        </View>
      ))}
    </Row>
  );
}

export function Slider(props: { value: number; onChange: (value: number) => void; style?: StyleProp<ViewStyle> }) {
  const width = signal(0);
  return (
    <View
      onLayout={(e) => width.set(e.bounds.size.width)}
      onPress={(e) => {
        const w = width();
        if (w > 0) props.onChange(Math.max(0, Math.min(100, Math.round((e.position.x / w) * 100))));
      }}
      style={[{ height: 22, justifyContent: "center", cursor: "pointer" }, props.style]}
    >
      <View style={{ height: 4, borderRadius: ui().r.pill, backgroundColor: ui().c.rail }}>
        <View style={{ height: 4, width: `${props.value}%`, borderRadius: ui().r.pill, backgroundColor: ui().c.accentMark }} />
      </View>
      <View
        style={{
          position: "absolute",
          left: `${props.value}%`,
          marginLeft: -7,
          width: 14, height: 14, borderRadius: ui().r.pill,
          backgroundColor: ui().c.surface, boxShadow: "0 0 0 1px rgba(0,0,0,0.12), 0 1px 3px rgba(0,0,0,0.18)",
        }}
      />
    </View>
  );
}

export function Popover(props: { children: JSX.Element; top?: number; left?: number; right?: number; bottom?: number; width?: number; title?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          position: "absolute",
          top: props.top,
          left: props.left,
          right: props.right,
          bottom: props.bottom,
          width: props.width,
          zIndex: 40,
          backgroundColor: ui().c.raised,
          borderRadius: ui().r.card,
          boxShadow: ui().shadow.pop,
          padding: 6,
        },
        props.style,
      ]}
    >
      {props.title ? <T size={11} tone="muted" style={{ paddingHorizontal: 8, paddingTop: 5, paddingBottom: 4 }}>{props.title}</T> : null}
      {props.children}
    </View>
  );
}

export function MenuRow(props: {
  icon?: IconName;
  label: string;
  detail?: string;
  shortcut?: string;
  checked?: boolean;
  danger?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Row
      role="menuitem"
      focusable={!!props.onPress}
      onPress={props.onPress}
      gap={9}
      style={[
        {
          height: 30, paddingHorizontal: 8, borderRadius: ui().r.sm,
          cursor: props.onPress ? "pointer" : undefined,
        },
        props.style,
      ]}
      hoverStyle={props.onPress ? { backgroundColor: ui().c.row } : undefined}
      activeStyle={{ backgroundColor: ui().c.rowOn }}
    >
      {props.icon ? <Icon name={props.icon} size={14} tone={props.danger ? "bad" : "muted"} /> : null}
      <Col gap={0} style={{ flex: 1 }}>
        <T size={12.5} tone={props.danger ? "bad" : "fg"}>{props.label}</T>
        {props.detail ? <T size={10.5} tone="muted">{props.detail}</T> : null}
      </Col>
      {props.shortcut ? <Kbd>{props.shortcut}</Kbd> : null}
      {props.checked ? <Icon name="check" size={12} tone="accentFg" /> : null}
    </Row>
  );
}

export function Badge(props: { children: JSX.Element; tone?: "accent" | "neutral" | "warn" | "bad"; style?: StyleProp<ViewStyle> }) {
  const bg = () => {
    const c = ui().c;
    if (props.tone === "warn") return c.warnBg;
    if (props.tone === "bad") return c.badBg;
    if (props.tone === "neutral") return c.chip;
    return c.accent;
  };
  const fg = () => {
    const c = ui().c;
    if (props.tone === "warn") return c.warn;
    if (props.tone === "bad") return c.bad;
    if (props.tone === "neutral") return c.fg2;
    return c.onAccent;
  };
  return (
    <View style={[{ minWidth: 16, height: 16, paddingHorizontal: 4, borderRadius: ui().r.pill, backgroundColor: bg(), alignItems: "center", justifyContent: "center" }, props.style]}>
      <T size={10} weight={500} color={fg()} style={{ lineHeight: 16 }}>{props.children}</T>
    </View>
  );
}

export function Dot(props: { color?: string; size?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ width: props.size ?? 6, height: props.size ?? 6, borderRadius: ui().r.pill, backgroundColor: props.color ?? ui().c.muted },
    props.style]} />;
}

export function AvatarStack(props: { people: { initials: string; color?: "b" | "l" | "r" | "k" | "m" | "t" | "y" | "p" }[]; size?: number }) {
  return (
    <Row gap={-6} style={{ paddingLeft: 6 }}>
      {props.people.map((person) => (
        <Avatar initials={person.initials} color={person.color} size={props.size ?? 22} style={{ boxShadow: `0 0 0 2px ${ui().c.surface}` }} />
      ))}
    </Row>
  );
}
