import {
  Animated,
  Easing,
  Image,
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
  type ImageStyle,
  type JSX,
  type TextProps,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
  type StyleProp,
} from "nsh";
import { Input } from "nsh/base";
import { ICON_ASSETS, type IconName } from "./icons";
import { ui } from "./theme";

export type { IconName } from "./icons";

/* ------------------------------------------------------------------ type */

export type Tone =
  | "fg" | "fg2" | "muted" | "faint" | "accent" | "accentFg" | "onAccent"
  | "ok" | "warn" | "bad" | "ink" | "onInk" | "dis"
  | "pb" | "pl" | "pm" | "pp" | "pr" | "py" | "pk" | "pt";

export function toneColor(tone: Tone = "fg"): string {
  const c = ui().c;
  // Text/icons need the readable foreground accent, not the (possibly dark) fill accent.
  return c[tone === "accent" ? "accentFg" : tone] as string;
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
  const [own, rest] = split(props, ["size", "weight", "tone", "color", "mono", "italic", "caps", "align", "style", "numberOfLines", "children"]);
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: own.mono ? ui().mono : ui().sans,
          fontSize: own.size ?? 14,
          fontWeight: own.weight ?? 400,
          lineHeight: Math.round((own.size ?? 14) * 1.5),
          color: own.color ?? toneColor(own.tone ?? "fg"),
          fontStyle: own.italic ? "italic" : undefined,
          textTransform: own.caps ? "uppercase" : undefined,
          letterSpacing: own.caps ? 0.5 : undefined,
          textAlign: own.align,
          numberOfLines: own.numberOfLines,
        },
        own.style,
      ]}
    >
      {own.children}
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
  const [own, rest] = split(props, ["gap", "align", "justify", "wrap", "style", "children"]);
  return (
    <View
      {...rest}
      style={[
        {
          display: "flex", flexDirection: "row",
          alignItems: own.align ?? "center", justifyContent: own.justify,
          gap: own.gap ?? 8, flexWrap: own.wrap ? "wrap" : undefined,
        },
        own.style,
      ]}
    >
      {own.children}
    </View>
  );
}

export interface ColProps extends ViewProps {
  gap?: number;
  align?: ViewStyle["alignItems"];
  justify?: ViewStyle["justifyContent"];
}

export function Col(props: ColProps) {
  const [own, rest] = split(props, ["gap", "align", "justify", "style", "children"]);
  return (
    <View
      {...rest}
      style={[{ display: "flex", flexDirection: "column", alignItems: own.align, justifyContent: own.justify, gap: own.gap ?? 8 }, own.style]}
    >
      {own.children}
    </View>
  );
}

/* ------------------------------------------------------------------ icons */

const REVEAL_EASE = {
  blueprint: Easing.bezier(0.65, 0, 0.25, 1),
  soft: Easing.bezier(0.22, 1, 0.36, 1),
  studio: Easing.bezier(0.23, 1, 0.32, 1),
};

const GLYPH: Partial<Record<IconName, string>> = {
  check: "✓", x: "✕", plus: "+", minus: "−", "arrow-right": "→", "arrow-left": "←", "arrow-up": "↑",
  "arrow-down": "↓", "arrow-up-right": "↗", "chevron-down": "▾", "chevron-right": "›",
  "chevron-left": "‹", "chevron-up": "▴", "chev-d": "▾", "chev-r": "›", "chev-l": "‹", "chev-u": "▴",
  search: "⌕", sparkles: "✦", spark: "✦", file: "▤", "file-text": "▤", image: "▧",
  clock: "◷", dots: "⋯", more: "⋯", copy: "⧉", refresh: "⟳", play: "▶", pause: "❚❚", stop: "■",
  mic: "◉", paperclip: "⌁", clip: "⌁", send: "↑", bell: "◔", message: "▢", comment: "▢",
  folder: "▣", calendar: "▦", cal: "▦", chart: "▥", command: "⌘", cmd: "⌘",
  settings: "⚙", gear: "⚙", lock: "▮", external: "↗", ext: "↗",
  user: "●", users: "◉", tools: "⚒", terminal: "❯", term: "❯", eye: "◉", trash: "⌫", info: "i",
  alert: "!", warn: "!", branch: "⑂", layers: "≡", grid: "⊞", filter: "▽", undo: "↶",
  star: "★", zap: "↯", bolt: "↯", dollar: "$", code: "</>", link: "∞", history: "↺",
  cpu: "▩", database: "▤", db: "▤", shield: "◇", globe: "⊕", download: "↓",
  upload: "↑", volume: "◖", vol: "◖", moon: "◐", sun: "☀", pin: "⌖", flag: "⚑",
  circle: "○", "check-circle": "◉", ok: "◉", "x-circle": "⊗", "plus-circle": "⊕",
  sliders: "☷", activity: "⌁", corner: "↳", split: "⑂", merge: "⤵",
  "thumb-up": "↑", "up-thumb": "↑", "thumb-down": "↓", "down-thumb": "↓",
  bookmark: "▮", key: "⚿", edit: "✎", up: "↑", down: "↓", right: "→",
  brain: "◉", figma: "◈", list: "☰", book: "▤", mail: "✉", monitor: "▭",
  keyboard: "⌨", logout: "↪", target: "◎", quote: "❝", palette: "◐", rocket: "↑",
  heart: "♥", smile: "☺", hash: "#", panel: "◫", max: "⤢", wave: "∿", fit: "⤢",
  laptop: "▭", cloud: "☁", at: "@", slash: "/", pr: "⑂", react: "⚛", redo: "↷",
};

export interface IconProps {
  name: IconName;
  size?: number;
  tone?: Tone;
  color?: ColorValue;
  style?: StyleProp<ImageStyle>;
}

/** A line icon drawn from the design system's SVG set; the terminal gets a glyph. */
export function Icon(props: IconProps) {
  const [own] = split(props, ["name", "size", "tone", "color", "style"]);
  if (platform.idiom !== "terminal") {
    return (
      <Image
        accessibilityElementsHidden
        src={ICON_ASSETS[own.name]}
        style={[{ width: own.size ?? 16, height: own.size ?? 16, tintColor: own.color ?? toneColor(own.tone ?? "fg2") }, own.style]}
      />
    );
  }
  return (
    <Text
      accessibilityElementsHidden
      style={[
        {
          width: own.size ?? 16,
          height: own.size ?? 16,
          lineHeight: own.size ?? 16,
          fontFamily: ui().sans,
          fontSize: Math.round((own.size ?? 16) * 0.88),
          color: own.color ?? toneColor(own.tone ?? "fg2"),
          textAlign: "center",
          textAlignVertical: "center",
        },
        own.style,
      ]}
    >
      {GLYPH[own.name] ?? "·"}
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
  const [own, rest] = split(props, ["pad", "elevation", "radius", "tone", "style", "children"]);
  const elevation = own.elevation ?? "card";
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: ui().c[own.tone ?? "surface"],
          borderRadius: own.radius ?? ui().r.card,
          boxShadow: elevation === "none" ? undefined : ui().shadow[elevation],
          padding: own.pad ?? 16,
        },
        own.style,
      ]}
    >
      {own.children}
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
  const [own, rest] = split(props, ["variant", "size", "icon", "trailing", "disabled", "onPress", "style", "textStyle", "children"]);
  const variant = () => own.variant ?? "line";
  const fgColor = () => {
    const c = ui().c;
    if (own.disabled) return c.dis;
    if (variant() === "primary" || variant() === "accent") return c.onAccent;
    if (variant() === "ink") return c.onInk;
    if (variant() === "warn") return c.warn;
    if (variant() === "ghost") return c.fg2;
    return c.fg;
  };
  const fill = () => {
    const c = ui().c;
    if (own.disabled) return { backgroundColor: c.disFill, boxShadow: ui().shadow.softRing };
    if (ui().style === "studio") {
      if (variant() === "primary" || variant() === "accent") {
        return {
          backgroundImage: `linear-gradient(180deg, ${ui().dark ? "#ffffff" : "#2a2a2a"}, ${ui().dark ? "#e0e0e0" : "#0a0a0a"})`,
          boxShadow: ui().dark
            ? "inset 0 0 0 1px rgba(255,255,255,0.12), 0 1px 3px rgba(0,0,0,0.5)"
            : "inset 0 0 0 1px rgba(0,0,0,0.12), 0 1px 2px rgba(0,0,0,0.18)",
        };
      }
      if (variant() === "line" || variant() === "soft") {
        return {
          backgroundImage: `linear-gradient(180deg, ${ui().dark ? "#1f1f1f" : "#ffffff"}, ${ui().dark ? "#1f1f1f" : "#ffffff"})`,
          boxShadow: ui().dark ? "inset 0 0 0 1px rgba(255,255,255,0.1)" : "inset 0 0 0 1px rgba(0,0,0,0.12)",
        };
      }
    }
    switch (variant()) {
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
      focusable={!own.disabled}
      onPress={own.disabled ? undefined : own.onPress}
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "center",
          gap: 7, height: (own.size ?? "md") === "sm" ? 28 : 32,
          paddingHorizontal: (own.size ?? "md") === "sm" ? 11 : 14, borderRadius: ui().r.pill,
          cursor: own.disabled ? "not-allowed" : own.onPress ? "pointer" : undefined,
        },
        fill(),
        own.style,
      ]}
      hoverStyle={own.disabled || !own.onPress ? undefined : variant() === "primary" || variant() === "accent"
        ? { backgroundColor: ui().c.accent2 }
        : { backgroundColor: ui().c.row }}
      activeStyle={own.disabled ? undefined : ui().style === "studio" && (variant() === "primary" || variant() === "accent") ? { opacity: 0.86, scale: 0.97 } : { opacity: 0.86 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      {own.icon ? <Icon name={own.icon} size={14} color={fgColor()} /> : null}
      <T size={(own.size ?? "md") === "sm" ? 12.5 : 13} weight={500} color={fgColor()} style={own.textStyle}>{own.children}</T>
      {own.trailing ? <Icon name={own.trailing} size={13} tone={own.disabled ? "dis" : "muted"} /> : null}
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
  const [own, rest] = split(props, ["icon", "size", "variant", "label", "disabled", "onPress", "style"]);
  const fgColor = () => {
    const c = ui().c;
    if (own.disabled) return c.dis;
    if ((own.variant ?? "ghost") === "on") return c.accentFg;
    return c.fg2;
  };
  const box = () => {
    const c = ui().c;
    if (own.disabled) return { backgroundColor: "transparent" };
    if ((own.variant ?? "ghost") === "fill") return { backgroundColor: c.soft, boxShadow: ui().shadow.softRing };
    if ((own.variant ?? "ghost") === "on") return { backgroundColor: c.accentBg };
    return { backgroundColor: "transparent" };
  };
  return (
    <View
      {...rest}
      role="button"
      accessibilityLabel={own.label}
      focusable={!own.disabled}
      onPress={own.disabled ? undefined : own.onPress}
      style={[
        { width: own.size ?? 30, height: own.size ?? 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", display: "flex" },
        box(),
        own.style,
      ]}
      hoverStyle={own.disabled ? undefined : { backgroundColor: (own.variant ?? "ghost") === "on" ? ui().c.accentBg : ui().c.row }}
      activeStyle={{ opacity: 0.7 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <Icon name={own.icon} size={Math.round((own.size ?? 30) * 0.53)} color={fgColor()} />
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
  const [own, rest] = split(props, ["active", "size", "tone", "onPress", "style", "children"]);
  const h = () => (own.size === "sm" ? 24 : 30);
  return (
    <View
      {...rest}
      role={own.onPress ? "button" : undefined}
      focusable={!!own.onPress}
      onPress={own.onPress}
      style={[
        {
          display: "flex", flexDirection: "row", alignItems: "center", gap: 6,
          height: h(), paddingHorizontal: own.size === "sm" ? 9 : 12, borderRadius: ui().r.pill,
          backgroundColor: own.active ? ui().c.surface : ui().c.row,
          boxShadow: own.active ? `inset 0 0 0 1px ${ui().c.rail}` : undefined,
          cursor: own.onPress ? "pointer" : undefined,
        },
        own.style,
      ]}
      hoverStyle={own.onPress ? { backgroundColor: own.active ? ui().c.surface : ui().c.hover } : undefined}
      activeStyle={{ opacity: 0.8 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <T size={own.size === "sm" ? 12 : 13} tone={own.tone ?? (own.active ? "fg" : "fg2")} style={{ lineHeight: h() }}>{own.children}</T>
    </View>
  );
}

export interface TagProps extends ViewProps {
  tone?: "neutral" | "b" | "l" | "m" | "p" | "r" | "y" | "k" | "t" | "ok" | "warn" | "bad";
  style?: StyleProp<ViewStyle>;
  children?: JSX.Element;
}

export function Tag(props: TagProps) {
  const [own, rest] = split(props, ["tone", "style", "children"]);
  const fgColor = () => {
    const c = ui().c;
    switch (own.tone ?? "neutral") {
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
    switch (own.tone ?? "neutral") {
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
        own.style,
      ]}
    >
      <T size={11.5} weight={500} color={fgColor()} caps={ui().square}>{own.children}</T>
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

/** A row whose whole surface fills with the hover/focus highlight. The highlight
 * is the row's own background, so nested text and controls never clip it. */
export function GlideSurface(props: ViewProps & { children: JSX.Element; glideColor?: string; glideRadius?: number }) {
  const [own, rest] = split(props, ["children", "style", "glideColor", "glideRadius", "hoverStyle", "focusVisibleStyle"]);
  const fill = () => own.glideColor ?? ui().c.row;
  return (
    <View
      {...rest}
      hoverStyle={[{ backgroundColor: fill() }, own.hoverStyle]}
      focusWithinStyle={{ backgroundColor: fill() }}
      focusVisibleStyle={own.focusVisibleStyle ?? { outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
      style={[
        {
          position: "relative",
          borderRadius: own.glideRadius,
          transitionProperty: "background-color",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        },
        own.style,
      ]}
    >
      {own.children}
    </View>
  );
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
  const pick = (i: number) => {
    const next = Math.max(0, Math.min(props.options.length - 1, i));
    if (next !== props.value) props.onChange(next);
  };
  return (
    <Row role="tablist" gap={2} style={[{ padding: 2, borderRadius: ui().r.pill, backgroundColor: ui().c.chip, alignSelf: "flex-start" }, props.style]}>
      {props.options.map((option, i) => (
        <View
          role="tab"
          focusable
          accessibilityLabel={option}
          accessibilityState={{ selected: props.value === i }}
          focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
          onPress={() => pick(i)}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") pick(i + 1);
            else if (e.key === "ArrowLeft") pick(i - 1);
          }}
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
