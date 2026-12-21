import {
  Clipboard,
  Easing,
  Text,
  View,
  createMotion,
  effect,
  reduceMotion,
  signal,
  type JSX,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "nsh";
import { Input } from "nsh/base";
import {
  Col,
  Divider,
  Fold,
  GlideSurface,
  Icon,
  Panel,
  Pill,
  Reveal,
  Row,
  Shimmer,
  Spinner,
  staggerDelay,
  toneColor,
  type IconName,
  type Tone,
} from "../primitives";
import { inkOn, ui } from "../theme";

/* ================================================================ shared pieces */

/** Text that reads its props inside its own JSX, so a signal passed here stays live. */
function TT(props: {
  size?: number;
  weight?: number;
  tone?: Tone;
  color?: string;
  mono?: boolean;
  italic?: boolean;
  caps?: boolean;
  align?: "left" | "center" | "right" | "auto" | "justify" | "start" | "end";
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  onPress?: () => void;
  children?: JSX.Element;
}) {
  return (
    <Text
      onPress={props.onPress}
      style={[
        {
          fontFamily: props.mono ? ui().mono : ui().sans,
          fontSize: props.size ?? 13,
          fontWeight: props.weight ?? 400,
          lineHeight: Math.round((props.size ?? 13) * 1.45),
          color: props.color ?? toneColor(props.tone ?? "fg"),
          fontStyle: props.italic ? "italic" : undefined,
          textTransform: props.caps ? "uppercase" : undefined,
          letterSpacing: props.caps ? 0.5 : undefined,
          textAlign: props.align,
          numberOfLines: props.numberOfLines,
        },
        props.style,
      ]}
    >
      {props.children}
    </Text>
  );
}


const hair = () => (ui().square ? ui().c.rail : ui().c.line);
const pillButton = () => (ui().square ? undefined : 999);

/** A panel that pops out of its anchor's flow, so opening it never moves the row it belongs to. */
function PopShell(props: { children: JSX.Element; origin?: string; style?: StyleProp<ViewStyle> }) {
  const motion = createMotion({
    initial: { opacity: 0, scale: 0.96 },
    enter: {
      keyframes: { opacity: [0, 1], scale: [0.96, 1] },
      duration: reduceMotion() ? 0 : ui().motion.base,
      easing: Easing.bezier(0.34, 1.3, 0.64, 1),
    },
  });
  return (
    <View
      style={[
        { position: "absolute", zIndex: 40, transformOrigin: props.origin ?? "bottom right" },
        props.style,
        motion.style,
      ]}
    >
      {props.children}
    </View>
  );
}

function Bubble(props: { children: JSX.Element; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          alignSelf: "flex-end",
          maxWidth: "85%",
          paddingVertical: 9,
          paddingHorizontal: 13,
          borderRadius: ui().square ? 0 : ui().r.card,
          backgroundColor: ui().square ? ui().c.chip : ui().c.hover,
          boxShadow: ui().square ? `inset 0 0 0 1px ${ui().c.line}` : undefined,
        },
        props.style,
      ]}
    >
      <Text style={{ fontFamily: ui().sans, fontSize: 14, lineHeight: 20, color: ui().c.fg }}>{props.children}</Text>
    </View>
  );
}

function ActionIcon(props: {
  icon: IconName;
  label: string;
  active?: boolean;
  activeBg?: string;
  activeFg?: string;
  disabled?: boolean;
  size?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const size = props.size ?? 28;
  return (
    <View
      role="button"
      accessibilityLabel={props.label}
      focusable={!props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      style={[
        {
          width: size,
          height: size,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: pillButton(),
          backgroundColor: props.active ? props.activeBg ?? ui().c.accentBg : "transparent",
          cursor: props.disabled ? "not-allowed" : props.onPress ? "pointer" : undefined,
          transitionProperty: "background-color, color",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        },
        props.style,
      ]}
      hoverStyle={props.disabled ? undefined : { backgroundColor: props.active ? props.activeBg ?? ui().c.accentBg : ui().c.row }}
      activeStyle={props.disabled ? undefined : { backgroundColor: ui().c.rowOn }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <Icon
        name={props.icon}
        size={Math.round(size * 0.53)}
        color={props.disabled ? ui().c.dis : props.active ? props.activeFg ?? ui().c.accentFg : ui().c.fg2}
      />
    </View>
  );
}

/** The library's small pill button, built here so its label and disabled state follow their signals. */
function Btn(props: {
  children?: JSX.Element;
  variant?: "primary" | "ghost" | "line";
  size?: "sm" | "md";
  icon?: IconName;
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const height = props.size === "sm" ? 28 : 32;
  const primary = props.variant === "primary";
  return (
    <View
      role="button"
      focusable={!props.disabled}
      onPress={props.disabled ? undefined : props.onPress}
      style={[
        {
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 7,
          height,
          paddingHorizontal: props.size === "sm" ? 11 : 14,
          borderRadius: pillButton(),
          backgroundColor: props.disabled
            ? ui().c.disFill
            : primary
              ? ui().c.accent
              : "transparent",
          boxShadow: props.disabled
            ? ui().shadow.softRing
            : primary
              ? undefined
              : props.variant === "line"
                ? `inset 0 0 0 1px ${hair()}`
                : undefined,
          cursor: props.disabled ? "not-allowed" : "pointer",
          transitionProperty: "background-color, box-shadow",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        },
        props.style,
      ]}
      hoverStyle={
        props.disabled
          ? undefined
          : { backgroundColor: primary ? ui().c.accent2 : ui().c.row }
      }
      activeStyle={props.disabled ? undefined : { opacity: 0.86 }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      <If when={props.icon !== undefined}>
        <Icon name={props.icon ?? "check"} size={13} color={props.disabled ? ui().c.dis : primary ? ui().c.onAccent : ui().c.fg2} />
      </If>
      <Text
        style={{
          fontFamily: ui().sans,
          fontSize: props.size === "sm" ? 12.5 : 13,
          fontWeight: 500,
          lineHeight: props.size === "sm" ? 24 : 26,
          color: props.disabled ? ui().c.dis : primary ? ui().c.onAccent : ui().c.fg2,
        }}
      >
        {props.children}
      </Text>
    </View>
  );
}

/** A 28px icon button whose refresh glyph makes one turn when its tick changes. */
function SpinButton(props: { tick: number; label: string; onPress: () => void }) {
  return (
    <Each of={[props.tick]} key={(n) => n}>
      {() => (
        <View
          role="button"
          accessibilityLabel={props.label}
          focusable
          onPress={props.onPress}
          style={{
            width: 28,
            height: 28,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: pillButton(),
            cursor: "pointer",
          }}
          hoverStyle={{ backgroundColor: ui().c.row }}
          focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        >
          <View
            style={{
              width: 15,
              height: 15,
              alignItems: "center",
              justifyContent: "center",
              animationName: props.tick > 0 && !reduceMotion() ? "spin" : "none",
              animationDuration: 700,
              animationTimingFunction: "ease",
              animationIterationCount: 1,
            }}
          >
            <Icon name="refresh" size={15} tone="fg2" />
          </View>
        </View>
      )}
    </Each>
  );
}

interface ParaWord {
  text: string;
  hl: boolean;
  space: boolean;
  spaceHl: boolean;
}

function paraWords(text: string, changed?: string): ParaWord[] {
  const needle = changed ?? "";
  const from = needle ? text.indexOf(needle) : -1;
  const to = from < 0 ? -1 : from + needle.length;
  const tokens = text.split(" ").filter(Boolean);
  const out: ParaWord[] = [];
  let p = 0;
  for (let i = 0; i < tokens.length; i++) {
    const a = text.indexOf(tokens[i], p);
    p = a + tokens[i].length;
    const hl = from >= 0 && a < to && p > from;
    out.push({ text: tokens[i], hl, space: i < tokens.length - 1, spaceHl: hl && p < to });
  }
  return out;
}

/* ================================================================ Live answer */

export interface LiveSource {
  n: number;
  title: string;
  detail?: string;
  mark?: string;
  color?: string;
}

interface LiveToken {
  text: string;
  cites: { n: number; rest: string }[];
}

function liveWords(text: string, streaming: boolean): LiveToken[] {
  const toks = text.split(" ").filter(Boolean);
  if (streaming && /^\[\d*$/.test(toks[toks.length - 1] ?? "")) toks.pop();
  const out: LiveToken[] = [];
  let pending: { n: number; rest: string }[] = [];
  for (const tok of toks) {
    const m = tok.match(/^\[(\d+)\](.*)$/);
    if (m && out.length) {
      pending = [...pending, { n: +m[1], rest: m[2] }];
      out[out.length - 1].cites = pending;
    } else {
      pending = [];
      out.push({ text: tok, cites: [] });
    }
  }
  return out;
}

function LiveWord(props: {
  word: LiveToken;
  done: boolean;
  active: number | null;
  onHover: (n: number | null) => void;
  onPick: (n: number) => void;
}) {
  const motion = createMotion({
    initial: { opacity: 0 },
    enter: {
      keyframes: { opacity: [0, 1], translateY: [3, 0] },
      duration: reduceMotion() ? 0 : ui().motion.slow,
      easing: Easing.out(Easing.cubic),
    },
  });
  return (
    <Row gap={0} align="flex-end" style={[{ flexShrink: 0 }, motion.style]}>
      <TT size={14} style={{ lineHeight: 23 }}>{props.word.text}</TT>
      <Each of={props.word.cites} key="index">
        {(c) => (
          <Row gap={0} align="flex-end">
            <View
              role="button"
              focusable={props.done}
              accessibilityLabel={`Source ${c().n}`}
              onPress={props.done ? () => props.onPick(c().n) : undefined}
              onMouseEnter={props.done ? () => props.onHover(c().n) : undefined}
              onMouseLeave={props.done ? () => props.onHover(null) : undefined}
              style={{
                minWidth: 17,
                height: 17,
                paddingHorizontal: 4,
                marginLeft: 2,
                marginRight: 2,
                marginBottom: 3,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: ui().r.tiny,
                backgroundColor: props.active === c().n ? ui().c.accentBg : ui().c.hover,
                cursor: props.done ? "pointer" : "default",
                transitionProperty: "background-color",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
              hoverStyle={props.done ? { backgroundColor: ui().c.accentBg } : undefined}
            >
              <TT size={10.5} weight={500} tone={props.active === c().n ? "accentFg" : "fg2"} style={{ lineHeight: 17 }}>
                {c().n}
              </TT>
            </View>
            <TT size={14} style={{ lineHeight: 23 }}>{c().rest}</TT>
          </Row>
        )}
      </Each>
      <TT size={14} style={{ lineHeight: 23 }}>{" "}</TT>
    </Row>
  );
}

const LIVE_SOURCES: LiveSource[] = [
  { n: 1, mark: "F", color: "#7314fa", title: "Funnel data", detail: "Amplitude, last 30 days" },
  { n: 2, mark: "N", color: "#0963da", title: "Session notes", detail: "Notion, 8 interviews" },
  { n: 3, mark: "S", color: "#ce1141", title: "Onboarding.fig", detail: "Figma, step 2" },
];

const FIRST_QUESTION = "Where are people dropping off in onboarding?";
const FIRST_ANSWER =
  "Most people leave at the workspace step [1]. It asks for a team name before anyone has made anything, and five of eight people in interviews paused there [2]. Moving it after the first project, and filling the name from the email domain, should help [3].";
const FOLLOW_UPS = ["Show the drop-off by device", "Draft a fix for the workspace step"];
const ALTERNATIVES: Record<string, string> = {
  "Show the drop-off by device":
    "On mobile the workspace step loses 41% [1], on desktop 23% [1]. Most of the mobile drop comes from the keyboard covering Continue [3].",
  "Draft a fix for the workspace step":
    "Ask for the team name after the first project, and fill it from the email domain so most people never type it [2]. On mobile, keep Continue above the keyboard [3].",
};
const THOUGHTS = [
  "Read the funnel for the last 30 days",
  "Matched the drop to the interview notes",
  "Checked step 2 in Onboarding.fig",
];

export interface LiveAnswerProps {
  question?: string;
  answer?: string;
  sources?: LiveSource[];
  followUps?: string[];
  alternatives?: Record<string, string>;
  thoughts?: string[];
  onFollowUp?: (question: string) => void;
  onRate?: (rating: "up" | "down" | null) => void;
  onCopy?: (answer: string) => void;
}

export function LiveAnswer(props: LiveAnswerProps = {}) {
  const first = props.question ?? FIRST_QUESTION;
  const base = props.answer ?? FIRST_ANSWER;
  const sources = props.sources ?? LIVE_SOURCES;
  const followUps = props.followUps ?? FOLLOW_UPS;
  const alternatives = props.alternatives ?? ALTERNATIVES;
  const thoughts = props.thoughts ?? THOUGHTS;

  const question = signal(first);
  const text = signal("");
  const phase = signal<"thinking" | "answering" | "done">("thinking");
  const hovered = signal<number | null>(null);
  const pinned = signal<number | null>(null);
  const listOpen = signal(false);
  const thoughtsOpen = signal(false);
  const rating = signal<"good" | "bad" | null>(null);
  const copied = signal(false);

  let timers: number[] = [];
  let copyTimer: number | undefined;
  const later = (ms: number, fn: () => void) => {
    timers.push(setTimeout(fn, ms));
  };
  const clearTimers = () => {
    for (const id of timers) clearTimeout(id);
    timers = [];
  };
  const stop = () => {
    clearTimers();
    phase.set("done");
  };
  const start = (q: string) => {
    clearTimers();
    clearTimeout(copyTimer);
    question.set(q);
    text.set("");
    phase.set("thinking");
    hovered.set(null);
    pinned.set(null);
    listOpen.set(false);
    const hadRating = rating();
    rating.set(null);
    if (hadRating) props.onRate?.(null);
    thoughtsOpen.set(false);
    copied.set(false);
    const full = alternatives[q] ?? base;
    later(760, () => {
      phase.set("answering");
      const tokens = full.split(" ");
      let i = 0;
      const tick = () => {
        if (phase() !== "answering") return;
        i += 1;
        text.set(tokens.slice(0, i).join(" "));
        if (i >= tokens.length) phase.set("done");
        else later(44, tick);
      };
      later(60, tick);
    });
  };
  effect(() => {
    start(first);
    return () => {
      clearTimers();
      clearTimeout(copyTimer);
    };
  });

  const active = () => pinned() ?? hovered();
  const activeSource = () => sources.find((s) => s.n === active()) ?? null;
  const plain = () => text().replace(/\s*\[\d+\]/g, "").replace(/\s+/g, " ").trim();
  const copy = () => {
    const value = plain();
    Clipboard.writeText(value);
    copied.set(true);
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => copied.set(false), 1500);
    props.onCopy?.(value);
  };
  const pick = (n: number) => {
    const next = pinned() === n ? null : n;
    pinned.set(next);
    if (next !== null) listOpen.set(true);
  };
  const emitRating = (next: "good" | "bad" | null) =>
    props.onRate?.(next === "good" ? "up" : next === "bad" ? "down" : null);
  const up = () => {
    const next = rating() === "good" ? null : "good";
    rating.set(next);
    emitRating(next);
  };
  const down = () => {
    const next = rating() === "bad" ? null : "bad";
    rating.set(next);
    emitRating(next);
  };
  const badge = (s: LiveSource) => (ui().style === "studio"
    ? { background: ui().c.chip, color: ui().c.fg2, ring: `inset 0 0 0 1px ${ui().c.line}` }
    : { background: s.color ?? ui().c.c1, color: "#ffffff", ring: undefined });
  const sourceCard = (s: LiveSource) => (
    <Panel pad={12} elevation="toast" style={{ width: 300 }}>
      <Row gap={10}>
        <View
          style={{
            width: 20,
            height: 20,
            borderRadius: ui().r.tiny,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: badge(s).background,
            boxShadow: badge(s).ring,
          }}
        >
          <TT size={10} weight={500} color={badge(s).color}>{s.mark ?? s.title.charAt(0)}</TT>
        </View>
        <Col gap={1} style={{ flex: 1 }}>
          <TT size={13} weight={500}>{s.title}</TT>
          <TT size={12} tone="muted">{s.detail}</TT>
        </Col>
        <Icon name="ext" size={13} tone="muted" />
      </Row>
    </Panel>
  );
  return (
    <Col
      gap={14}
      style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && (pinned() !== null || listOpen())) {
          pinned.set(null);
          listOpen.set(false);
        }
      }}
    >
      <Bubble>{question()}</Bubble>

      <If when={phase() === "thinking"}>
        <Row gap={8}>
          <Spinner size={13} />
          <Shimmer style={{ lineHeight: 19 }}>Thinking</Shimmer>
        </Row>
      </If>

      <View style={{ position: "relative" }}>
      <If when={phase() !== "thinking"}>
        <Row gap={8} align="center">
          <View
            role="button"
            focusable
            onPress={() => thoughtsOpen.set(!thoughtsOpen())}
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingVertical: 2,
              paddingHorizontal: 8,
              marginLeft: -8,
              borderRadius: pillButton(),
              cursor: "pointer",
            }}
            hoverStyle={{ backgroundColor: ui().c.row }}
          >
            <TT size={13.5} tone="muted">3 steps · 2s</TT>
            <Icon
              name="chev-d"
              size={11}
              tone="muted"
              style={{
                transform: [{ rotate: thoughtsOpen() ? "180deg" : "0deg" }],
                transitionProperty: "transform",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
            />
          </View>
          <View style={{ flex: 1 }} />
          <Btn
            size="sm"
            variant="ghost"
            icon={phase() === "answering" ? "stop" : "refresh"}
            onPress={() => (phase() === "answering" ? stop() : start(question()))}
          >
            {phase() === "answering" ? "Stop" : "Ask again"}
          </Btn>
        </Row>
      </If>

      <Fold open={thoughtsOpen()}>
        <View style={{ borderLeftWidth: 1, borderColor: hair(), paddingLeft: 12, display: "flex", flexDirection: "column", gap: 4 }}>
          <Each of={thoughts} key="index">
            {(line) => <TT size={13} tone="muted">{line()}</TT>}
          </Each>
        </View>
      </Fold>

      <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
        <Each of={liveWords(text(), phase() !== "done")} key="index">
          {(w) => (
            <LiveWord
              word={w()}
              done={phase() === "done"}
              active={active()}
              onHover={(n) => hovered.set(n)}
              onPick={pick}
            />
          )}
        </Each>
        <If when={phase() === "answering"}>
          <Shimmer style={{ fontSize: 14, lineHeight: 23, paddingLeft: 2 }}>▍</Shimmer>
        </If>
      </View>

      <If when={activeSource()}>
        {(s) => (
          <View style={{ marginTop: 10 }}>
            <Reveal>{sourceCard(s())}</Reveal>
          </View>
        )}
      </If>
      </View>

      <If when={phase() === "done"}>
        <Col gap={12}>
          <Row gap={6} align="center">
            <Row gap={2} style={{ marginLeft: -10 }}>
              <ActionIcon icon={copied() ? "check" : "copy"} label={copied() ? "Copied to clipboard" : "Copy"} onPress={copy} active={copied()} activeFg={ui().c.okMark} />
              <View
                style={{
                  transform: [{ rotate: rating() === "good" ? "-8deg" : "0deg" }],
                  transitionProperty: "transform",
                  transitionDuration: ui().motion.base,
                  transitionTimingFunction: ui().motion.easePop,
                }}
              >
                <ActionIcon icon="up-thumb" label="Good answer" active={rating() === "good"} activeBg={ui().c.okBg} activeFg={ui().c.ok} onPress={up} />
              </View>
              <View
                style={{
                  transform: [{ rotate: rating() === "bad" ? "-8deg" : "0deg" }],
                  transitionProperty: "transform",
                  transitionDuration: ui().motion.base,
                  transitionTimingFunction: ui().motion.easePop,
                }}
              >
                <ActionIcon icon="down-thumb" label="Bad answer" active={rating() === "bad"} activeBg={ui().c.badBg} activeFg={ui().c.bad} onPress={down} />
              </View>
              <ActionIcon icon="refresh" label="Try again" onPress={() => start(question())} />
            </Row>
            <View style={{ flex: 1 }} />
            <View
              role="button"
              focusable
              accessibilityLabel={listOpen() ? "Hide sources" : "Show sources"}
              onPress={() => listOpen.set(!listOpen())}
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                height: 28,
                paddingLeft: 6,
                paddingRight: 9,
                borderRadius: pillButton(),
                backgroundColor: listOpen() ? ui().c.row : "transparent",
                cursor: "pointer",
                transitionProperty: "background-color",
                transitionDuration: ui().motion.fast,
              }}
              hoverStyle={{ backgroundColor: ui().c.row }}
            >
              <Row gap={2}>
                <Each of={sources} key="index">
                  {(s) => (
                    <View
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: ui().r.tiny,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: badge(s()).background,
                        boxShadow: badge(s()).ring,
                      }}
                    >
                      <TT size={9.5} weight={500} color={badge(s()).color}>{s().mark ?? s().title.charAt(0)}</TT>
                    </View>
                  )}
                </Each>
              </Row>
              <TT size={12.5} tone="fg2">{sources.length} {sources.length === 1 ? "source" : "sources"}</TT>
              <Icon
                name="chev-d"
                size={11}
                tone="muted"
                style={{
                  transform: [{ rotate: listOpen() ? "180deg" : "0deg" }],
                  transitionProperty: "transform",
                  transitionDuration: ui().motion.base,
                  transitionTimingFunction: ui().motion.ease,
                }}
              />
            </View>
          </Row>

          <If when={listOpen()}>
            <Col gap={2} style={{ marginHorizontal: -8 }}>
              <Each of={sources} key="index">
                {(s, i) => (
                  <Reveal delay={staggerDelay(i())}>
                  <View
                    role="button"
                    focusable
                    onPress={() => pick(s().n)}
                    onMouseEnter={() => hovered.set(s().n)}
                    onMouseLeave={() => hovered.set(null)}
                    style={{
                      display: "flex",
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 10,
                      paddingVertical: 7,
                      paddingHorizontal: 8,
                      borderRadius: ui().square ? 0 : ui().r.inner,
                      backgroundColor: active() === s().n ? ui().c.row : "transparent",
                      cursor: "pointer",
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                    }}
                    hoverStyle={{ backgroundColor: ui().c.row }}
                  >
                    <View
                      style={{
                        width: 17,
                        height: 17,
                        borderRadius: ui().r.tiny,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: active() === s().n ? ui().c.accentBg : ui().c.hover,
                      }}
                    >
                      <TT size={10.5} weight={500} tone={active() === s().n ? "accentFg" : "fg2"}>{s().n}</TT>
                    </View>
                    <TT size={13} style={{ flexShrink: 0 }}>{s().title}</TT>
                    <TT size={12} tone="muted" numberOfLines={1} style={{ flex: 1 }}>{s().detail}</TT>
                    <Icon name="ext" size={11} tone="muted" />
                  </View>
                  </Reveal>
                )}
              </Each>
            </Col>
          </If>
        </Col>
      </If>

      <If when={phase() === "done"}>
        <Col gap={6} align="flex-start">
          <Each of={followUps} key="index">
            {(q, i) => (
              <Reveal delay={staggerDelay(i())}>
              <View
                role="button"
                focusable
                onPress={() => {
                  start(q());
                  props.onFollowUp?.(q());
                }}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingVertical: 6,
                  paddingLeft: 10,
                  paddingRight: 12,
                  borderRadius: pillButton(),
                  backgroundColor: ui().c.surface,
                  boxShadow: `inset 0 0 0 1px ${hair()}`,
                  cursor: "pointer",
                }}
                hoverStyle={{ boxShadow: `inset 0 0 0 1px ${ui().c.faint}` }}
              >
                <Icon name="chev-r" size={11} tone="muted" />
                <TT size={13} tone="fg2">{q()}</TT>
              </View>
              </Reveal>
            )}
          </Each>
        </Col>
      </If>

    </Col>
  );
}

export function LiveAnswerDemo() {
  return (
    <View style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}>
      <LiveAnswer />
    </View>
  );
}

/* ================================================================ Composer */

export interface ComposerAttachment {
  key: string;
  label: string;
  type?: string;
}

export interface ComposerOption {
  value: string;
  label?: string;
  detail?: string;
  icon?: IconName;
}

const CONTEXTS: ComposerOption[] = [
  { value: "Pricing page", detail: "Figma · this file", icon: "figma" },
  { value: "Onboarding.fig", detail: "Figma frame", icon: "figma" },
  { value: "Website repo", detail: "main branch", icon: "code" },
];
const MODES: ComposerOption[] = [
  { value: "Chat", detail: "Answer only, change nothing", icon: "eye" },
  { value: "Plan", detail: "Propose steps before it starts", icon: "list" },
  { value: "Build", detail: "Change files on a new branch", icon: "edit" },
];

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds) % 60).padStart(2, "0");
}

function attachmentIcon(file: ComposerAttachment): IconName {
  const type = (file.type ?? "").toLowerCase();
  const label = file.label.toLowerCase();
  if (type.includes("figma") || label.endsWith(".fig")) return "figma";
  if (type.includes("image") || /\.(png|jpe?g|gif|webp|svg)$/.test(label)) return "image";
  return "file-text";
}

function ChipSelect(props: { icon: IconName; label: string; open: boolean; onPress: () => void }) {
  return (
    <View
      role="button"
      focusable
      accessibilityLabel={props.label}
      onPress={props.onPress}
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 32,
        paddingHorizontal: 10,
        borderRadius: pillButton(),
        backgroundColor: props.open ? ui().c.row : "transparent",
        boxShadow: props.open ? `inset 0 0 0 1px ${hair()}` : undefined,
        cursor: "pointer",
        transitionProperty: "background-color",
        transitionDuration: ui().motion.fast,
      }}
      hoverStyle={{ backgroundColor: ui().c.row }}
    >
      <Icon name={props.icon} size={14} tone="muted" />
      <Text style={{ fontFamily: ui().sans, fontSize: 13, lineHeight: 20, color: ui().c.fg2 }}>{props.label}</Text>
      <Icon
        name="chev-d"
        size={11}
        tone="muted"
        style={{
          transform: [{ rotate: props.open ? "180deg" : "0deg" }],
          transitionProperty: "transform",
          transitionDuration: ui().motion.base,
          transitionTimingFunction: ui().motion.ease,
        }}
      />
    </View>
  );
}

export interface ComposerSend {
  text: string;
  attachments: ComposerAttachment[];
  context: string;
  mode: string;
}

export interface ComposerProps {
  placeholder?: string;
  defaultContext?: string;
  defaultMode?: string;
  /** Controlled input text. Parent owns clearing after send; read live, never snapshotted. */
  value?: string;
  /** Controlled running state: true shows Stop and calls onStop instead of the demo timer. */
  running?: boolean;
  onStop?: () => void;
  /** Demo decoration switches; all default true. */
  showThread?: boolean;
  showAttachments?: boolean;
  showMic?: boolean;
  /** Width of the whole composer; defaults to 430pt, chat may pass "100%" or 760. */
  maxWidth?: number | `${number}%`;
  /** Footer slots: footerStart is leftmost, toolbar sits after the context chip,
   * beforeSend sits immediately left of the send/stop button (after the mic),
   * and footerEnd is rightmost after the send button. All are read live. */
  footerStart?: JSX.Element;
  toolbar?: JSX.Element;
  /** Right-side control placed directly before Send/Stop, e.g. a model picker. */
  beforeSend?: JSX.Element;
  footerEnd?: JSX.Element;
  /** Empty arrays hide the context/mode chips and their menus. */
  contexts?: ComposerOption[];
  modes?: ComposerOption[];
  /** An empty array hides the default brand-guide.pdf chip. */
  attachments?: ComposerAttachment[];
  onSend?: (message: ComposerSend) => void;
  onChange?: (value: string) => void;
  onContextChange?: (context: string) => void;
  onModeChange?: (mode: string) => void;
  onAddAttachment?: () => ComposerAttachment | void;
  onRemoveAttachment?: (attachment: ComposerAttachment) => void;
}

export function Composer(props: ComposerProps = {}) {
  const contexts = () => props.contexts ?? CONTEXTS;
  const modes = () => props.modes ?? MODES;
  const showThread = () => props.showThread !== false;
  const showAttachments = () => props.showAttachments !== false;
  const showMic = () => props.showMic !== false;
  const controlledValue = () => props.value !== undefined;
  const controlledRunning = () => props.running !== undefined;
  const text = signal(props.value ?? "");
  const thread = signal<string[]>([]);
  const attachments = signal<ComposerAttachment[]>([{ key: "brief", label: "brand-guide.pdf" }]);
  const leaving = signal<string[]>([]);
  const context = signal(props.defaultContext ?? contexts()[0]?.value ?? "Pricing page");
  const mode = signal(props.defaultMode ?? modes()[0]?.value ?? "Chat");
  const menu = signal<"context" | "mode" | null>(null);
  const listening = signal(false);
  const seconds = signal(0);
  const busy = signal(false);
  let replyTimer: number | undefined;
  let exitTimers: number[] = [];

  effect(() => {
    if (!listening()) return;
    const id = setInterval(() => seconds.update((n) => n + 1), 1000);
    return () => clearInterval(id);
  });

  const modeOption = () => modes().find((m) => m.value === mode()) ?? modes()[0] ?? MODES[0];
  const contextOption = () => contexts().find((c) => c.value === context()) ?? contexts()[0] ?? CONTEXTS[0];
  /** Props are read in accessors so a parent updating them mid-run is reflected at once. */
  const shownText = () => (controlledValue() ? props.value! : text());
  const shownAttachments = () => (showAttachments() ? (props.attachments ?? attachments()) : []);
  const isBusy = () => props.running ?? busy();
  const canSend = () => shownText().trim().length > 0;
  const finishRemove = (key: string) => {
    const file = shownAttachments().find((f) => f.key === key) ?? attachments().find((f) => f.key === key);
    attachments.update((list) => list.filter((f) => f.key !== key));
    leaving.update((list) => list.filter((id) => id !== key));
    if (file) props.onRemoveAttachment?.(file);
  };
  const removeAttachment = (key: string) => {
    if (leaving().includes(key)) return;
    if (reduceMotion()) {
      finishRemove(key);
      return;
    }
    leaving.update((list) => [...list, key]);
    exitTimers.push(setTimeout(() => finishRemove(key), ui().motion.exit));
  };
  const addAttachment = () => {
    const custom = props.onAddAttachment?.();
    const next = custom ?? { key: "shot", label: "hero-shot.png" };
    if (attachments().some((f) => f.key === next.key)) return;
    attachments.update((list) => [...list, next]);
  };
  const stop = () => {
    props.onStop?.();
    if (controlledRunning()) return;
    clearTimeout(replyTimer);
    busy.set(false);
  };
  const send = () => {
    if (!canSend() || isBusy()) return;
    const value = shownText().trim();
    props.onSend?.({ text: value, attachments: shownAttachments(), context: context(), mode: mode() });
    // Demo bubbles and the fake busy timer belong to the uncontrolled specimen only.
    if (showThread() && !controlledValue() && !controlledRunning()) thread.update((list) => [...list, value].slice(-2));
    if (!controlledValue()) text.set("");
    if (!controlledValue()) {
      attachments.set([]);
      leaving.set([]);
    }
    if (!controlledRunning()) {
      busy.set(true);
      clearTimeout(replyTimer);
      replyTimer = setTimeout(() => busy.set(false), 1400);
    }
  };
  const options = () => (menu() === "context" ? contexts() : modes());
  const pick = (value: string) => {
    const from = menu() === "context" ? contexts() : modes();
    if (!from.some((o) => o.value === value)) return;
    if (menu() === "context") {
      context.set(value);
      props.onContextChange?.(value);
    } else {
      mode.set(value);
      props.onModeChange?.(value);
    }
    menu.set(null);
  };
  effect(() => () => {
    clearTimeout(replyTimer);
    for (const id of exitTimers) clearTimeout(id);
  });
  const startListening = () => {
    seconds.set(0);
    listening.set(true);
  };

  return (
    <Col
      gap={12}
      style={{ width: "100%", maxWidth: props.maxWidth ?? 430, alignSelf: "center", position: "relative" }}
      onKeyDown={(e) => {
        if (e.key !== "Escape") return;
        if (menu() !== null) menu.set(null);
        else if (listening()) listening.set(false);
        else if (isBusy()) stop();
      }}
    >
      <If when={showThread()}>
        <Each of={thread()} key="index">
          {(message) => <Reveal><Bubble>{message()}</Bubble></Reveal>}
        </Each>
      </If>

      <If when={ menu() !== null }>
        <PopShell
          origin={menu() === "context" ? "bottom left" : "bottom right"}
          style={{
            bottom: 62, width: 270,
            left: menu() === "context" ? 8 : undefined,
            right: menu() === "mode" ? 8 : undefined,
          }}
        >
        <Panel pad={6} elevation="pop" radius={ui().r.inner} style={{ width: "100%" }}>
          <TT size={11} tone="muted" style={{ paddingHorizontal: 8, paddingTop: 4, paddingBottom: 4 }}>
            {menu() === "context" ? "Working on" : "The agent may"}
          </TT>
          <Each of={options()} key="index">
            {(option) => (
              <GlideSurface
                role="menuitemradio"
                accessibilityLabel={option().label ?? option().value}
                accessibilityState={{ checked: (menu() === "context" ? context() : mode()) === option().value }}
                focusable
                onPress={() => pick(option().value)}
                glideColor={ui().c.hover}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 9,
                  height: 38,
                  paddingHorizontal: 8,
                  borderRadius: ui().r.sm,
                  cursor: "pointer",
                }}
              >
                <Icon name={option().icon ?? (menu() === "context" ? "figma" : "eye")} size={14} tone="muted" />
                <Col gap={0} style={{ flex: 1 }}>
                  <TT size={12.5}>{option().label ?? option().value}</TT>
                  <If when={option().detail !== undefined}>
                    <TT size={10.5} tone="muted" numberOfLines={1}>{option().detail ?? ""}</TT>
                  </If>
                </Col>
                <If when={(menu() === "context" ? context() : mode()) === option().value}>
                  <Icon name="check" size={12} tone="accentFg" />
                </If>
              </GlideSurface>
            )}
          </Each>
        </Panel>
        </PopShell>
      </If>

      <View
        style={{
          backgroundColor: ui().c.surface,
          borderRadius: ui().r.box,
          boxShadow: ui().shadow.card,
          padding: 14,
          display: "flex",
          flexDirection: "column",
          gap: 10,
          transitionProperty: "box-shadow",
          transitionDuration: ui().motion.fast,
        }}
      >
        <If when={shownAttachments().length > 0}>
          <Row gap={6} wrap>
            <Each of={shownAttachments()} key={(f) => f.key}>
              {(file) => {
                const gone = () => leaving().includes(file().key);
                return (
                  <Reveal>
                    <Row
                      gap={6}
                      style={{
                        height: 26,
                        paddingLeft: 8,
                        paddingRight: 4,
                        borderRadius: pillButton(),
                        backgroundColor: ui().c.surface,
                        boxShadow: `inset 0 0 0 1px ${hair()}`,
                        opacity: gone() ? 0 : 1,
                        transform: [{ translateY: gone() ? -3 : 0 }],
                        transitionProperty: "opacity, transform",
                        transitionDuration: ui().motion.exit,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                    >
                      <Icon name={attachmentIcon(file())} size={12} tone="muted" />
                      <TT size={12.5}>{file().label}</TT>
                      <ActionIcon icon="x" label={`Remove ${file().label}`} size={18} onPress={() => removeAttachment(file().key)} />
                    </Row>
                  </Reveal>
                );
              }}
            </Each>
          </Row>
        </If>

        <Input
          value={shownText()}
          onChange={(e) => {
            text.set(e.value);
            props.onChange?.(e.value);
          }}
          placeholder={listening() ? "Listening…" : props.placeholder ?? "Ask the design agent, or attach a frame"}
          multiline
          autoCorrect={false}
          autoCapitalize="none"
          submitBehavior="submit"
          accessibilityLabel="Message"
          onSubmit={() => send()}
          style={{
            width: "100%",
            minHeight: 52,
            maxHeight: 120,
            fontFamily: ui().sans,
            fontSize: 14,
            lineHeight: 21,
            color: ui().c.fg,
            padding: 0,
            backgroundColor: "transparent",
            placeholderColor: ui().c.muted,
            caretColor: ui().c.accent,
          }}
        />

        <If
          when={listening()}
          else={
            <Row gap={4}>
              {props.footerStart}
              <If when={showAttachments()}>
                <ActionIcon icon="clip" label="Attach a file" size={32} onPress={addAttachment} />
              </If>
              <If when={contexts().length > 0}>
                <ChipSelect icon={contextOption().icon ?? "figma"} label={contextOption().value} open={menu() === "context"} onPress={() => menu.set(menu() === "context" ? null : "context")} />
              </If>
              {props.toolbar}
              <View style={{ flex: 1 }} />
              <If when={modes().length > 0}>
                <ChipSelect icon={modeOption().icon ?? "eye"} label={modeOption().value} open={menu() === "mode"} onPress={() => menu.set(menu() === "mode" ? null : "mode")} />
              </If>
              <If when={showMic()}>
                <ActionIcon icon="mic" label="Dictate" size={32} onPress={startListening} />
              </If>
              {props.beforeSend}
              <View
                role="button"
                accessibilityLabel={isBusy() ? "Stop" : "Send"}
                focusable={isBusy() || canSend()}
                onPress={isBusy() ? stop : canSend() ? send : undefined}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: isBusy() || canSend() ? ui().c.accent : ui().c.disFill,
                  flexShrink: 0,
                  cursor: isBusy() || canSend() ? "pointer" : "not-allowed",
                  transitionProperty: "background-color, opacity",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={isBusy() || canSend() ? { backgroundColor: ui().c.accent2 } : undefined}
                activeStyle={{ opacity: 0.82 }}
                focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
              >
                <Icon name={isBusy() ? "stop" : "up"} size={15} color={isBusy() || canSend() ? ui().c.onAccent : ui().c.dis} />
              </View>
              {props.footerEnd}
            </Row>
          }
        >
          <Row gap={8}>
            <View
              style={{
                width: 8,
                height: 8,
                borderRadius: 999,
                backgroundColor: ui().c.badMark,
                animationName: reduceMotion() ? "none" : "pulse",
                animationDuration: 1600,
                animationIterationCount: "infinite",
              }}
            />
            <TT size={13}>Listening</TT>
            <TT size={13} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{clock(seconds())}</TT>
            <View style={{ flex: 1 }} />
            <Pill size="sm" variant="ghost" onPress={() => listening.set(false)}>Cancel</Pill>
            <Pill size="sm" variant="primary" onPress={() => listening.set(false)}>Done</Pill>
          </Row>
        </If>
      </View>
    </Col>
  );
}

export function ComposerDemo() {
  return <Composer />;
}

/* ================================================================ Answer action bar */

export interface AnswerVersion {
  text: string;
  changed?: string;
  meta?: string;
}

export interface AnswerActionBarProps {
  question?: string;
  versions?: AnswerVersion[];
  reasons?: string[];
  onCopy?: (text: string) => void;
  onRegenerate?: (versionIndex: number) => void;
  onVersionChange?: (versionIndex: number) => void;
  onRate?: (rating: "up" | "down" | null, reason?: string) => void;
}

const BAR_VERSIONS: AnswerVersion[] = [
  {
    text: "The annual plan is $144 a year, which saves 20% over paying monthly. Most teams break even in the second month.",
    meta: "Sonnet 5.5 · 6.2s",
  },
  {
    text: "The annual plan is $156 a year, so you save 21%, or $60 a year, over paying monthly. Most teams break even in the second month.",
    changed: "21%, or $60 a year",
    meta: "Sonnet 5.5 · 5.4s",
  },
];
const BAR_REASONS = ["Wrong numbers", "Too long", "Not our tone", "Missed the brief"];

function Waveform(props: { playing: boolean; color: string }) {
  const heights = [6, 11, 8, 13, 5, 10];
  return (
    <Row gap={2} align="center" style={{ height: 15, paddingHorizontal: 2 }}>
      {heights.map((h, i) => (
        <View
          style={{
            width: 2.5,
            height: h,
            borderRadius: 2,
            backgroundColor: props.color,
            opacity: props.playing ? 1 : 0.5,
            animationName: props.playing && !reduceMotion() ? "pulse" : "none",
            animationDuration: 620 + i * 90,
            animationDelay: i * 70,
            animationIterationCount: "infinite",
          }}
        />
      ))}
    </Row>
  );
}

export function AnswerActionBar(props: AnswerActionBarProps = {}) {
  const versions = props.versions?.length ? props.versions : BAR_VERSIONS;
  const reasons = props.reasons ?? BAR_REASONS;
  const at = signal(0);
  const ratings = signal<Record<number, "up" | "down">>({});
  const rating = () => ratings()[at()] ?? null;
  const reason = signal("");
  const copied = signal(false);
  const reading = signal<"idle" | "playing" | "paused">("idle");
  const elapsed = signal(0);
  const spin = signal(0);
  let copyTimer: number | undefined;
  const current = () => versions[at()] ?? versions[0] ?? { text: "No answer versions yet.", meta: "" };
  const words = () => current().text.split(" ").filter(Boolean).length;
  const total = () => Math.max(1, Math.round(words() * 0.28));

  effect(() => {
    if (reading() !== "playing") return;
    const id = setInterval(() => elapsed.update((t) => t + 0.25), 250);
    return () => clearInterval(id);
  });
  effect(() => {
    if (reading() === "playing" && elapsed() >= total()) {
      reading.set("idle");
      elapsed.set(0);
    }
  });
  effect(() => () => clearTimeout(copyTimer));

  const goVersion = (next: number) => {
    const last = versions.length - 1;
    const target = Math.max(0, Math.min(last, next));
    at.set(target);
    reading.set("idle");
    elapsed.set(0);
    reason.set("");
    props.onVersionChange?.(target);
  };
  const regenerate = () => {
    spin.update((n) => n + 1);
    reading.set("idle");
    elapsed.set(0);
    const next = (at() + 1) % versions.length;
    at.set(next);
    props.onRegenerate?.(next);
    props.onVersionChange?.(next);
  };
  const copy = () => {
    const value = current().text;
    Clipboard.writeText(value);
    copied.set(true);
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => copied.set(false), 1500);
    props.onCopy?.(value);
  };
  const rate = (r: "up" | "down") => {
    const next = rating() === r ? null : r;
    ratings.update((map) => {
      const copyOf = { ...map };
      if (next) copyOf[at()] = next;
      else delete copyOf[at()];
      return copyOf;
    });
    if (next !== "down") reason.set("");
    props.onRate?.(next, next === "down" ? reason() || undefined : undefined);
  };
  const toggleReason = (r: string) => {
    const next = reason() === r ? "" : r;
    reason.set(next);
    props.onRate?.("down", next || undefined);
  };
  const toggleRead = () => {
    if (reading() === "playing") reading.set("paused");
    else if (reading() === "paused") reading.set("playing");
    else {
      elapsed.set(0);
      reading.set("playing");
    }
  };

  return (
    <Col gap={12} style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}>
      <Bubble>{props.question ?? "How much does the annual plan save?"}</Bubble>

      <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
        <Each of={paraWords(current().text, current().changed)} key={(w, i) => `${at()}:${i}`}>
          {(w) => (
            <TT
              size={14}
              style={{
                lineHeight: 23,
                backgroundColor: w().hl ? ui().c.hlOk : undefined,
                borderRadius: 3,
              }}
            >
              {w().text}
              {w().space ? " " : ""}
            </TT>
          )}
        </Each>
      </View>

      <Row gap={8} align="center" wrap>
        <Row
          gap={1}
          align="center"
          style={{
            padding: 3,
            borderRadius: pillButton(),
            backgroundColor: ui().c.surface,
            boxShadow: ui().shadow.card,
          }}
        >
          <ActionIcon icon={copied() ? "check" : "copy"} label={copied() ? "Copied to clipboard" : "Copy"} active={copied()} activeFg={ui().c.okMark} onPress={copy} />
          <SpinButton tick={spin()} label="Regenerate" onPress={regenerate} />
          <If when={versions.length > 1}>
            <Row gap={0} align="center">
              <ActionIcon icon="chev-l" label="Previous version" size={24} disabled={at() === 0} onPress={() => goVersion(at() - 1)} />
              <TT size={12} tone="muted" style={{ minWidth: 32, textAlign: "center", fontVariant: ["tabular-nums"] }}>
                {at() + 1} / {versions.length}
              </TT>
              <ActionIcon icon="chev-r" label="Next version" size={24} disabled={at() === versions.length - 1} onPress={() => goVersion(at() + 1)} />
            </Row>
          </If>
          <View style={{ width: 1, height: 16, backgroundColor: hair(), marginHorizontal: 4 }} />
          <View
            style={{
              transform: [{ rotate: rating() === "up" ? "-8deg" : "0deg" }],
              transitionProperty: "transform",
              transitionDuration: ui().motion.base,
              transitionTimingFunction: ui().motion.easePop,
            }}
          >
            <ActionIcon icon="up-thumb" label="Good answer" active={rating() === "up"} activeBg={ui().c.okBg} activeFg={ui().c.ok} onPress={() => rate("up")} />
          </View>
          <View
            style={{
              transform: [{ rotate: rating() === "down" ? "-8deg" : "0deg" }],
              transitionProperty: "transform",
              transitionDuration: ui().motion.base,
              transitionTimingFunction: ui().motion.easePop,
            }}
          >
            <ActionIcon icon="down-thumb" label="Bad answer" active={rating() === "down"} activeBg={ui().c.badBg} activeFg={ui().c.bad} onPress={() => rate("down")} />
          </View>
          <View style={{ width: 1, height: 16, backgroundColor: hair(), marginHorizontal: 4 }} />
          <View
            role="button"
            accessibilityLabel={reading() === "playing" ? "Pause reading" : "Read aloud"}
            focusable={words() > 0}
            onPress={words() > 0 ? toggleRead : undefined}
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              height: 28,
              paddingHorizontal: 7,
              borderRadius: pillButton(),
              backgroundColor: reading() !== "idle" ? ui().c.accentBg : "transparent",
              cursor: words() > 0 ? "pointer" : "not-allowed",
              opacity: words() > 0 ? 1 : 0.5,
              transitionProperty: "background-color",
              transitionDuration: ui().motion.fast,
              transitionTimingFunction: ui().motion.ease,
            }}
            hoverStyle={{ backgroundColor: reading() !== "idle" ? ui().c.accentBg : ui().c.row }}
          >
            <Icon
              name={reading() === "playing" ? "pause" : reading() === "paused" ? "play" : "vol"}
              size={12}
              color={reading() !== "idle" ? ui().c.accentFg : ui().c.fg2}
            />
            <View style={{ marginLeft: 5 }}>
              <Waveform
                playing={reading() === "playing"}
                color={reading() !== "idle" ? ui().c.accentFg : ui().c.fg2}
              />
            </View>
            <If when={reading() !== "idle"}>
              <TT size={11.5} color={ui().c.accentFg} style={{ marginLeft: 7, fontVariant: ["tabular-nums"] }}>
                {clock(elapsed())} / {clock(total())}
              </TT>
            </If>
          </View>
        </Row>
        <If when={(current().meta ?? "") !== ""}>
          <TT size={12} tone="muted">{current().meta ?? ""}</TT>
        </If>
      </Row>

      <Fold open={rating() === "down"}>
          <Col gap={8} style={{ paddingVertical: 2 }}>
            <TT size={13} weight={500}>What was off?</TT>
            <Row gap={6} wrap>
              <Each of={reasons} key="index">
                {(r) => {
                  const on = () => reason() === r();
                  return (
                    <View
                      role="button"
                      focusable
                      accessibilityState={{ pressed: on() }}
                      onPress={() => toggleReason(r())}
                      style={{
                        height: 24,
                        paddingHorizontal: 9,
                        justifyContent: "center",
                        borderRadius: pillButton(),
                        backgroundColor: on() ? ui().c.accentBg : ui().c.hover,
                        cursor: "pointer",
                        transitionProperty: "background-color, color",
                        transitionDuration: ui().motion.fast,
                      }}
                      hoverStyle={{ backgroundColor: on() ? ui().c.accentBg : ui().c.press }}
                    >
                      <TT size={12} tone={on() ? "accentFg" : "fg2"}>{r()}</TT>
                    </View>
                  );
                }}
              </Each>
            </Row>
            <If when={reason() !== ""}>
              <Row gap={6}>
                <Icon name="ok" size={12} color={ui().c.okMark} />
                <TT size={12.5} tone="muted">Noted · {reason()}</TT>
              </Row>
            </If>
          </Col>
      </Fold>
    </Col>
  );
}

export function AnswerActionBarDemo() {
  return <AnswerActionBar />;
}

/* ================================================================ Response versions */

const RV_VERSIONS = [
  "Most people leave at the workspace step. It asks for a team name before anyone has made anything, so five of eight interviews paused there.",
  "The workspace step loses 41% on mobile. The keyboard covers Continue, so ask for the team name after the first project instead.",
];

export interface ResponseVersionsProps {
  prompt?: string;
  versions?: string[];
  onVersionChange?: (versionIndex: number) => void;
  onRegenerate?: (versionIndex: number) => void;
  onCopy?: (text: string) => void;
}

export function ResponseVersions(props: ResponseVersionsProps = {}) {
  const versions = props.versions ?? RV_VERSIONS;
  const at = signal(0);
  const shown = signal(0);
  const phase = signal<"idle" | "out" | "in">("idle");
  const dir = signal(1);
  const copied = signal(false);
  const spin = signal(0);
  const regens = signal(0);
  const status = signal("");
  let timers: number[] = [];
  let copyTimer: number | undefined;
  const later = (ms: number, fn: () => void) => {
    timers.push(setTimeout(fn, ms));
  };
  effect(() => () => {
    for (const id of timers) clearTimeout(id);
  });

  const move = (next: number) => {
    if (phase() !== "idle" || next === at() || next < 0 || next >= versions.length) return;
    dir.set(next > at() ? 1 : -1);
    at.set(next);
    phase.set("out");
    props.onVersionChange?.(next);
    later(reduceMotion() ? 0 : 150, () => {
      shown.set(next);
      phase.set("in");
      later(20, () => phase.set("idle"));
    });
  };
  const regenerate = () => {
    if (phase() !== "idle") return;
    spin.update((n) => n + 1);
    regens.update((n) => n + 1);
    status.set("Writing a new version");
    later(1200, () => status.set(`${versions.length} versions · regenerated ${regens()}×`));
    const next = at() === versions.length - 1 ? 0 : at() + 1;
    props.onRegenerate?.(next);
    move(next);
  };
  const copy = () => {
    const value = versions[shown()] ?? "";
    Clipboard.writeText(value);
    copied.set(true);
    later(1500, () => copied.set(false));
    props.onCopy?.(value);
  };
  const tx = () => (phase() === "out" ? -dir() * 22 : phase() === "in" ? dir() * 22 : 0);
  const opacity = () => (phase() === "out" ? 0 : 1);

  return (
    <Col gap={14} style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}>
      <Bubble>{props.prompt ?? "Why are people leaving onboarding?"}</Bubble>

      <Col gap={8}>
        <View
          style={{
            transform: [{ translateX: tx() }],
            opacity: opacity(),
            transitionProperty: "transform, opacity",
            transitionDuration: reduceMotion() ? 0 : phase() === "idle" ? ui().motion.base : ui().motion.exit,
            transitionTimingFunction: ui().motion.ease,
          }}
        >
          <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap" }}>
            <Each of={paraWords(versions[shown()] ?? "")} key={(w, i) => `${shown()}:${i}`}>
              {(w) => (
                <TT size={14} style={{ lineHeight: 23 }}>
                  {w().text}
                  {w().space ? " " : ""}
                </TT>
              )}
            </Each>
          </View>
        </View>

        <Row gap={2} align="center" style={{ marginLeft: -6 }}>
          <ActionIcon icon="chev-l" label="Previous version" disabled={at() === 0 || phase() !== "idle"} onPress={() => move(at() - 1)} />
          <TT size={12} tone="muted" style={{ minWidth: 34, textAlign: "center", fontVariant: ["tabular-nums"] }}>
            {at() + 1} / {versions.length}
          </TT>
          <ActionIcon icon="chev-r" label="Next version" disabled={at() === versions.length - 1 || phase() !== "idle"} onPress={() => move(at() + 1)} />
          <SpinButton tick={spin()} label="Regenerate" onPress={regenerate} />
          <ActionIcon icon={copied() ? "check" : "copy"} label={copied() ? "Copied to clipboard" : "Copy"} active={copied()} activeFg={ui().c.okMark} onPress={copy} />
          <If when={status() !== ""}>
            <If when={regens() > 0 && status() === "Writing a new version"}>
              <Shimmer style={{ fontSize: 12, lineHeight: 18 }}>{status()}</Shimmer>
            </If>
            <If when={status() !== "Writing a new version"}>
              <TT size={12} tone="muted" style={{ marginLeft: 4 }}>{status()}</TT>
            </If>
          </If>
        </Row>
      </Col>
    </Col>
  );
}

export function ResponseVersionsDemo() {
  return <ResponseVersions />;
}

/* ================================================================ Model picker */

export interface ModelOption {
  id: string;
  name: string;
  mark: string;
  color: string;
  note: string;
  speed: number;
  quality: number;
  cost: number;
}

const MODELS: ModelOption[] = [
  { id: "sonnet", name: "Sonnet 5.5", mark: "S", color: "#0a66ff", note: "Balanced, the default for design work", speed: 4, quality: 4, cost: 3 },
  { id: "haiku", name: "Haiku 4.5", mark: "H", color: "#00a23d", note: "Fast and cheap for small edits", speed: 5, quality: 3, cost: 1 },
  { id: "opus", name: "Opus 4.5", mark: "O", color: "#7c4dff", note: "Deepest reasoning for hard problems", speed: 2, quality: 5, cost: 5 },
];
export interface ModelEffort {
  label: string;
  detail: string;
}

const EFFORTS: ModelEffort[] = [
  { label: "Off", detail: "Answers straight away" },
  { label: "Low", detail: "Up to 2k thinking tokens" },
  { label: "Medium", detail: "Up to 8k thinking tokens" },
  { label: "High", detail: "Up to 24k thinking tokens" },
];

function Meter(props: { value: number; selected: boolean }) {
  return (
    <Row gap={2} style={{ width: 34 }}>
      {[1, 2, 3, 4, 5].map((step) => (
        <View
          style={{
            flex: 1,
            height: 8,
            borderRadius: ui().r.tiny,
            backgroundColor: step <= props.value ? (props.selected ? ui().c.accentMark : ui().c.fg2) : ui().c.rail,
            transitionProperty: "background-color",
            transitionDuration: ui().motion.base,
            transitionTimingFunction: ui().motion.ease,
          }}
        />
      ))}
    </Row>
  );
}

export interface ModelPickerProps {
  models?: ModelOption[];
  efforts?: ModelEffort[];
  defaultModel?: string;
  defaultEffort?: number;
  onModelChange?: (model: ModelOption) => void;
  onEffortChange?: (effort: ModelEffort, index: number) => void;
}

export function ModelPicker(props: ModelPickerProps = {}) {
  const models = props.models ?? MODELS;
  const efforts = props.efforts ?? EFFORTS;
  const open = signal(true);
  const model = signal(props.defaultModel ?? models[0]?.id ?? "sonnet");
  const effort = signal(Math.max(0, Math.min(efforts.length - 1, props.defaultEffort ?? 2)));
  const picked = () => models.find((m) => m.id === model()) ?? models[0] ?? MODELS[0];
  const effortOption = () => efforts[effort()] ?? efforts[0] ?? EFFORTS[2];
  const pick = (id: string) => {
    model.set(id);
    open.set(false);
    const found = models.find((m) => m.id === id);
    if (found) props.onModelChange?.(found);
  };

  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 420, alignSelf: "center" }}>
      <View style={{ position: "relative" }}>
      <If when={open()}>
        <PopShell style={{ bottom: 42, right: 0, width: 360, maxWidth: "100%" }}>
          <Panel pad={6} elevation="pop" radius={ui().r.card} style={{ width: "100%" }}>
            <Row gap={10} style={{ paddingHorizontal: 10, paddingTop: 6, paddingBottom: 2 }}>
              <View style={{ width: 20 }} />
              <View style={{ flex: 1 }} />
              <TT size={10.5} tone="muted" align="center" style={{ width: 34 }}>Speed</TT>
              <TT size={10.5} tone="muted" align="center" style={{ width: 34 }}>Quality</TT>
              <TT size={10.5} tone="muted" align="center" style={{ width: 34 }}>Cost</TT>
            </Row>

            <Each of={models} key={(m) => m.id}>
              {(option) => {
                const selected = () => option().id === model();
                return (
                  <Row
                    role="radio"
                    accessibilityLabel={`${option().name}, ${option().note}`}
                    accessibilityState={{ checked: selected() }}
                    focusable
                    onPress={() => pick(option().id)}
                    gap={10}
                    style={{
                      paddingVertical: 8,
                      paddingHorizontal: 10,
                      borderRadius: ui().square ? 0 : ui().r.inner,
                      backgroundColor: selected() ? ui().c.accentBg : "transparent",
                      cursor: "pointer",
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                    }}
                    hoverStyle={{ backgroundColor: selected() ? ui().c.accentBg : ui().c.row }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: ui().square ? 0 : 6,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: option().color,
                        flexShrink: 0,
                      }}
                    >
                      <TT size={11} weight={500} color={inkOn(option().color)}>{option().mark}</TT>
                    </View>
                    <Col gap={0} style={{ flex: 1 }}>
                      <Row gap={6}>
                        <TT size={13} weight={500}>{option().name}</TT>
                        <If when={selected()}>
                          <Icon name="check" size={11} tone="accentFg" />
                        </If>
                      </Row>
                      <TT size={12} tone="muted" numberOfLines={1}>{option().note}</TT>
                    </Col>
                    <Meter value={option().speed} selected={selected()} />
                    <Meter value={option().quality} selected={selected()} />
                    <Meter value={option().cost} selected={selected()} />
                  </Row>
                );
              }}
            </Each>

            <Divider style={{ marginVertical: 6 }} />

            <Row gap={8} style={{ paddingHorizontal: 10, paddingBottom: 4 }}>
              <Icon name="brain" size={13} tone="muted" />
              <Col gap={0} style={{ flex: 1 }}>
                <TT size={13} weight={500}>Thinking</TT>
                <TT size={12} tone="muted">{effortOption().detail}</TT>
              </Col>
            </Row>
            <Row gap={2} style={{ padding: 2, borderRadius: pillButton(), backgroundColor: ui().c.chip, alignSelf: "flex-start" }}>
              <Each of={efforts} key={(e) => e.label}>
                {(e, i) => (
                  <View
                    role="button"
                    accessibilityLabel={e().label}
                    accessibilityState={{ selected: effort() === i() }}
                    focusable
                    onPress={() => {
                      effort.set(i());
                      props.onEffortChange?.(e(), i());
                    }}
                    style={{
                      height: 26,
                      paddingHorizontal: 11,
                      borderRadius: pillButton(),
                      justifyContent: "center",
                      cursor: "pointer",
                      backgroundColor: effort() === i() ? ui().c.surface : "transparent",
                      boxShadow: effort() === i() ? "0 1px 2px rgba(0,0,0,0.08)" : undefined,
                      transitionProperty: "background-color, box-shadow",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ backgroundColor: effort() === i() ? ui().c.surface : ui().c.hover }}
                  >
                    <TT size={12.5} tone={effort() === i() ? "fg" : "fg2"}>{e().label}</TT>
                  </View>
                )}
              </Each>
            </Row>
          </Panel>
        </PopShell>
      </If>

      <Row align="center">
        <TT size={12.5} tone="muted">Model for this chat</TT>
        <View style={{ flex: 1 }} />
        <View
          role="button"
          accessibilityLabel="Choose a model"
          accessibilityState={{ expanded: open() }}
          focusable
          onPress={() => open.set(!open())}
          style={{
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 7,
            height: 32,
            paddingLeft: 6,
            paddingRight: 10,
            borderRadius: pillButton(),
            backgroundColor: ui().c.surface,
            boxShadow: ui().shadow.card,
            cursor: "pointer",
          }}
          hoverStyle={{ boxShadow: ui().shadow.lift }}
        >
          <View
            style={{
              width: 20,
              height: 20,
              borderRadius: ui().square ? 0 : 6,
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: picked().color,
            }}
          >
            <TT size={11} weight={500} color={inkOn(picked().color)}>{picked().mark}</TT>
          </View>
          <TT size={13} weight={500}>{picked().name}</TT>
          <TT size={12.5} tone="muted">{effortOption().label}</TT>
          <Icon
            name="chev-d"
            size={11}
            tone="muted"
            style={{
              transform: [{ rotate: open() ? "180deg" : "0deg" }],
              transitionProperty: "transform",
              transitionDuration: ui().motion.base,
              transitionTimingFunction: ui().motion.ease,
            }}
          />
         </View>
       </Row>
      </View>

      <Row gap={6} style={{ paddingHorizontal: 2 }}>
        <Icon name="ok" size={12} color={ui().c.okMark} />
        <TT size={12.5} tone="muted">
          Set for this chat: {picked().name}, {effortOption().label.toLowerCase()} thinking
        </TT>
      </Row>
    </Col>
  );
}

export function ModelPickerDemo() {
  return (
    <View style={{ width: "100%", height: 470, justifyContent: "flex-end", alignItems: "center" }}>
      <ModelPicker />
    </View>
  );
}

/* ================================================================ Attachment tray */

export interface TrayFile {
  id: string;
  name: string;
  size: number;
  progress: number;
  detail?: string;
}

const TRAY_FILES: TrayFile[] = [
  { id: "guide", name: "brand-guide.pdf", size: 1_800_000, progress: 100, detail: "12 pages" },
  { id: "pricing", name: "pricing.csv", size: 84_000, progress: 100, detail: "48 rows" },
  { id: "shot", name: "hero-shot.png", size: 640_000, progress: 34 },
];

function fileKind(name: string): { label: string; fg: string; bg: string } {
  const ext = (name.split(".").pop() ?? "").toLowerCase();
  if (ext === "pdf") return { label: "PDF", fg: ui().c.pr, bg: ui().c.prBg };
  if (/png|jpg|jpeg|gif|webp|fig/.test(ext)) return { label: ext.slice(0, 3).toUpperCase(), fg: ui().c.pl, bg: ui().c.plBg };
  if (/csv|xlsx/.test(ext)) return { label: "CSV", fg: ui().c.pm, bg: ui().c.pmBg };
  return { label: ext.slice(0, 3).toUpperCase() || "TXT", fg: ui().c.pb, bg: ui().c.pbBg };
}

function fileBytes(bytes: number) {
  return bytes > 1_000_000 ? (bytes / 1_000_000).toFixed(1) + " MB" : Math.max(1, Math.round(bytes / 1000)) + " KB";
}

export interface AttachmentTrayProps {
  files?: TrayFile[];
  autoUpload?: boolean;
  composerPlaceholder?: string;
  onAdd?: (files: TrayFile[]) => void;
  onRemove?: (file: TrayFile) => void;
  onSend?: (text: string) => void;
}

export function AttachmentTray(props: AttachmentTrayProps = {}) {
  const files = signal<TrayFile[]>(props.files ?? TRAY_FILES);
  const leaving = signal<string[]>([]);
  let exitTimers: number[] = [];
  let noteSeq = 1;
  effect(() => {
    if (props.autoUpload === false) return;
    const id = setInterval(() => {
      files.update((list) => {
        let changed = false;
        const next = list.map((f) => {
          if (f.progress >= 100) return f;
          changed = true;
          return { ...f, progress: Math.min(100, f.progress + 7) };
        });
        return changed ? next : list;
      });
    }, 180);
    return () => clearInterval(id);
  });
  effect(() => () => {
    for (const id of exitTimers) clearTimeout(id);
  });

  const readable = () => files().filter((f) => f.progress >= 100).length;
  const addSample = () => {
    let added: TrayFile[] = [];
    files.update((list) => {
      if (list.length === 0) {
        added = props.files?.length ? props.files : TRAY_FILES;
        return added;
      }
      if (list.length >= 5) return list;
      const file = { id: `note-${noteSeq++}`, name: "interview-notes.md", size: 12_000, progress: 0 };
      added = [file];
      return [...list, file];
    });
    if (added.length > 0) props.onAdd?.(added);
  };
  const finishRemove = (file: TrayFile) => {
    files.update((list) => list.filter((f) => f.id !== file.id));
    leaving.update((list) => list.filter((id) => id !== file.id));
    props.onRemove?.(file);
  };
  const remove = (file: TrayFile) => {
    if (leaving().includes(file.id)) return;
    if (reduceMotion()) {
      finishRemove(file);
      return;
    }
    leaving.update((list) => [...list, file.id]);
    exitTimers.push(setTimeout(() => finishRemove(file), ui().motion.exit));
  };

  return (
    <Col gap={14} style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}>
      <Panel pad={12} elevation="card">
        <Col gap={8}>
          <View
            role="button"
            accessibilityLabel="Drop files here"
            focusable
            onPress={addSample}
            style={{
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: ui().c.rail,
              borderRadius: ui().r.inner,
              paddingVertical: 12,
              paddingHorizontal: 12,
              alignItems: "center",
              gap: 4,
              cursor: "pointer",
              transitionProperty: "background-color, border-color",
              transitionDuration: ui().motion.fast,
            }}
            hoverStyle={{ backgroundColor: ui().c.wash, borderColor: ui().c.faint }}
          >
            <View
              style={{
                width: 30,
                height: 30,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: ui().c.chip,
                marginBottom: 2,
              }}
            >
              <Icon name="upload" size={14} tone="fg2" />
            </View>
            <TT size={13} weight={500}>Drop files here</TT>
            <Row gap={4}>
              <TT size={12} tone="muted">or</TT>
              <TT size={12} tone="accentFg">add sample files</TT>
            </Row>
          </View>

          <Col gap={2}>
            <Each of={files()} key={(f) => f.id}>
              {(file) => {
                const kind = fileKind(file().name);
                const gone = () => leaving().includes(file().id);
                return (
                  <Reveal>
                  <Row
                    gap={10}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 2,
                      opacity: gone() ? 0 : 1,
                      transform: [{ translateY: gone() ? -3 : 0 }],
                      transitionProperty: "opacity, transform",
                      transitionDuration: ui().motion.exit,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                  >
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: ui().r.inner,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: kind.bg,
                        flexShrink: 0,
                      }}
                    >
                      <TT size={9.5} weight={500} color={kind.fg} style={{ letterSpacing: 0.2 }}>{kind.label}</TT>
                    </View>
                    <Col gap={3} style={{ flex: 1, minWidth: 0 }}>
                      <TT size={13} numberOfLines={1}>{file().name}</TT>
                      <Row gap={6}>
                        <TT size={12} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
                          {fileBytes(file().size)}
                          {file().progress < 100 ? ` · ${file().progress}%` : file().detail ? ` · ${file().detail}` : ""}
                        </TT>
                        <View style={{ flex: 1 }} />
                      </Row>
                      <If when={file().progress < 100}>
                        <View style={{ height: 2, borderRadius: 999, backgroundColor: ui().c.rail, overflow: "hidden", width: "100%" }}>
                          <View
                            style={{
                              height: 2,
                              width: "100%",
                              borderRadius: 999,
                              backgroundColor: kind.fg,
                              transform: [{ scaleX: file().progress / 100 }],
                              transformOrigin: "left",
                              transitionProperty: "transform",
                              transitionDuration: reduceMotion() ? 0 : 180,
                              transitionTimingFunction: "linear",
                            }}
                          />
                        </View>
                      </If>
                    </Col>
                    <If
                      when={file().progress >= 100}
                      else={<TT size={11} tone="muted" style={{ width: 34, textAlign: "right", fontVariant: ["tabular-nums"] }}>{file().progress}%</TT>}
                    >
                      <View
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 999,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: ui().c.okMark,
                          flexShrink: 0,
                        }}
                      >
                        <Icon name="check" size={10} color={ui().c.surface} />
                      </View>
                    </If>
                    <ActionIcon icon="x" label={`Remove ${file().name}`} onPress={() => remove(file())} />
                  </Row>
                  </Reveal>
                );
              }}
            </Each>
          </Col>

          <Row gap={6} style={{ minHeight: 18 }}>
            <If when={readable() > 0}>
              <Icon name="check" size={12} tone="ok" />
              <TT size={12.5} tone="muted">The agent can read {readable()} {readable() === 1 ? "file" : "files"} now</TT>
            </If>
            <If when={files().length === 0}>
              <TT size={12.5} tone="muted">No files yet · add one above</TT>
            </If>
          </Row>
        </Col>
      </Panel>

      <CompactComposer placeholder={props.composerPlaceholder} onSend={props.onSend} />
    </Col>
  );
}

function CompactComposer(props: { placeholder?: string; onSend?: (text: string) => void }) {
  const text = signal("");
  const chip = signal(true);
  const sent = signal(false);
  const send = () => {
    const value = text().trim();
    if (!value) return;
    props.onSend?.(value);
    text.set("");
    sent.set(true);
    setTimeout(() => sent.set(false), 1800);
  };
  return (
    <Col gap={6}>
      <Row
        gap={8}
        style={{
          backgroundColor: ui().c.surface,
          borderRadius: ui().r.box,
          boxShadow: ui().shadow.card,
          paddingVertical: 8,
          paddingHorizontal: 10,
        }}
      >
        <Icon name="clip" size={15} tone="muted" />
        <If when={chip()}>
          <Row
            gap={5}
            style={{
              height: 24,
              paddingLeft: 7,
              paddingRight: 3,
              borderRadius: pillButton(),
              backgroundColor: ui().c.chip,
            }}
          >
            <Icon name="file-text" size={11} tone="muted" />
            <TT size={11.5}>brand-guide.pdf</TT>
            <ActionIcon icon="x" label="Remove attachment brand-guide.pdf" size={16} onPress={() => chip.set(false)} />
          </Row>
        </If>
        <Input
          value={text()}
          onChange={(e) => text.set(e.value)}
          placeholder={props.placeholder ?? "Ask about these files"}
          onSubmit={send}
          accessibilityLabel={props.placeholder ?? "Ask about these files"}
          style={{
            flex: 1,
            fontFamily: ui().sans,
            fontSize: 13,
            color: ui().c.fg,
            padding: 0,
            backgroundColor: "transparent",
            placeholderColor: ui().c.muted,
            caretColor: ui().c.accent,
          }}
        />
        <View
          role="button"
          accessibilityLabel="Send"
          focusable
          onPress={send}
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: text().trim() ? ui().c.accent : ui().c.disFill,
            cursor: "pointer",
          }}
          hoverStyle={{ backgroundColor: text().trim() ? ui().c.accent2 : ui().c.disFill }}
        >
          <Icon name="up" size={13} color={text().trim() ? ui().c.onAccent : ui().c.dis} />
        </View>
      </Row>
      <If when={sent()}>
        <Row gap={6} style={{ paddingHorizontal: 4 }}>
          <Icon name="check" size={11} color={ui().c.okMark} />
          <TT size={12} tone="muted">Sent to the agent</TT>
        </Row>
      </If>
    </Col>
  );
}

export function AttachmentTrayDemo() {
  return <AttachmentTray />;
}

/* ================================================================ Feedback sheet */

const FB_REASONS = ["Wrong spacing", "Ignored my tokens", "Too many changes", "Broke the layout"];

function CheckBoxMark(props: { on: boolean }) {
  return (
    <View
      style={{
        width: 16,
        height: 16,
        borderRadius: ui().square ? 0 : 4,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: props.on ? ui().c.accent : ui().c.surface,
        boxShadow: props.on ? undefined : `inset 0 0 0 1px ${ui().c.fieldLine}`,
        transitionProperty: "background-color, box-shadow",
        transitionDuration: ui().motion.fast,
      }}
    >
      <View
        style={{
          opacity: props.on ? 1 : 0,
          transform: [{ scale: props.on ? 1 : 0.7 }],
          transitionProperty: "opacity, transform",
          transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
          transitionTimingFunction: ui().motion.easePop,
        }}
      >
        <Icon name="check" size={11} color={ui().c.onAccent} />
      </View>
    </View>
  );
}

export interface FeedbackSubmission {
  rating: "up" | "down" | null;
  reasons: string[];
  note: string;
}

export interface FeedbackSheetProps {
  answer?: string;
  reasons?: string[];
  defaultRating?: "up" | "down" | null;
  defaultOpen?: boolean;
  onRatingChange?: (rating: "up" | "down" | null) => void;
  onSubmit?: (feedback: FeedbackSubmission) => void;
}

export function FeedbackSheet(props: FeedbackSheetProps = {}) {
  const reasons = props.reasons ?? FB_REASONS;
  const rating = signal<"up" | "down" | null>(props.defaultRating ?? null);
  const open = signal(props.defaultOpen ?? props.defaultRating === "down");
  const picked = signal<string[]>([]);
  const note = signal("");
  const sending = signal(false);
  const sent = signal(false);
  const shouldSend = () => picked().length > 0 || note().trim().length > 0;
  const toggle = (reason: string) => {
    picked.update((list) => (list.includes(reason) ? list.filter((r) => r !== reason) : [...list, reason]));
  };
  const up = () => {
    const next = rating() === "up" ? null : "up";
    rating.set(next);
    open.set(false);
    props.onRatingChange?.(next);
  };
  const down = () => {
    const on = rating() !== "down";
    const next = on ? "down" : null;
    rating.set(next);
    open.set(on);
    if (!on) picked.set([]);
    props.onRatingChange?.(next);
  };
  const send = () => {
    if (!shouldSend() || sending()) return;
    const feedback: FeedbackSubmission = { rating: rating(), reasons: picked(), note: note().trim() };
    sending.set(true);
    setTimeout(() => {
      sending.set(false);
      open.set(false);
      sent.set(true);
      props.onSubmit?.(feedback);
    }, 750);
  };
  const again = () => {
    rating.set(null);
    open.set(false);
    picked.set([]);
    note.set("");
    sent.set(false);
    props.onRatingChange?.(null);
  };

  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430, alignSelf: "center" }}>
      <TT size={14} style={{ lineHeight: 22 }}>
        {props.answer ?? "I tightened the hero spacing to 24px and swapped the CTA to the accent blue. The card grid now wraps at 720px."}
      </TT>

      <Row gap={2} align="center" style={{ marginLeft: -8 }}>
        <View
          style={{
            transform: [{ rotate: rating() === "up" ? "-8deg" : "0deg" }],
            transitionProperty: "transform",
            transitionDuration: ui().motion.base,
            transitionTimingFunction: ui().motion.easePop,
          }}
        >
          <ActionIcon icon="up-thumb" label="Good answer" active={rating() === "up"} activeBg={ui().c.okBg} activeFg={ui().c.ok} onPress={up} />
        </View>
        <View
          style={{
            transform: [{ rotate: rating() === "down" ? "-8deg" : "0deg" }],
            transitionProperty: "transform",
            transitionDuration: ui().motion.base,
            transitionTimingFunction: ui().motion.easePop,
          }}
        >
          <ActionIcon icon="down-thumb" label="Bad answer" active={rating() === "down"} activeBg={ui().c.badBg} activeFg={ui().c.bad} onPress={down} />
        </View>
        <If when={rating() === "up"}>
          <TT size={12.5} tone="muted" style={{ marginLeft: 6 }}>Thanks, noted</TT>
        </If>
      </Row>

      <Fold open={open()}>
          <Panel pad={16} elevation="card">
            <Col gap={10}>
              <TT size={13.5} weight={500}>What went wrong?</TT>

              <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                <Each of={reasons} key="index">
                  {(reason) => {
                    const on = () => picked().includes(reason());
                    return (
                      <Row
                        role="checkbox"
                        accessibilityLabel={reason()}
                        accessibilityState={{ checked: on() }}
                        focusable
                        onPress={() => toggle(reason())}
                        gap={8}
                        style={{
                          width: "48%",
                          minWidth: 160,
                          minHeight: 28,
                          cursor: "pointer",
                          paddingVertical: 2,
                        }}
                        hoverStyle={{ opacity: 0.82 }}
                      >
                        <CheckBoxMark on={on()} />
                        <TT size={13} tone={on() ? "fg" : "fg2"}>{reason()}</TT>
                      </Row>
                    );
                  }}
                </Each>
              </View>

              <Input
                value={note()}
                onChange={(e) => note.set(e.value)}
                placeholder="Anything else the agent should know"
                accessibilityLabel="Anything else the agent should know"
                multiline
                style={{
                  width: "100%",
                  minHeight: 58,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  fontFamily: ui().sans,
                  fontSize: 13.5,
                  lineHeight: 20,
                  color: ui().c.fg,
                  backgroundColor: ui().c.surface,
                  borderRadius: ui().r.field,
                  boxShadow: `inset 0 0 0 1px ${ui().c.fieldLine}`,
                  placeholderColor: ui().c.muted,
                  caretColor: ui().c.accent,
                }}
              />

              <View style={{ borderTopWidth: 1, borderColor: ui().c.line, paddingTop: 12, marginTop: 2 }}>
                <Row gap={6}>
                  <TT size={12} tone="muted" numberOfLines={1} style={{ flex: 1 }}>
                    Shared with the agent for this project
                  </TT>
                  <Btn
                    size="sm"
                    variant="ghost"
                    onPress={() => {
                      open.set(false);
                      rating.set(null);
                      picked.set([]);
                      props.onRatingChange?.(null);
                    }}
                  >
                    Cancel
                  </Btn>
                  <Btn size="sm" variant="primary" disabled={!shouldSend() || sending()} onPress={send}>
                    {sending() ? "Sending…" : "Send"}
                  </Btn>
                </Row>
              </View>
            </Col>
          </Panel>
      </Fold>

      <If when={sent()}>
        <Reveal>
          <Row gap={8} style={{ paddingVertical: 2 }}>
            <Icon name="ok" size={13} color={ui().c.okMark} />
            <TT size={13} tone="fg2" style={{ flex: 1 }}>
              Thanks. The agent will {picked().length > 0 ? "avoid this" : "use this"} next time in this project.
            </TT>
            <TT size={12} tone="accentFg" onPress={again} style={{ cursor: "pointer" }}>Rate again</TT>
          </Row>
        </Reveal>
      </If>
    </Col>
  );
}

export function FeedbackSheetDemo() {
  return <FeedbackSheet />;
}
