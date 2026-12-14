import { View, effect, signal, reduceMotion, type JSX } from "nsh";
import {
  Avatar,
  Chip,
  Col,
  Divider,
  Fold,
  Icon,
  IconButton,
  Panel,
  Pill,
  ProgressBar,
  Reveal,
  Row,
  Segmented,
  Shimmer,
  Spinner,
  Switch,
  T,
  Tag,
  staggerDelay,
} from "../primitives";
import { ui } from "../theme";

/* ------------------------------------------------------------------ helpers */

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
const money = (n: number) => `$${n.toFixed(2)}`;

/** Timers started by a press are cleared when the component goes away, so a
 * late callback can never move a signal on a stage that has been unmounted. */
function schedule() {
  let ids: number[] = [];
  effect(() => () => {
    for (const id of ids) clearTimeout(id);
    ids = [];
  });
  return (ms: number, fn: () => void) => {
    const id = setTimeout(() => {
      ids = ids.filter((n) => n !== id);
      fn();
    }, ms);
    ids.push(id);
  };
}

/** Four dots on a slow orbit, each pulsing a fifth of a cycle after the last. */
function ThinkingDots(props: { color?: string; size?: number }) {
  const unit = props.size ?? 14;
  const dot = unit * 0.24;
  const ring = unit * 0.34;
  return (
    <View
      style={{
        width: unit, height: unit, alignItems: "center", justifyContent: "center",
        animationName: "spin", animationDuration: 1600, animationIterationCount: "infinite",
      }}
    >
      {[0, 1, 2, 3].map((i) => (
        <View
          style={{
            position: "absolute", width: dot, height: dot, borderRadius: 999,
            backgroundColor: props.color ?? ui().c.fg,
            translate: [i === 0 ? 0 : i === 2 ? 0 : i === 1 ? ring : -ring, i === 0 ? -ring : i === 2 ? ring : 0],
            animationName: "pulse", animationDuration: 800,
            animationDelay: i * 200, animationIterationCount: "infinite",
          }}
        />
      ))}
    </View>
  );
}

/** A circular sweep: reading or waiting, without the dot orbit. */
function Radar(props: { size?: number; color?: string }) {
  const size = props.size ?? 13;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <View style={{ position: "absolute", width: size, height: size, borderRadius: 999, borderWidth: 1.3, borderColor: props.color ?? ui().c.fg, borderRightColor: "transparent", animationName: "spin", animationDuration: 900, animationIterationCount: "infinite" }} />
      <View style={{ width: size * 0.36, height: size * 0.36, borderRadius: 999, backgroundColor: props.color ?? ui().c.fg }} />
    </View>
  );
}

/* ================================================================ Status pill */

export type StatusPillState = "idle" | "thinking" | "reading" | "working" | "waiting" | "done";

export interface StatusPillProps {
  state?: StatusPillState;
  label: string;
  meta?: string;
  file?: { name: string; type?: string };
  action?: { label: string; onClick: () => void };
  progress?: number;
  variant?: "pill" | "bar";
}

const LIVE_STATES: StatusPillState[] = ["thinking", "reading", "working"];
const FILE_TONE: Record<string, "ts" | "b" | "m" | "r"> = { tsx: "ts", jsx: "ts", csv: "m", pdf: "r", fig: "b" };
const pillKey = (p: StatusPillProps) => [p.state ?? "idle", p.label, p.file?.name ?? "", p.action?.label ?? ""].join("\u0000");

function StateGlyph(props: { state: StatusPillState }) {
  if (props.state === "thinking") return <ThinkingDots size={13} />;
  if (props.state === "reading") return <Radar size={13} />;
  if (props.state === "working") return <Spinner size={12} />;
  if (props.state === "waiting") return <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.warnMark }} />;
  if (props.state === "done") return <Icon name="check" size={13} color={ui().c.okMark} />;
  return <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.faint }} />;
}

/** One live line. A changed state, label, file or action fades the old line out
 * before the new one comes in; meta and progress updates show straight away. */
export function StatusPill(props: StatusPillProps) {
  const shown = signal<StatusPillProps>(props);
  const out = signal(false);
  effect(() => {
    const key = pillKey(props);
    if (key === pillKey(shown())) return;
    const next = { ...props };
    out.set(true);
    const id = setTimeout(() => { shown.set(next); out.set(false); }, reduceMotion() ? 0 : 160);
    return () => clearTimeout(id);
  });
  const view = shown();
  const state = view.state ?? "idle";
  const live = LIVE_STATES.includes(state);
  const bar = (view.variant ?? "pill") === "bar";
  const progress = clamp(view.progress ?? 0, 0, 100);
  return (
    <Panel
      pad={0}
      elevation="card"
      radius={bar ? ui().r.card : ui().r.pill}
      style={{ minWidth: bar ? 300 : undefined, alignSelf: "flex-start", overflow: "hidden", transitionProperty: "all", transitionDuration: ui().motion.slow, transitionTimingFunction: ui().motion.easeSpring }}
      accessibilityLiveRegion="polite"
    >
      <Row
        gap={9}
        style={{
          paddingLeft: bar ? 16 : 14, paddingRight: bar ? 16 : 6,
          paddingVertical: bar ? 12 : 0, height: bar ? undefined : 40, minHeight: bar ? 40 : undefined,
          opacity: out() ? 0 : 1, filter: out() ? `blur(${ui().motion.blurIn}px)` : "none",
          transitionProperty: "opacity, filter", transitionDuration: out() ? ui().motion.fast : ui().motion.base,
        }}
      >
        <StateGlyph state={state} />
        {live ? <Shimmer style={{ lineHeight: 18 }}>{view.label}</Shimmer> : <T size={13.5} tone={state === "idle" ? "fg2" : "fg"} style={{ lineHeight: 18 }}>{view.label}</T>}
        {view.file ? (
          <Row gap={5} style={{ height: 24, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: `inset 0 0 0 1px ${ui().c.line}`, flexShrink: 0 }}>
            {view.file.type ? <T size={9.5} weight={500} color={ui().c.ts} caps>{view.file.type.toUpperCase()}</T> : null}
            <T size={12.5}>{view.file.name}</T>
          </Row>
        ) : null}
        {view.meta ? <T size={12.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{view.meta}</T> : null}
        <View style={{ flex: 1 }} />
        {view.action ? <Pill size="sm" variant="primary" onPress={view.action.onClick}>{view.action.label}</Pill> : null}
      </Row>
      {bar ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
          <ProgressBar value={progress} height={3} />
        </View>
      ) : null}
    </Panel>
  );
}

export function StatusPillDemo() {
  type Frame = { state: StatusPillState; label: string; meta?: string; file?: { name: string; type?: string }; action?: { label: string; onClick: () => void }; progress?: number };
  const frames: Frame[] = [
    { state: "idle", label: "Ready for a task", progress: 0 },
    { state: "thinking", label: "Thinking", meta: "2 of 4", progress: 8 },
    { state: "reading", label: "Reading Figma frames", file: { name: "PricingCard.tsx", type: "tsx" }, progress: 28 },
    { state: "working", label: "Editing", file: { name: "PricingCard.tsx", type: "tsx" }, meta: "3 of 4", progress: 64 },
    { state: "waiting", label: "Waiting for your approval", action: { label: "Review", onClick: () => {} }, progress: 72 },
    { state: "working", label: "Applying 4 changes", meta: "88%", progress: 88 },
    { state: "done", label: "Done", meta: "4 files changed", progress: 100 },
  ];
  const step = signal(1);
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => step.update((n) => (n + 1) % frames.length), 2400);
    return () => clearInterval(id);
  });
  return (
    <Col gap={14} align="center">
      <StatusPill {...frames[clamp(step(), 0, frames.length - 1)]} />
      <StatusPill variant="bar" state="working" label="Applying the discount to every plan" meta="3 of 4" progress={60} />
    </Col>
  );
}

export function StatusPillBarDemo() {
  return (
    <StatusPill
      variant="bar"
      state="waiting"
      label="Ready for review"
      meta="4 files"
      action={{ label: "Review", onClick: () => {} }}
      progress={100}
    />
  );
}

/* ================================================================ Thinking */

type ThinkState = "running" | "retry" | "done" | "next";
const THINK_STEPS = [
  { label: "Open Pricing v4 in Figma", result: "6 frames", time: "1.3s" },
  { label: "Read the spacing tokens", result: "tokens.css, 9 spacing values", time: "1.2s" },
  { label: "Measure the plan cards", result: "Off the 8px grid", time: "2.6s" },
  { label: "Write the fix", result: "3 cards aligned", time: "0.9s" },
  { label: "Check the contrast", result: "Contrast passes", time: "1.1s" },
];

/** The live trace: each step turns green as it lands, a retry waits in amber,
 * and the header settles into a summary before the trace folds itself away. */
export function Thinking(props: { open?: boolean }) {
  const open = signal(props.open ?? true);
  const phase = signal(0);
  const later = schedule();
  const done = () => phase() >= THINK_STEPS.length;
  const stateOf = (i: number): ThinkState => {
    if (done()) return "done";
    if (i < phase()) return "done";
    if (i > phase()) return "next";
    return phase() === 2 ? "retry" : "running";
  };
  effect(() => {
    if (reduceMotion()) return;
    const p = phase();
    if (p < THINK_STEPS.length) {
      const id = setTimeout(() => phase.set(p + 1), 1400);
      return () => clearTimeout(id);
    }
    later(2500, () => open.set(false));
    later(4400, () => { phase.set(0); open.set(true); });
  });
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        accessibilityLabel={open() ? "Hide the thought trace" : "Show the thought trace"}
        onPress={() => open.set(!open())}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{ cursor: "pointer", borderRadius: ui().r.inner, paddingHorizontal: 4, paddingVertical: 2 }}
      >
        <Icon name={open() ? "chevron-down" : "chevron-right"} size={13} tone="muted" />
        {done() ? <T size={13} tone="fg2">5 steps · thought for 7.1s</T> : <Shimmer style={{ lineHeight: 18 }}>Checking the pricing page</Shimmer>}
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">{open() ? "Hide" : "Show"}</T>
      </Row>
      <Fold open={open()}>
        <Col gap={0} style={{ paddingLeft: 3 }} accessibilityLiveRegion="polite">
          <Each of={THINK_STEPS}>
            {(step, i) => {
              const state = stateOf(i());
              return (
                <Reveal delay={staggerDelay(i())} ><Row gap={9} style={{ minHeight: 34 }}>
                  <View style={{ width: 14, alignItems: "center", paddingTop: 4 }}>
                    {state === "done" ? <Icon name="check" size={11} color={ui().c.okMark} />
                      : state === "retry" ? <Icon name="clock" size={12} color={ui().c.warnMark} />
                      : state === "running" ? <ThinkingDots size={12} />
                      : <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />}
                  </View>
                  <Col gap={1} style={{ flex: 1 }}>
                    <Row gap={8}>
                      <T size={12.5} tone={state === "next" ? "muted" : "fg2"} style={{ flex: 1 }}>{step().label}</T>
                      {state === "done" ? <T size={10.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{step().time}</T> : null}
                    </Row>
                    {state === "done" || state === "retry" ? (
                      <T size={11.5} tone={state === "retry" ? "warn" : "muted"}>{step().result}</T>
                    ) : null}
                  </Col>
                </Row></Reveal>
              );
            }}
          </Each>
        </Col>
      </Fold>
    </Col>
  );
}

/* ================================================================ Reasoning trail */

const TRAIL_VIEWS = ["Plan", "Notes", "Sources", "Edits"];
const PLAN_ROWS = [
  ["Read the pricing table", "4 frames"],
  ["Check the discount rules", "10% annual"],
  ["Update the total in checkout", "1 file"],
  ["Run the tests", "12 passed"],
];
const NOTES = ["Tax is applied before the discount.", "The 10% code only covers annual plans.", "Refunds keep the original tax."];
const SOURCES = [
  { title: "pricing.md", where: "internal", cite: 1 },
  { title: "discounts.spec.ts", where: "repo", cite: 2 },
  { title: "checkout.tsx", where: "repo", cite: 3 },
];
const EDITS = [
  { file: "checkout.tsx", detail: "+18 −6", before: "const total = subtotal + tax;", after: "const total = subtotal - discount + tax;" },
  { file: "PricingCard.tsx", detail: "+4 −2", before: "{format(price)}", after: "{format(price - discount)}" },
];

/** The plan, notes, sources and edits behind an answer, under a folding header. */
export function ReasoningTrail() {
  const view = signal(0);
  const open = signal(true);
  const phase = signal(5);
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => phase.update((n) => (n + 1) % 8), 1800);
    return () => clearInterval(id);
  });
  const filled = () => clamp(phase(), 0, 4);
  const done = () => phase() >= 5;
  const toggle = () => open.update((v) => !v);
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        onPress={toggle}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{ borderRadius: ui().r.inner, paddingHorizontal: 6, paddingVertical: 6, cursor: "pointer" }}
      >
        {done() ? <Icon name="check" size={13} color={ui().c.okMark} /> : <ThinkingDots size={13} />}
        {done() ? <T size={13} weight={500}>Reasoned for 6s</T> : <Shimmer style={{ lineHeight: 18 }}>Reasoning</Shimmer>}
        <View style={{ flex: 1 }} />
        <Icon name={open() ? "chevron-down" : "chevron-right"} size={12} tone="muted" />
      </Row>
      <Fold open={open()}>
        <Col gap={10}>
          <Segmented options={TRAIL_VIEWS} value={clamp(view(), 0, 3)} onChange={(i) => view.set(clamp(i, 0, 3))} />
          <Panel pad={12} elevation="card">
            <Col gap={7}>
              {view() === 0 ? (
                <Each of={PLAN_ROWS}>
                  {(row, i) => {
                    const state = i() < filled() ? "done" : i() === filled() && !done() ? "now" : "next";
                    return (
                      <Row gap={8} ><View style={{ width: 14, alignItems: "center" }}>
                        {state === "done" ? <Icon name="check" size={12} color={ui().c.okMark} />
                          : state === "now" ? <Spinner size={11} /> : <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />}
                      </View>
                      <T size={12.5} tone={state === "next" ? "muted" : "fg2"} style={{ flex: 1 }}>{row()[0]}</T>
                      {state === "done" ? <T size={11.5} tone="muted">{row()[1]}</T> : null}
                      {state === "now" ? <T size={11.5} tone="muted">Working</T> : null}</Row>
                    );
                  }}
                </Each>
              ) : null}
              {view() === 1 ? (
                filled() < 2 && !done() ? <T size={12.5} tone="muted">No notes yet</T>
                  : <Each of={NOTES.slice(0, Math.max(1, filled() - 1))}>
                    {(note, i) => <Row gap={8} ><View style={{ width: 14, alignItems: "center" }}><View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.faint }} /></View><T size={12.5} tone="fg2" style={{ flex: 1 }}>{note()}</T></Row>}
                  </Each>
              ) : null}
              {view() === 2 ? (
                filled() < 3 && !done() ? <T size={12.5} tone="muted">No sources yet</T>
                  : <Row gap={6} wrap>
                    <Each of={SOURCES}>
                      {(source) => (
                        <Row gap={5} style={{ height: 26, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: `inset 0 0 0 1px ${ui().c.line}` }} ><T size={11.5} tone="accentFg">{source().title}</T>
                        <T size={10} tone="muted">{source().where}</T>
                        <Tag tone="b">[{source().cite}]</Tag></Row>
                      )}
                    </Each>
                  </Row>
              ) : null}
              {view() === 3 ? (
                filled() < 4 && !done() ? <T size={12.5} tone="muted">No edits yet</T>
                  : <Each of={EDITS}>
                    {(edit, i) => (
                      <Col gap={3} ><Row gap={6}><Icon name="code" size={12} tone="fg2" /><T size={12.5} weight={500}>{edit().file}</T><T size={11} tone="muted">{edit().detail}</T></Row>
                      <T size={11.5} color={ui().c.bad}>{edit().before}</T>
                      <T size={11.5} color={ui().c.ok}>{edit().after}</T></Col>
                    )}
                  </Each>
              ) : null}
            </Col>
          </Panel>
          <Fold open={done()}>
            <Row gap={8}><T size={11.5} tone="muted">All 4 steps done</T><View style={{ flex: 1 }} /><T size={11.5} tone="muted">3 sources · 2 edits</T></Row>
          </Fold>
        </Col>
      </Fold>
    </Col>
  );
}

/* ================================================================ Step loader */

type LoaderKind = "radar" | "dots" | "ring" | "bars";
const LOADER_STEPS = [
  { label: "Reading Figma frames", done: "Read 4 frames" },
  { label: "Matching tokens", done: "Matched 18 tokens" },
  { label: "Writing components", done: "Wrote 3 components" },
  { label: "Checking contrast", done: "Contrast passes" },
];
const LOADERS: LoaderKind[] = ["radar", "dots", "ring", "bars"];

function StepGlyph(props: { kind: LoaderKind; state: "done" | "running" | "next"; size?: number }) {
  if (props.state === "done") return <Icon name="check" size={12} color={ui().c.okMark} />;
  if (props.state === "next") return <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />;
  if (props.kind === "dots") return <Row gap={3}>{[0, 1, 2].map((d) => <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.accentMark, animationName: "pulse", animationDuration: 900, animationDelay: d * 150, animationIterationCount: "infinite" }} />)}</Row>;
  if (props.kind === "ring") return <Spinner size={12} color={ui().c.accentMark} />;
  if (props.kind === "bars") return <Row gap={2} align="flex-end">{[5, 10, 7].map((h, d) => <View style={{ width: 3, height: h, borderRadius: 1, backgroundColor: ui().c.accentMark, animationName: "pulse", animationDuration: 800, animationDelay: d * 120, animationIterationCount: "infinite" }} />)}</Row>;
  return <Radar size={13} color={ui().c.accentMark} />;
}

/** Named steps with a pill, a segmented track and a fold listing every step. */
export function StepLoader() {
  const current = signal(0);
  const kind = signal(0);
  const open = signal(false);
  const later = schedule();
  const done = () => current() >= LOADER_STEPS.length;
  const at = () => clamp(current(), 0, LOADER_STEPS.length - 1);
  effect(() => {
    if (reduceMotion()) return;
    const c = current();
    if (c <= LOADER_STEPS.length) {
      const id = setTimeout(() => current.set(c + 1), c === LOADER_STEPS.length ? 3200 : 1900);
      return () => clearTimeout(id);
    }
    later(700, () => current.set(0));
  });
  return (
    <Col gap={12} align="center" style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={6} wrap style={{ justifyContent: "center" }}>
        <Each of={LOADERS}>
          {(label, i) => <Chip size="sm" active={kind() === i()} onPress={() => kind.set(i())} >{label()}</Chip>}
        </Each>
      </Row>
      <Row
        gap={10}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        onPress={() => open.update((v) => !v)}
        hoverStyle={{ backgroundColor: ui().c.surface }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{ height: 40, minWidth: 250, paddingHorizontal: 14, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: ui().shadow.card, cursor: "pointer" }}
      >
        <StepGlyph kind={LOADERS[clamp(kind(), 0, 3)]} state={done() ? "done" : "running"} />
        {done() ? <T size={13.5}>Ready for review</T> : <Shimmer style={{ lineHeight: 18 }}>{LOADER_STEPS[at()].label}</Shimmer>}
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{done() ? "4/4" : `${at() + 1}/4`}</T>
        <View style={{ flex: 1 }} />
        <Icon name={open() ? "chevron-down" : "chevron-right"} size={12} tone="muted" />
      </Row>
      <Row gap={3} style={{ width: "100%", maxWidth: 250 }} role="progressbar" accessibilityState={{ checked: false }}>
        <Each of={LOADER_STEPS}>
          {(_, i) => (
            <View style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: i() < current() || done() ? ui().c.accentMark : ui().c.rail }} />
          )}
        </Each>
      </Row>
      <Fold open={open()}>
        <Col gap={8} style={{ paddingLeft: 4, width: "100%", maxWidth: 300 }}>
          <Each of={LOADER_STEPS}>
            {(step, i) => {
              const state = done() || i() < current() ? "done" : i() === current() ? "running" : "next";
              return (
                <Row gap={10} ><View style={{ width: 16, alignItems: "center" }}><StepGlyph kind={LOADERS[clamp(kind(), 0, 3)]} state={state} /></View>
                <T size={12.5} tone={state === "next" ? "muted" : "fg2"} style={{ flex: 1 }}>{state === "done" ? step().done : step().label}</T>
                {state === "running" ? <T size={11.5} tone="muted">now</T> : null}</Row>
              );
            }}
          </Each>
        </Col>
      </Fold>
    </Col>
  );
}

/* ================================================================ Thinking states */

type ThinkVariant = "orbit" | "morph" | "scan" | "stream" | "matrix" | "stack";
const VARIANTS: ThinkVariant[] = ["orbit", "morph", "scan", "stream", "matrix", "stack"];
const THINK_LINES = ["Thinking", "Reading 3 files", "Searching the docs", "Comparing 2 options", "Drafting the answer"];

function ThinkMark(props: { variant: ThinkVariant; reduced: boolean }) {
  const v = props.variant;
  if (v === "orbit") return <ThinkingDots size={18} color={ui().c.accentMark} />;
  if (v === "morph") return (
    <View style={{ width: 18, height: 18, backgroundColor: ui().c.accentMark, borderRadius: props.reduced ? 4 : 999, animationName: props.reduced ? undefined : "pulse", animationDuration: 1400, animationIterationCount: "infinite" }} />
  );
  if (v === "scan") return (
    <Col gap={3} style={{ width: 20 }}>
      {[12, 8, 14].map((w, i) => <View style={{ height: 3, width: w, borderRadius: 999, backgroundColor: i === 1 ? ui().c.accentMark : ui().c.rail, animationName: props.reduced ? undefined : "pulse", animationDuration: 1200, animationDelay: i * 150, animationIterationCount: "infinite" }} />)}
    </Col>
  );
  if (v === "stream") return (
    <Col gap={2} style={{ width: 20 }}>
      {[0, 1, 2].map((i) => <Row gap={2} >{[0, 1, 2, 3].map((d) => <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: d < 4 - i ? ui().c.accentMark : ui().c.rail }} />)}</Row>)}
    </Col>
  );
  if (v === "matrix") return (
    <View style={{ width: 20, flexDirection: "row", flexWrap: "wrap", gap: 2 }}>
      {Array.from({ length: 16 }, (_, i) => <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: i % 3 === 0 ? ui().c.accentMark : ui().c.rail, animationName: props.reduced ? undefined : "pulse", animationDuration: 1600, animationDelay: i * 90, animationIterationCount: "infinite" }} />)}
    </View>
  );
  return (
    <View style={{ width: 20, height: 18 }}>
      {[0, 1, 2].map((i) => <View style={{ position: "absolute", top: i * 2, left: i * 2, width: 14, height: 12, borderRadius: ui().r.xs, backgroundColor: ui().c.surface, boxShadow: ui().shadow.card, borderWidth: 1, borderColor: ui().c.line }} />)}
    </View>
  );
}

/** One indicator at a time, with a status line that takes its turns and a
 * seconds counter, as in a chat composer. */
export function ThinkingStates() {
  const variant = signal(0);
  const line = signal(0);
  const seconds = signal(0);
  const typed = signal(0);
  const v = () => VARIANTS[clamp(variant(), 0, VARIANTS.length - 1)];
  const text = () => THINK_LINES[clamp(line(), 0, THINK_LINES.length - 1)];
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => line.update((n) => (n + 1) % THINK_LINES.length), 2600);
    return () => clearInterval(id);
  });
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => seconds.update((n) => n + 1), 1000);
    return () => clearInterval(id);
  });
  effect(() => {
    const value = text();
    typed.set(value.length);
    if (reduceMotion() || v() !== "stream") return;
    let n = 0;
    typed.set(0);
    const id = setInterval(() => {
      n += 1;
      typed.set(n);
      if (n >= value.length) clearInterval(id);
    }, 32);
    return () => clearInterval(id);
  });
  return (
    <Col gap={12} style={{ width: "100%", maxWidth: 430 }}>
      <Segmented options={["Orbit", "Morph", "Scan", "Stream", "Matrix", "Stack"]} value={clamp(variant(), 0, 5)} onChange={(i) => variant.set(clamp(i, 0, 5))} />
      <Panel pad={12} elevation="card">
        <Row gap={10}>
          <View style={{ width: 22, alignItems: "center" }}><ThinkMark variant={v()} reduced={reduceMotion()} /></View>
          <Col gap={1} style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Shimmer style={{ lineHeight: 18 }}>{v() === "stream" ? text().slice(0, clamp(typed(), 0, text().length)) : text()}</Shimmer>
          </Col>
          <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{seconds() % 30}s</T>
        </Row>
      </Panel>
      <T size={11.5} tone="muted">Six indicators, one status line. The clock restarts with each question.</T>
    </Col>
  );
}

/* ================================================================ Context meter */

const CONTEXT_PARTS = [
  { key: "system", name: "System", value: 12, color: ui().c.c2, items: "System prompt · 12k" },
  { key: "tools", name: "Tools", value: 8, color: ui().c.c3, items: "Tool output · 8k" },
  { key: "files", name: "Files", value: 24, color: ui().c.c1, items: "PricingCard.tsx 8.1k · tokens.css 4.1k" },
  { key: "chat", name: "Chat", value: 18, color: ui().c.c4, items: "Last 12 turns · 18k" },
];
const CONTEXT_LIMIT = 64;

/** A pill with a ring opens the breakdown above it; Compact frees room and
 * turns into Undo. The popover is absolutely placed inside the pill's anchor. */
export function ContextMeter() {
  const open = signal(false);
  const busy = signal(false);
  const compacted = signal(false);
  const hover = signal<string | null>(null);
  const later = schedule();
  const freed = () => (compacted() ? 12 : 0);
  const used = () => CONTEXT_PARTS.reduce((n, p) => n + (p.key === "files" && compacted() ? p.value - 12 : p.value), 0);
  const share = () => used() / CONTEXT_LIMIT;
  const warn = () => share() >= 0.85;
  const compact = () => {
    if (busy() || compacted()) return;
    busy.set(true);
    later(900, () => { busy.set(false); compacted.set(true); });
  };
  const undo = () => {
    if (busy() || !compacted()) return;
    compacted.set(false);
  };
  const toggle = () => open.update((v) => !v);
  const escape = (e: { key: string; repeat: boolean }) => {
    if (e.key === "Escape" && !e.repeat && open()) open.set(false);
  };
  return (
    <View style={{ position: "relative", alignSelf: "flex-start", width: 380, maxWidth: "100%" }} onKeyDown={escape} focusable>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        accessibilityLabel={`Context, ${Math.round(share() * 100)} percent used`}
        onPress={toggle}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{ height: 40, paddingHorizontal: 12, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: ui().shadow.card, cursor: "pointer" }}
      >
        <View style={{ width: 20, height: 20, borderRadius: 999, borderWidth: 3, borderColor: warn() ? ui().c.warnMark : ui().c.accentMark, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: warn() ? ui().c.warnMark : ui().c.accentMark }} />
        </View>
        <T size={13} weight={500}>{Math.round(share() * 100)}% of context used</T>
        <View style={{ flex: 1 }} />
        <Icon name={open() ? "chevron-up" : "chevron-down"} size={12} tone="muted" />
      </Row>
      <If when={open()}>
        <View style={{ position: "absolute", bottom: 48, left: 0, width: 380, maxWidth: "100%", zIndex: 40, padding: 14, borderRadius: ui().r.card, backgroundColor: ui().c.raised, boxShadow: ui().shadow.pop, transform: [{ translateY: 0 }], transitionProperty: "opacity, transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.easeSpring }}>
          <Row>
            <T size={12} tone="muted" caps>In context</T>
            <View style={{ flex: 1 }} />
            <T size={12} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{used()}k of 64k tokens</T>
          </Row>
          <Row gap={1} style={{ height: 10, marginTop: 10, borderRadius: 999, overflow: "hidden" }}>
            <Each of={CONTEXT_PARTS}>
              {(part) => (
                <View onMouseEnter={() => hover.set(part().key)}
                onMouseLeave={() => hover.set(null)}
                style={{ width: `${((compacted() && part().key === "files" ? part().value - 12 : part().value) / CONTEXT_LIMIT) * 100}%`, height: 10, backgroundColor: part().color }} />
              )}
            </Each>
            <View style={{ flex: 1, height: 10, backgroundColor: ui().c.rail }} />
          </Row>
          <Col gap={2} style={{ marginTop: 10 }}>
            <Each of={CONTEXT_PARTS}>
              {(part) => (
                <Row gap={6} tooltip={part().items} onMouseEnter={() => hover.set(part().key)} onMouseLeave={() => hover.set(null)} style={{ paddingVertical: 3 }} ><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: part().color }} />
                <T size={11.5} tone={hover() === part().key ? "fg" : "muted"} style={{ flex: 1 }}>{part().name}</T>
                <T size={11.5} tone={hover() === part().key ? "fg" : "muted"} style={{ fontVariant: ["tabular-nums"] }}>{part().key === "files" && compacted() ? part().value - 12 : part().value}k</T></Row>
              )}
            </Each>
          </Col>
          <Divider style={{ marginVertical: 10 }} />
          <Row gap={8} align="center">
            {busy() ? <Shimmer style={{ lineHeight: 18 }}>Summarising older turns</Shimmer> : <T size={11.5} tone={compacted() ? "ok" : "muted"}>{compacted() ? "Freed 12k tokens · 9 decisions kept" : `${CONTEXT_LIMIT - used()}k free`}</T>}
            <View style={{ flex: 1 }} />
            {busy() ? <Row gap={6}><Spinner size={12} /><T size={11.5} tone="muted">Compacting…</T></Row>
              : <Pill size="sm" variant={warn() && !compacted() ? "warn" : "line"} icon="layers" onPress={compact} disabled={compacted()}>{compacted() ? "Undo" : "Compact"}</Pill>}
          </Row>
        </View>
      </If>
    </View>
  );
}

/* ================================================================ Run cost */

type CostStatus = "idle" | "running" | "stopped" | "paused" | "spent";
const COST_BUDGET = 2000;
const COST_CAP = 90;

/** Credits used against a budget, with a cap the agent pauses at and a
 * breakdown of what the spend bought. */
export function RunCost() {
  const status = signal<CostStatus>("idle");
  const capOn = signal(true);
  const used = signal(42);
  const input = signal(5180);
  const output = signal(1240);
  const tools = signal(7);
  const touched = signal(false);
  const limit = () => (capOn() ? COST_BUDGET * (COST_CAP / 100) : COST_BUDGET);
  const paused = () => status() === "paused" || status() === "spent";
  const label = () => ({ idle: "Idle", running: "Running", stopped: "Stopped", paused: `Paused at ${COST_CAP}%`, spent: "Budget used" })[status()];
  effect(() => {
    if (status() !== "idle" || touched()) return;
    const id = setTimeout(() => { if (!touched()) status.set("running"); }, 1500);
    return () => clearTimeout(id);
  });
  effect(() => {
    if (status() !== "running" || reduceMotion()) return;
    const id = setInterval(() => {
      const next = Math.min(COST_BUDGET, used() + 16);
      used.set(next);
      input.set(input() + 180);
      output.set(output() + 60);
      if (tools() < 12 && next % 5 === 0) tools.update((n) => n + 1);
      if (next >= limit()) status.set(capOn() ? "paused" : "spent");
    }, 90);
    return () => clearInterval(id);
  });
  const act = () => {
    touched.set(true);
    if (status() === "running") status.set("stopped");
    else if (status() === "paused") { capOn.set(false); status.set("running"); }
    else if (status() === "spent") { used.set(0); input.set(0); output.set(0); tools.set(0); status.set("running"); }
    else status.set("running");
  };
  const actionLabel = () => ({ idle: "Start run", running: "Stop", stopped: "Resume", paused: "Raise cap", spent: "Start over" })[status()];
  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 430 }}>
      <Col gap={12}>
        <Row>
          <Col gap={2}>
            <T size={11} weight={500} tone="muted" caps>Credits used</T>
            <Row gap={6} align="baseline">
              <T size={22} weight={500} style={{ letterSpacing: -0.4, fontVariant: ["tabular-nums"] }}>{Math.round(used()).toLocaleString("en-US")}</T>
              <T size={12} tone="muted">of {COST_BUDGET.toLocaleString("en-US")}</T>
            </Row>
          </Col>
          <View style={{ flex: 1 }} />
          <Tag tone={status() === "paused" || status() === "spent" ? "warn" : status() === "running" ? "b" : "neutral"}>{label()}</Tag>
        </Row>
        <View style={{ height: 8, borderRadius: 999, backgroundColor: ui().c.rail, overflow: "hidden" }} role="progressbar" accessibilityState={{ checked: false }} tooltip="The agent pauses here">
          <View style={{ height: 8, borderRadius: 999, width: `${clamp((used() / COST_BUDGET) * 100, 0, 100)}%`, backgroundColor: paused() ? ui().c.warnMark : ui().c.accentMark }} />
        </View>
        <View style={{ position: "relative", height: 10 }}>
          <View style={{ position: "absolute", left: `${COST_CAP}%`, top: 0, width: 1, height: 10, backgroundColor: capOn() ? ui().c.warnMark : ui().c.rail }} />
        </View>
        <Row gap={16} wrap>
          <Col gap={1}><T size={11.5} tone="muted">Input tokens</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{input().toLocaleString("en-US")}</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Output tokens</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{output().toLocaleString("en-US")}</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Tool calls</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{tools()}</T></Col>
        </Row>
        <Divider />
        <Row gap={10}>
          <Switch checked={capOn()} onChange={(v) => capOn.set(v)} label="Pause at 90 percent" />
          <T size={11.5} tone="muted">Pause at {COST_CAP}%</T>
          <View style={{ flex: 1 }} />
          <Pill size="sm" variant={status() === "running" || status() === "stopped" ? "line" : "primary"} icon={status() === "running" ? "pause" : "play"} onPress={act}>{actionLabel()}</Pill>
        </Row>
        <T size={11.5} tone="muted">{paused() ? "The cap pauses the run. Raise it to finish." : "Live spend, updated as the run goes."}</T>
      </Col>
    </Panel>
  );
}

/* ================================================================ Toast */

const TOAST_LINES = ["Queued", "Reading the brief", "Writing 6 slides", "Adding charts", "Adding charts"];

/** One background job in one toast, from work to done. Close ends it; the
 * steps open inside and the job can be stopped while it runs. */
export function Toast() {
  const step = signal(1);
  const dead = signal(false);
  const stepsOpen = signal(false);
  const working = () => step() < 4;
  effect(() => {
    if (dead()) return;
    if (reduceMotion()) { step.set(4); return; }
    const id = setInterval(() => step.update((n) => (n >= 4 ? 0 : n + 1)), 1700);
    return () => clearInterval(id);
  });
  if (dead()) return (
    <Pill variant="line" size="sm" icon="bell" onPress={() => { dead.set(false); step.set(0); }}>Show toast</Pill>
  );
  return (
    <Panel pad={14} elevation="toast" style={{ width: "100%", maxWidth: 390 }} focusable accessibilityLiveRegion="polite" onKeyDown={(e) => { if (e.key === "Escape" && !e.repeat) dead.set(true); }}>
      <Col gap={10}>
        <Row gap={10}>
          <View style={{ width: 28, height: 28, borderRadius: ui().r.inner, backgroundColor: working() ? ui().c.accentBg : ui().c.okBg, alignItems: "center", justifyContent: "center" }}>
            <Icon name={working() ? "sparkles" : "check-circle"} size={15} tone={working() ? "accentFg" : "ok"} />
          </View>
          <Col gap={1} style={{ flex: 1 }}>
            <T size={13} weight={500}>{working() ? "Making slides" : "Slides ready"}</T>
            <T size={11.5} tone="muted">{working() ? TOAST_LINES[clamp(step(), 0, 4)] : "12 slides · ready to open"}</T>
          </Col>
          {working() ? <IconButton icon="stop" size={24} label="Stop the job" onPress={() => dead.set(true)} /> : null}
          <IconButton icon="x" size={24} label="Dismiss" onPress={() => dead.set(true)} />
        </Row>
        <Row gap={6}>
          <Row gap={6} role="button" focusable accessibilityState={{ expanded: stepsOpen() }} onPress={() => stepsOpen.update((v) => !v)} hoverStyle={{ backgroundColor: ui().c.row }} style={{ borderRadius: ui().r.xs, paddingHorizontal: 2, cursor: "pointer" }}>
            <Icon name={stepsOpen() ? "chevron-down" : "chevron-right"} size={11} tone="muted" />
            <T size={11.5} tone="muted">{stepsOpen() ? "Hide steps" : "4 steps"}</T>
          </Row>
          <View style={{ flex: 1 }} />
          <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{working() ? `Step ${clamp(step() + 1, 1, 4)} of 4` : "Done"}</T>
        </Row>
        <Fold open={stepsOpen()}>
          <Col gap={5}>
            <Each of={["Reading the brief", "Outlining 12 slides", "Drafting the slides", "Adding the charts"]}>
              {(label, i) => <Row gap={7} ><Icon name={i() < step() ? "check" : i() === step() ? "clock" : "circle"} size={11} tone={i() < step() ? "ok" : "muted"} /><T size={11.5} tone={i() <= step() ? "fg2" : "muted"}>{label()}</T></Row>}
            </Each>
          </Col>
        </Fold>
        {working() ? null : (
          <Row gap={8} style={{ paddingTop: 2 }}>
            <Pill size="sm" variant="line" onPress={() => dead.set(true)}>Undo</Pill>
            <Pill size="sm" variant="primary" onPress={() => dead.set(true)}>Open</Pill>
          </Row>
        )}
      </Col>
    </Panel>
  );
}

/* ================================================================ Toast stack */

/** Notifications in a deck that fans out on hover or focus, each dismissible. */
export function ToastStack() {
  const hover = signal(false);
  const open = signal(true);
  const leaving = signal<number[]>([]);
  const dismissed = signal<number[]>([]);
  const later = schedule();
  const toasts = [
    { title: "Draft ready", meta: "The answer is in the editor", tone: "ok" as const, icon: "check-circle" as const },
    { title: "Upload failed", meta: "brand-guide.pdf · retry", tone: "bad" as const, icon: "alert" as const },
    { title: "Making slides", meta: "4 of 6 slides", tone: "warn" as const, icon: "sparkles" as const },
  ];
  const dismiss = (index: number) => {
    if (leaving().includes(index) || dismissed().includes(index)) return;
    leaving.set([...leaving(), index]);
    later(ui().motion.exit + 40, () => {
      if (!dismissed().includes(index)) dismissed.set([...dismissed(), index]);
      leaving.set(leaving().filter((n) => n !== index));
    });
  };
  const show = () => { dismissed.set([]); leaving.set([]); open.set(true); };
  if (!open() || dismissed().length >= toasts.length) return <Pill size="sm" variant="line" icon="bell" onPress={show}>Show stack</Pill>;
  return (
    <Col
      gap={8}
      role="region"
      focusable
      onMouseEnter={() => hover.set(true)}
      onMouseLeave={() => hover.set(false)}
      onFocus={() => hover.set(true)}
      onBlur={() => hover.set(false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.repeat) return;
        const next = [0, 1, 2].find((i) => !dismissed().includes(i));
        if (next !== undefined) dismiss(next);
      }}
      style={{ width: "100%", maxWidth: 380, minHeight: 190, justifyContent: "flex-end" }}
    >
      <Each of={toasts}>
        {(toast, i) => (
          <If when={!dismissed().includes(i())}>
            <Reveal delay={staggerDelay(i())} ><Panel
              pad={12}
              elevation="toast"
              style={{
                transform: [{ translateY: -(2 - i()) * (hover() ? 58 : 9) }],
                scale: leaving().includes(i()) ? 0.92 : hover() ? 1 : 1 - i() * 0.05,
                transformOrigin: "top center",
                filter: leaving().includes(i()) ? `blur(${ui().motion.blurIn}px)` : "none",
                opacity: leaving().includes(i()) ? 0 : hover() || i() === 2 ? 1 : 0.55,
                transitionProperty: "transform, opacity, filter",
                transitionDuration: leaving().includes(i()) ? ui().motion.exit : ui().motion.base,
                transitionTimingFunction: ui().motion.easeSpring,
                zIndex: i() + 1,
              }}
            >
              <Row gap={9}>
                <Icon name={toast().icon} size={15} tone={toast().tone === "ok" ? "ok" : toast().tone === "bad" ? "bad" : "warn"} />
                <Col gap={1} style={{ flex: 1 }}>
                  <T size={12.5} weight={500}>{toast().title}</T>
                  <T size={11.5} tone="muted">{toast().meta}</T>
                </Col>
                <IconButton icon="x" size={22} label={`Dismiss ${toast().title}`} onPress={() => dismiss(i())} />
              </Row>
            </Panel></Reveal>
          </If>
        )}
      </Each>
      <T size={11.5} tone="muted" align="center">{hover() ? "Release to stack" : "Hover or focus the stack"}</T>
    </Col>
  );
}

/* ================================================================ Parallel agents */

type LaneStatus = "queued" | "working" | "paused" | "done";
const LANES = [
  { key: "scout", name: "Scout", initials: "SC", color: "b" as const, task: "Reading the pricing page", handoff: "to Writer", log: ["Opened 4 frames", "Found the plan table"] },
  { key: "writer", name: "Writer", initials: "WR", color: "l" as const, task: "Drafting the comparison", handoff: "to Checker", log: ["Outlined 3 sections", "Drafted 600 words"] },
  { key: "checker", name: "Checker", initials: "CH", color: "m" as const, task: "Verifying 3 claims", handoff: "", log: ["Checked 2 of 3 claims"] },
];
const LANE_STEPS = 3;

/** Agents in their own lanes, with status, a stepped track and hand-offs. */
export function ParallelAgents() {
  const elapsed = signal(0);
  const progress = signal<number[]>([70, 45, 25]);
  const paused = signal(false);
  const open = signal<number[]>([]);
  const finished = () => progress().every((p) => p >= 100);
  const statusOf = (i: number): LaneStatus => {
    if (progress()[i] >= 100) return "done";
    return paused() ? "paused" : "working";
  };
  effect(() => {
    if (paused() || finished() || reduceMotion()) return;
    const id = setInterval(() => {
      elapsed.update((n) => n + 1);
      progress.update((xs) => xs.map((p, i) => Math.min(100, p + [0.8, 0.6, 0.4][i])));
    }, 900);
    return () => clearInterval(id);
  });
  const togglePause = () => { if (!finished()) paused.update((v) => !v); };
  const toggleLane = (i: number) => open.update((xs) => xs.includes(i) ? xs.filter((n) => n !== i) : [...xs, i]);
  const doneSteps = () => progress().reduce((n, p) => n + Math.min(LANE_STEPS, Math.floor(p / (100 / LANE_STEPS))), 0);
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <T size={11} weight={500} tone="muted" caps>{finished() ? "All 3 agents finished" : paused() ? "All agents paused" : "3 agents · parallel"}</T>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{clock(elapsed())} · {doneSteps()}/9 steps</T>
        <Pill size="sm" variant="line" icon={paused() ? "play" : "pause"} onPress={togglePause} disabled={finished()}>{paused() ? "Resume" : "Pause all"}</Pill>
      </Row>
      <Col gap={8} style={{ position: "relative" }}>
        <Each of={LANES}>
          {(lane, i) => {
            const status = statusOf(i());
            const p = clamp(progress()[i()], 0, 100);
            return (
              <Panel pad={11} elevation="card" ><Row gap={10}>
                <Row
                  gap={6}
                  role="button"
                  focusable
                  accessibilityState={{ expanded: open().includes(i()) }}
                  onPress={() => toggleLane(i())}
                  hoverStyle={{ backgroundColor: ui().c.row }}
                  style={{ flex: 1, minWidth: 0, cursor: "pointer", borderRadius: ui().r.inner }}
                >
                  <Avatar initials={lane().initials} color={lane().color} size={26} />
                  <Col gap={4} style={{ flex: 1 }}>
                    <Row gap={6}>
                      <T size={12.5} weight={500}>{lane().name}</T>
                      {status === "working" ? <Shimmer style={{ lineHeight: 17 }}>{lane().task}</Shimmer> : <T size={11.5} tone="muted">{lane().task}</T>}
                    </Row>
                    <Row gap={3}>
                      <Each of={[0, 1, 2]}>
                        {(part) => {
                          const stepStart = part() * (100 / LANE_STEPS);
                          const fill = clamp((p - stepStart) / (100 / LANE_STEPS) * 100, 0, 100);
                          return <View style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: ui().c.rail, overflow: "hidden" }} ><View style={{ width: `${fill}%`, height: 4, backgroundColor: ui().c.accentMark }} /></View>;
                        }}
                      </Each>
                    </Row>
                  </Col>
                </Row>
                {status === "done" ? <Tag tone="ok">Done</Tag>
                  : status === "paused" ? <Tag tone="warn">Paused</Tag>
                  : <Tag tone="b"><Spinner size={10} />Working</Tag>}
              </Row>
              <Fold open={open().includes(i())}>
                <Col gap={3} style={{ paddingTop: 8 }}>
                  <Each of={lane().log}>
                    {(entry, k) => <Row gap={6} ><Icon name="check" size={10} tone="muted" /><T size={11.5} tone="muted" style={{ flex: 1 }}>{entry()}</T></Row>}
                  </Each>
                </Col>
              </Fold>
              {lane().handoff && status !== "done" ? <T size={10.5} tone="accentFg" style={{ paddingLeft: 36, paddingTop: 4 }}>{lane().handoff}</T> : null}</Panel>
            );
          }}
        </Each>
      </Col>
      <T size={11.5} tone="muted" accessibilityLiveRegion="polite">
        {finished() ? `Done in ${clock(elapsed())} · 2 hand-offs` : paused() ? `Paused at ${clock(elapsed())}` : "Scout handed the brief to Writer"}
      </T>
    </Col>
  );
}

/* ================================================================ Delegation tree */

type NodeStatus = "queued" | "running" | "waiting" | "done" | "failed";
type TreeNode = { id: string; parent: string | null; name: string; task: string; status: NodeStatus; cost: number; tokens: number };
const TREE_NODES: TreeNode[] = [
  { id: "root", parent: null, name: "Orchestrator", task: "Plan the launch brief", status: "running", cost: 0.84, tokens: 4200 },
  { id: "research", parent: "root", name: "Research", task: "Market scan · 6 sources", status: "done", cost: 0.22, tokens: 1800 },
  { id: "web", parent: "research", name: "Web search", task: "12 queries", status: "done", cost: 0.08, tokens: 900 },
  { id: "writing", parent: "root", name: "Writing", task: "First draft · 900 words", status: "running", cost: 0.41, tokens: 2100 },
  { id: "editor", parent: "writing", name: "Editor", task: "Tighten the intro", status: "waiting", cost: 0.09, tokens: 600 },
  { id: "review", parent: "root", name: "Review", task: "Check the numbers", status: "queued", cost: 0.04, tokens: 0 },
];
const childrenOf = (id: string | null) => TREE_NODES.filter((n) => n.parent === id);
const branchCost = (id: string): number => {
  const node = TREE_NODES.find((n) => n.id === id);
  if (!node) return 0;
  return node.cost + childrenOf(id).reduce((sum, child) => sum + branchCost(child.id), 0);
};
const branchTokens = (id: string): number => {
  const node = TREE_NODES.find((n) => n.id === id);
  if (!node) return 0;
  return node.tokens + childrenOf(id).reduce((sum, child) => sum + branchTokens(child.id), 0);
};

/** An orchestrator and its agents, with costs rolled up per branch and rows
 * that fold, select and take arrow keys. */
export function DelegationTree() {
  const collapsed = signal<string[]>([]);
  const selected = signal<string | null>("writing");
  const elapsed = signal(94);
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => elapsed.update((n) => n + 1), 1000);
    return () => clearInterval(id);
  });
  const total = () => TREE_NODES.reduce((n, node) => n + node.cost, 0);
  const waiting = () => TREE_NODES.some((n) => n.status === "waiting");
  const toggle = (id: string) => collapsed.update((xs) => xs.includes(id) ? xs.filter((n) => n !== id) : [...xs, id]);
  const row = (node: TreeNode, level: number): JSX.Element => {
    const kids = childrenOf(node.id);
    const shut = collapsed().includes(node.id);
    const pick = () => selected.set(node.id);
    return (
      <Col gap={2} ><Row
        gap={8}
        role="treeitem"
        focusable
        accessibilityState={{ expanded: kids.length ? !shut : undefined, selected: selected() === node.id }}
        accessibilityLabel={`${node.name}, ${node.status}, ${node.task}, ${money(branchCost(node.id))}`}
        onPress={pick}
        onKeyDown={(e) => {
          if (e.repeat) return;
          const visible = TREE_NODES.filter((n) => {
            for (let p = n.parent; p; p = TREE_NODES.find((x) => x.id === p)?.parent ?? null) if (collapsed().includes(p)) return false;
            return true;
          });
          const i = visible.findIndex((n) => n.id === node.id);
          if (e.key === "ArrowRight" && kids.length && shut) toggle(node.id);
          else if (e.key === "ArrowLeft" && kids.length && !shut) toggle(node.id);
          else if (e.key === "ArrowDown") selected.set(visible[clamp(i + 1, 0, visible.length - 1)].id);
          else if (e.key === "ArrowUp") selected.set(visible[clamp(i - 1, 0, visible.length - 1)].id);
          else return;
          pick();
        }}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{ paddingVertical: 5, paddingLeft: level * 16, borderRadius: ui().r.xs, backgroundColor: selected() === node.id ? ui().c.sel : undefined, cursor: "pointer" }}
      >
        <View style={{ width: 18, alignItems: "center" }}>
          {kids.length ? <IconButton icon={shut ? "chevron-right" : "chevron-down"} size={20} label={shut ? `Open ${node.name}` : `Fold ${node.name}`} onPress={() => toggle(node.id)} />
            : node.status === "done" ? <Icon name="check" size={12} tone="ok" />
            : node.status === "running" ? <Spinner size={11} />
            : node.status === "waiting" ? <View style={{ width: 8, height: 8, borderRadius: 999, borderWidth: 1.5, borderColor: ui().c.warnMark }} />
            : node.status === "failed" ? <Icon name="alert" size={12} tone="bad" />
            : <View style={{ width: 6, height: 6, borderRadius: 999, borderWidth: 1, borderColor: ui().c.faint }} />}
        </View>
        <Col gap={1} style={{ flex: 1 }}>
          <T size={12.5} weight={level === 0 ? 500 : 400}>{node.name}</T>
          <T size={11} tone="muted">{node.task}</T>
        </Col>
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{money(branchCost(node.id))}</T>
      </Row>
      <Fold open={kids.length > 0 && !shut}>
        <Col style={{ paddingLeft: 6, borderLeftWidth: 1, borderColor: ui().c.line }}>
          <Each of={kids}>{(child) => row(child(), level + 1)}</Each>
        </Col>
      </Fold></Col>
    );
  };
  const chosen = TREE_NODES.find((n) => n.id === selected()) ?? TREE_NODES[0];
  const kids = childrenOf(chosen.id);
  return (
    <Panel pad={14} style={{ width: "100%", maxWidth: 440 }} role="tree" accessibilityLabel="Agents">
      <Col gap={6}>
        <Row style={{ marginBottom: 6 }}>
          <T size={11} weight={500} tone="muted" caps>Delegation</T>
          <View style={{ flex: 1 }} />
          <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{money(total())} total · {clock(elapsed())}</T>
        </Row>
        <Row gap={8}><Tag tone={waiting() ? "warn" : "b"}>{waiting() ? "Needs you" : "3 running"}</Tag><T size={11.5} tone="muted">1 hand-off</T></Row>
        {row(TREE_NODES[0], 0)}
        <Divider />
        <T size={11} tone="muted">
          {chosen.name} · own {money(chosen.cost)}{kids.length ? ` · ${kids.length} ${kids.length === 1 ? "step" : "steps"} ${money(branchCost(chosen.id) - chosen.cost)}` : ""}
          {` · ${branchTokens(chosen.id).toLocaleString("en-US")} tokens`}
        </T>
      </Col>
    </Panel>
  );
}

/* ================================================================ Approval queue */

type QueueGroup = "needs" | "running" | "done";
type QueueRow = { id: string; title: string; agent: string; group: QueueGroup; detail: string; failed?: boolean; ended?: string };
const QUEUE_START: QueueRow[] = [
  { id: "pricing", title: "Pricing page rewrite", agent: "Orchestrator", group: "needs", detail: "Needs you · 2 min" },
  { id: "scan", title: "Weekly market scan", agent: "Research", group: "running", detail: "Running · 4 of 6" },
  { id: "board", title: "Q3 board notes", agent: "Writer", group: "needs", detail: "Failed · retry", failed: true },
];
const QUEUE_GROUPS: { key: QueueGroup; label: string }[] = [
  { key: "needs", label: "Needs you" },
  { key: "running", label: "Running" },
  { key: "done", label: "Done" },
];

/** Runs that need you, are running or are done, in their own groups. An
 * action moves a row on once; a row already in flight cannot be pressed again. */
export function ApprovalQueue() {
  const rows = signal<QueueRow[]>(QUEUE_START);
  const inFlight = signal<string[]>([]);
  const later = schedule();
  const needs = () => rows().filter((r) => r.group === "needs");
  const move = (id: string) => {
    if (inFlight().includes(id)) return;
    const row = rows().find((r) => r.id === id);
    if (!row || row.group !== "needs") return;
    inFlight.set([...inFlight(), id]);
    rows.update((xs) => xs.map((r) => r.id === id ? { ...r, group: "running", detail: "Running · just started" } : r));
    later(2200, () => {
      rows.update((xs) => xs.map((r) => r.id === id ? { ...r, group: "done", detail: "12s ago", ended: "Done" } : r));
      inFlight.set(inFlight().filter((n) => n !== id));
    });
  };
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 430 }}>
      <Row>
        <T size={11} weight={500} tone="muted" caps>Approval queue</T>
        <View style={{ flex: 1 }} />
        <Tag tone="warn">{needs().length} needs you</Tag>
      </Row>
      <Each of={QUEUE_GROUPS}>
        {(group) => {
          const items = rows().filter((r) => r.group === group().key);
          if (!items.length) return null;
          return (
            <Col gap={6} ><Row gap={6}><T size={11} weight={500} tone="muted">{group().label}</T><T size={10.5} tone="muted">{items.length}</T></Row>
            <Each of={items}>
              {(row) => (
                <Panel pad={11} elevation="card" ><Row gap={10}>
                  <Avatar initials={row().agent.slice(0, 2).toUpperCase()} color="b" size={24} />
                  <Col gap={1} style={{ flex: 1 }}>
                    <T size={12.5} weight={500}>{row().title}</T>
                    <T size={11} tone={row().failed ? "warn" : "muted"}>{row().detail}</T>
                  </Col>
                  {row().group === "needs" ? (
                    <Pill size="sm" variant={row().failed ? "line" : "primary"} icon={row().failed ? "refresh" : "check"} disabled={inFlight().includes(row().id)} onPress={() => move(row().id)}>{row().failed ? "Retry" : "Approve"}</Pill>
                  ) : row().group === "running" ? (
                    <Row gap={6}><Spinner size={11} /><T size={11.5} tone="muted">0:04</T></Row>
                  ) : (
                    <Row gap={5}><Icon name="check" size={12} tone="ok" /><T size={11.5} tone="muted">{row().ended}</T></Row>
                  )}
                </Row></Panel>
              )}
            </Each></Col>
          );
        }}
      </Each>
      <T size={11.5} tone="muted">Approve or retry a run to send it on its way.</T>
    </Col>
  );
}

/* ================================================================ Trace view */

type SpanKind = "model" | "tool" | "app";
type Span = { name: string; kind: SpanKind; start: number; ms: number; tokens: string; detail: string; input: string; output: string; slow?: boolean };
const TRACE_SPANS: Span[] = [
  { name: "Agent run", kind: "model", start: 0, ms: 1240, tokens: "18.2k", detail: "The whole run, from the prompt to the answer.", input: "Update the pricing page", output: "4 files changed" },
  { name: "Model · plan", kind: "model", start: 4, ms: 268, tokens: "2.1k", detail: "Read the request and planned 4 steps.", input: "The task and 2 files", output: "A 4-step plan" },
  { name: "Tool · fetch_page", kind: "tool", start: 29, ms: 2342, tokens: "1.4k", detail: "The page fetch ran long and turned amber.", input: "GET /pricing", output: "8.4 kB", slow: true },
  { name: "Model · answer", kind: "model", start: 60, ms: 446, tokens: "14.7k", detail: "Wrote the answer with 3 citations.", input: "Plan and 5 sources", output: "Final answer" },
];
const KIND_TONE: Record<SpanKind, "b" | "l" | "m"> = { model: "l", tool: "m", app: "b" };

/** A waterfall of spans on one axis, each opening to its input, output and
 * timings. Pressing the open row again closes it; Escape closes the detail. */
export function TraceView() {
  const selected = signal<number | null>(1);
  const active = () => {
    const i = selected();
    return i !== null && i >= 0 && i < TRACE_SPANS.length ? TRACE_SPANS[i] : null;
  };
  const toggle = (i: number) => selected.update((n) => n === i ? null : clamp(i, 0, TRACE_SPANS.length - 1));
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <T size={11} weight={500} tone="muted" caps>Trace · 1.24s</T>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">18.2k tokens · 1 slow</T>
      </Row>
      <Row gap={10} wrap>
        <Row gap={5}><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.c2 }} /><T size={11} tone="muted">LLM 2</T></Row>
        <Row gap={5}><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.c6 }} /><T size={11} tone="muted">Tool 1</T></Row>
        <Row gap={5}><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.c4 }} /><T size={11} tone="muted">App 0</T></Row>
      </Row>
      <Panel pad={12} elevation="card" focusable onKeyDown={(e) => {
        if (e.repeat) return;
        const i = selected();
        if (e.key === "Escape") selected.set(null);
        else if (e.key === "ArrowDown") selected.set(clamp((i ?? -1) + 1, 0, TRACE_SPANS.length - 1));
        else if (e.key === "ArrowUp") selected.set(clamp((i ?? TRACE_SPANS.length) - 1, 0, TRACE_SPANS.length - 1));
        else if (e.key === "Home") selected.set(0);
        else if (e.key === "End") selected.set(TRACE_SPANS.length - 1);
        else return;
      }}>
        <Col gap={6}>
          <Row><T size={10} tone="muted" style={{ width: 96 }}>Span</T><View style={{ flex: 1 }} /><T size={10} tone="muted" style={{ width: 46, textAlign: "right" }}>Time</T></Row>
          <Each of={TRACE_SPANS}>
            {(span, i) => (
              <Row gap={8}
              role="button"
              focusable
              accessibilityState={{ expanded: selected() === i() }}
              accessibilityLabel={`${span().name}, ${span().ms} milliseconds, ${span().tokens} tokens`}
              onPress={() => toggle(i())}
              hoverStyle={{ backgroundColor: ui().c.row }}
              focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
              style={{ cursor: "pointer", borderRadius: ui().r.xs, opacity: selected() !== null && selected() !== i() ? 0.72 : 1 }} ><T size={11.5} tone={selected() === i() ? "fg" : "muted"} style={{ width: 96 }} numberOfLines={1}>{span().name}</T>
              <View style={{ flex: 1, height: 16, backgroundColor: ui().c.wash, borderRadius: 3, justifyContent: "center" }}>
                <View style={{ marginLeft: `${span().start}%`, width: `${clamp(span().ms / 25, 8, 100)}%`, height: selected() === i() ? 12 : 9, borderRadius: 3, backgroundColor: span().slow ? ui().c.warnMark : ui().c.c2, opacity: selected() === i() ? 1 : 0.72 }} />
              </View>
              <T size={10.5} tone={span().slow ? "warn" : "muted"} style={{ width: 46, textAlign: "right", fontVariant: ["tabular-nums"] }}>{span().ms}ms</T></Row>
            )}
          </Each>
        </Col>
      </Panel>
      <Fold open={active() !== null}>
        <Panel pad={11} elevation="none" tone="wash">
          {active() ? (
            <Col gap={6}>
              <Row gap={8}>
                <Tag tone={KIND_TONE[active()!.kind]}>{active()!.kind}</Tag>
                <T size={12} weight={500} style={{ flex: 1 }}>{active()!.name}</T>
                {active()!.slow ? <Tag tone="warn">slow</Tag> : null}
                <IconButton icon="x" size={20} label="Close span details" onPress={() => selected.set(null)} />
              </Row>
              <T size={11.5} tone="muted">{active()!.detail} · {active()!.tokens} tokens</T>
              <Row gap={10} wrap>
                <T size={11} tone="muted">Input</T><T size={11.5} style={{ flex: 1 }}>{active()!.input}</T>
                <T size={11} tone="muted">Output</T><T size={11.5} style={{ flex: 1 }}>{active()!.output}</T>
              </Row>
            </Col>
          ) : null}
        </Panel>
      </Fold>
    </Col>
  );
}

/* ================================================================ Web search */

type PageStatus = "read" | "skimmed" | "paywall" | "reading";
type SearchPage = { title: string; domain: string; status: PageStatus; cite?: number };
const SEARCHES = [
  { query: "pricing benchmarks 2025", results: 0, time: "0.6s", rewritten: true, pages: [] as SearchPage[] },
  {
    query: "annual discount norms", results: 5, time: "0.9s", rewritten: false,
    pages: [
      { title: "Annual plan discount guide", domain: "saastr.com", status: "read" as const, cite: 1 },
      { title: "Subscription pricing", domain: "chargebee.com", status: "read" as const, cite: 2 },
      { title: "Discount benchmarks", domain: "paddle.com", status: "skimmed" as const, cite: 3 },
      { title: "Annual vs monthly", domain: "stripe.com", status: "read" as const, cite: 4 },
      { title: "What customers pay", domain: "openviewpartners.com", status: "read" as const, cite: 5 },
      { title: "The pricing report", domain: "blogspam.io", status: "paywall" as const },
    ],
  },
];
const PAGE_LABEL: Record<PageStatus, string> = { read: "Read", skimmed: "Skimmed", paywall: "Skipped: paywall", reading: "Reading" };

/** The agent's searches as a trail: what it asked, what came back, what it
 * read or skipped, and the answer with its citations. */
export function WebSearch() {
  const open = signal(true);
  const qOpen = signal<number[]>([1]);
  const hot = signal<number | null>(null);
  const read = SEARCHES.flatMap((s) => s.pages).filter((p) => p.status === "read" || p.status === "skimmed").length;
  const domains = [...new Set(SEARCHES.flatMap((s) => s.pages).map((p) => p.domain))];
  const toggleSearch = (i: number) => qOpen.update((xs) => xs.includes(i) ? xs.filter((n) => n !== i) : [...xs, i]);
  const citeTone = (n: number) => hot() === n;
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        onPress={() => open.update((v) => !v)}
        hoverStyle={{ backgroundColor: ui().c.row }}
        style={{ borderRadius: ui().r.inner, paddingHorizontal: 4, paddingVertical: 3, cursor: "pointer" }}
      >
        <Icon name={open() ? "chevron-down" : "chevron-right"} size={12} tone="muted" />
        <Icon name="globe" size={14} tone="muted" />
        <T size={12.5} tone="fg2" style={{ flex: 1 }}>{SEARCHES.length} searches, {read} pages read</T>
        <Each of={domains.slice(0, 4)}>{(domain) => <View style={{ width: 17, height: 17, borderRadius: 999, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center" }} ><T size={9} weight={500}>{domain().charAt(0).toUpperCase()}</T></View>}</Each>
        <Tag tone="ok">done</Tag>
      </Row>
      <Fold open={open()}>
        <Col gap={8}>
          <Each of={SEARCHES}>
            {(search, i) => (
              <Panel pad={11} elevation="card" ><Col gap={7}>
                <Row gap={7}>
                  <Icon name="search" size={12} tone="muted" />
                  <T size={12.5} weight={500} style={{ flex: 1 }}>{search().query}</T>
                  <T size={11} tone={search().results ? "muted" : "warn"}>{search().results ? `${search().results} results` : "No results"}</T>
                  <T size={10.5} tone="muted">{search().time}</T>
                  <IconButton icon={qOpen().includes(i()) ? "chevron-down" : "chevron-right"} size={20} label={`Toggle results for ${search().query}`} onPress={() => toggleSearch(i())} />
                </Row>
                {search().rewritten ? <Row gap={5}><Icon name="refresh" size={11} tone="muted" /><T size={11} tone="muted">Asked again in other words</T></Row> : null}
                <Fold open={qOpen().includes(i())}>
                  <Col gap={5} style={{ paddingLeft: 16 }}>
                    {!search().pages.length ? <T size={11.5} tone="muted">No results · try a different query</T> : null}
                    <Each of={search().pages}>
                      {(page) => (
                        <Row gap={6} onMouseEnter={() => page().cite && hot.set(page().cite!)} onMouseLeave={() => hot.set(null)} style={{ borderRadius: ui().r.xs, backgroundColor: page().cite && citeTone(page().cite!) ? ui().c.sel : undefined }} ><Icon name="globe" size={11} tone={page().status === "paywall" ? "faint" : "muted"} />
                        <T size={11.5} tone={page().status === "paywall" ? "muted" : "accentFg"} style={{ flex: 1 }}>{page().title}</T>
                        <T size={10.5} tone={page().status === "paywall" ? "warn" : "muted"}>{PAGE_LABEL[page().status]}</T>
                        {page().cite ? <Tag tone="b" style={{ opacity: citeTone(page().cite!) ? 1 : 0.7 }}>[{page().cite}]</Tag> : null}</Row>
                      )}
                    </Each>
                  </Col>
                </Fold>
              </Col></Panel>
            )}
          </Each>
        </Col>
      </Fold>
      <Row gap={6} wrap>
        <T size={11.5} tone="muted">Answer cites</T>
        <Each of={[1, 3, 4]}>
          {(n) => (
            <View role="button"
            focusable
            onMouseEnter={() => hot.set(n())}
            onMouseLeave={() => hot.set(null)}
            onFocus={() => hot.set(n())}
            onBlur={() => hot.set(null)}
            style={{ opacity: citeTone(n()) ? 1 : 0.7 }} ><Tag tone={citeTone(n()) ? "ok" : "b"}>[{n()}]</Tag></View>
          )}
        </Each>
      </Row>
    </Col>
  );
}

/* ================================================================ Run timeline */

type StepKind = "model" | "tool" | "app";
type TimelineStep = { label: string; kind: StepKind; start: number; duration: number; cost: number };
const TIMELINE_STEPS: TimelineStep[] = [
  { label: "Plan the change", kind: "model", start: 0, duration: 8, cost: 0.03 },
  { label: "Read 6 files", kind: "tool", start: 6, duration: 12, cost: 0.02 },
  { label: "Search docs", kind: "app", start: 10, duration: 14, cost: 0.05 },
  { label: "Write the fix", kind: "model", start: 22, duration: 18, cost: 0.21 },
  { label: "Check the result", kind: "tool", start: 36, duration: 10, cost: 0.03 },
];
const KIND_COLOR: Record<StepKind, "c2" | "c6" | "c4"> = { model: "c2", tool: "c6", app: "c4" };
const KIND_NAME: Record<StepKind, string> = { model: "Model", tool: "Tools", app: "Apps" };

/** A Gantt view of every model and tool step with a playhead that sweeps the
 * run. Hovering a bar gives its time and cost; the footer counts as it goes. */
export function AgentRunTimeline() {
  const t = signal(0);
  const playing = signal(true);
  const hover = signal<number | null>(null);
  const end = 46;
  effect(() => {
    if (!playing() || reduceMotion()) { if (reduceMotion()) t.set(end); return; }
    const id = setInterval(() => t.update((n) => Math.min(end, n + 0.2)), 60);
    return () => clearInterval(id);
  });
  const done = () => t() >= end;
  const ran = (step: TimelineStep) => clamp(Math.min(step.duration, t() - step.start), 0, step.duration);
  const cost = () => TIMELINE_STEPS.reduce((n, s) => n + s.cost * (ran(s) / s.duration), 0);
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <T size={11} weight={500} tone="muted" caps>Agent run · 46s</T>
        <View style={{ flex: 1 }} />
        {done() ? <Tag tone="ok">Done</Tag> : <Tag tone="b"><Spinner size={10} />Running</Tag>}
        <Pill size="sm" variant="line" icon={playing() ? "pause" : "play"} onPress={() => { if (!done()) playing.update((v) => !v); }} disabled={done()}>{playing() ? "Pause" : "Resume"}</Pill>
      </Row>
      <Row gap={12} wrap>
        <Each of={["model", "tool", "app"] as StepKind[]}>
          {(kind) => <Row gap={5} ><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c[KIND_COLOR[kind()]] }} /><T size={11} tone="muted">{KIND_NAME[kind()]}</T></Row>}
        </Each>
      </Row>
      <Panel pad={12} elevation="card">
        <Col gap={5}>
          <Row style={{ height: 14 }}>
            <Each of={[0, 15, 30, 45]}>{(s) => <T size={10} tone="muted" style={{ width: `${s() === 45 ? 10 : 25}%` }} >{s()}s</T>}</Each>
          </Row>
          <View style={{ height: 1, backgroundColor: ui().c.line }} />
          <Col gap={5} style={{ paddingTop: 4 }}>
            <Each of={TIMELINE_STEPS}>
              {(step, i) => {
                const width = (ran(step()) / end) * 100;
                const left = (step().start / end) * 100;
                return (
                  <Row gap={8}
                  onMouseEnter={() => hover.set(i())}
                  onMouseLeave={() => hover.set(null)} ><T size={11.5} tone={hover() === i() ? "fg" : "muted"} style={{ width: 60 }}>{step().label}</T>
                  <View style={{ flex: 1, height: 12, backgroundColor: ui().c.wash, borderRadius: 2 }}>
                    <View style={{ marginLeft: `${left}%`, width: `${width}%`, height: 12, borderRadius: 2, backgroundColor: ui().c[KIND_COLOR[step().kind]], opacity: hover() === null || hover() === i() ? 1 : 0.42 }} />
                  </View>
                  <T size={10.5} tone="muted" style={{ width: 48, textAlign: "right", fontVariant: ["tabular-nums"] }}>{hover() === i() ? `${step().cost.toFixed(2)}` : `${ran(step()).toFixed(1)}s`}</T></Row>
                );
              }}
            </Each>
          </Col>
        </Col>
      </Panel>
      <Row gap={16} wrap>
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{Math.min(t(), end).toFixed(1)}s total</T>
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{money(cost())} cost</T>
        <T size={11.5} tone="muted">5 steps</T>
      </Row>
      <T size={11.5} tone="muted">{hover() !== null ? `${TIMELINE_STEPS[clamp(hover()!, 0, 4)].label} · ${money(TIMELINE_STEPS[clamp(hover()!, 0, 4)].cost)}` : done() ? "Run finished · hover a bar for its cost" : "Hover a bar for its time and cost"}</T>
    </Col>
  );
}
