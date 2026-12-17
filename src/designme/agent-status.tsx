import { View, computed, effect, signal, reduceMotion, type JSX } from "nsh";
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
  type IconName,
} from "../primitives";
import { inkOn, ui } from "../theme";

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
        animationName: reduceMotion() ? undefined : "spin", animationDuration: 1600, animationIterationCount: "infinite",
      }}
    >
      {[0, 1, 2, 3].map((i) => (
        <View
          style={{
            position: "absolute", width: dot, height: dot, borderRadius: 999,
            backgroundColor: props.color ?? ui().c.fg,
            translate: [i === 0 ? 0 : i === 2 ? 0 : i === 1 ? ring : -ring, i === 0 ? -ring : i === 2 ? ring : 0],
            animationName: reduceMotion() ? undefined : "pulse", animationDuration: 800,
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
      <View style={{ position: "absolute", width: size, height: size, borderRadius: 999, borderWidth: 1.3, borderColor: props.color ?? ui().c.fg, borderRightColor: "transparent", animationName: reduceMotion() ? undefined : "spin", animationDuration: 900, animationIterationCount: "infinite" }} />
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
  if (props.state === "done") return <Icon name="ok" size={13} color={ui().c.okMark} />;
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
  const view = () => shown();
  const state = () => view().state ?? "idle";
  const live = () => LIVE_STATES.includes(state());
  const bar = () => (view().variant ?? "pill") === "bar";
  const progress = () => clamp(view().progress ?? 0, 0, 100);
  return (
    <Panel
      pad={0}
      elevation="card"
      radius={bar() ? ui().r.card : ui().r.pill}
      style={{
        minWidth: bar() ? 300 : undefined, alignSelf: "flex-start", overflow: "hidden",
        transitionProperty: "background-color, color, border-color, box-shadow, transform",
        transitionDuration: ui().motion.slow, transitionTimingFunction: ui().motion.easeSpring,
      }}
      accessibilityLiveRegion="polite"
    >
      <Row
        gap={9}
        style={{
          paddingLeft: bar() ? 16 : 14, paddingRight: bar() ? 16 : 6,
          paddingVertical: bar() ? 12 : 0, height: bar() ? undefined : 40, minHeight: bar() ? 40 : undefined,
          opacity: out() ? 0 : 1, filter: out() ? `blur(${ui().motion.blurIn}px)` : "none",
          transitionProperty: "opacity, filter", transitionDuration: out() ? ui().motion.fast : ui().motion.base,
        }}
      >
        <StateGlyph state={state()} />
        {live() ? <Shimmer style={{ lineHeight: 18 }}>{view().label}</Shimmer> : <T size={13.5} tone={state() === "idle" ? "fg2" : "fg"} style={{ lineHeight: 18 }}>{view().label}</T>}
        {view().file ? (
          <Row gap={5} style={{ height: 24, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: `inset 0 0 0 1px ${ui().c.line}`, flexShrink: 0 }}>
            {view().file?.type ? <T size={9.5} weight={500} color={ui().c.ts} caps>{view().file?.type?.toUpperCase()}</T> : null}
            <T size={12.5}>{view().file?.name}</T>
          </Row>
        ) : null}
        {view().meta ? <T size={12.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{view().meta}</T> : null}
        <View style={{ flex: 1 }} />
        {view().action ? <Pill size="sm" variant="primary" onPress={() => view().action?.onClick()}>{view().action?.label}</Pill> : null}
      </Row>
      {bar() ? (
        <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
          <ProgressBar value={progress()} height={3} />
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

export interface ThinkingStep {
  label: string;
  result: string;
  time: string;
}

export interface ThinkingProps {
  /** Initial open state for the trace. */
  open?: boolean;
  steps?: ThinkingStep[];
  /** The header while the trace runs. */
  title?: string;
  /** The header once the work lands; defaults to the step count and their time. */
  summary?: string;
  hideLabel?: string;
  showLabel?: string;
  /** Run the trace by itself; false leaves every step to the caller. */
  autoPlay?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const THINK_STEPS: ThinkingStep[] = [
  { label: "Open Pricing v4 in Figma", result: "6 frames", time: "1.3s" },
  { label: "Read the spacing tokens", result: "tokens.css, 9 spacing values", time: "1.2s" },
  { label: "Measure the plan cards", result: "Off the 8px grid", time: "2.6s" },
  { label: "Write the fix", result: "3 cards aligned", time: "0.9s" },
  { label: "Check the contrast", result: "Contrast passes", time: "1.1s" },
];

/** The live trace: each step turns green as it lands, a retry waits in amber,
 * and the header settles into a summary before the trace folds itself away. */
export function Thinking(props: ThinkingProps = {}) {
  const steps = props.steps ?? THINK_STEPS;
  const title = props.title ?? "Checking the pricing page";
  const hideLabel = props.hideLabel ?? "Hide";
  const showLabel = props.showLabel ?? "Show";
  const open = signal(props.open ?? true);
  const phase = signal(0);
  const later = schedule();
  const done = () => phase() >= steps.length;
  const summary = () => props.summary ?? `${steps.length} steps · thought for ${steps.reduce((n, step) => n + (Number.parseFloat(step.time) || 0), 0).toFixed(1)}s`;
  const stateOf = (i: number): ThinkState => {
    if (done()) return "done";
    if (i < phase()) return "done";
    if (i > phase()) return "next";
    return phase() === 2 ? "retry" : "running";
  };
  const setOpen = (next: boolean) => {
    open.set(next);
    props.onOpenChange?.(next);
  };
  effect(() => {
    if (props.autoPlay === false) return;
    if (reduceMotion()) {
      phase.set(steps.length);
      return;
    }
    const p = phase();
    if (p < steps.length) {
      const id = setTimeout(() => phase.set(p + 1), 1400);
      return () => clearTimeout(id);
    }
    later(2500, () => setOpen(false));
    later(4400, () => { phase.set(0); setOpen(true); });
  });
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        accessibilityLabel={open() ? `${hideLabel} the thought trace` : `${showLabel} the thought trace`}
        onPress={() => setOpen(!open())}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          cursor: "pointer", borderRadius: ui().r.inner, paddingHorizontal: 4, paddingVertical: 2,
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
        }}
      >
        {done() ? <Icon name="ok" size={13} color={ui().c.okMark} /> : <ThinkingDots size={13} />}
        {done() ? <T size={13} tone="fg2">{summary()}</T> : <Shimmer style={{ lineHeight: 18 }}>{title}</Shimmer>}
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">{open() ? hideLabel : showLabel}</T>
        <Icon name="chev-d" size={12} tone="muted" style={{ transform: open() ? undefined : "rotate(-90deg)", transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
      </Row>
      <Fold open={open()}>
        <Col gap={0} style={{ paddingLeft: 3 }} accessibilityLiveRegion="polite">
          <Each of={steps}>
            {(step, i) => {
              const state = stateOf(i());
              return (
                <Reveal delay={staggerDelay(i())} ><Row gap={9} style={{ minHeight: 34 }}>
                  <View style={{ width: 14, alignItems: "center", paddingTop: 4 }}>
                    {state === "done" ? <Icon name="check" size={11} color={ui().c.okMark} />
                      : state === "retry" ? <Icon name="clock" size={12} color={ui().c.warnMark} />
                      : state === "running" ? <Spinner size={11} />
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
const PLAN_ROWS: ReasoningPlanStep[] = [
  { label: "Read the pricing table", detail: "4 frames" },
  { label: "Check the discount rules", detail: "10% annual" },
  { label: "Update the total in checkout", detail: "1 file" },
  { label: "Run the tests", detail: "12 passed" },
];
const NOTES = ["Tax is applied before the discount.", "The 10% code only covers annual plans.", "Refunds keep the original tax."];
const SOURCES: ReasoningSource[] = [
  { title: "pricing.md", where: "internal", cite: 1, icon: "file-text" },
  { title: "discounts.spec.ts", where: "repo", cite: 2, icon: "code" },
  { title: "checkout.tsx", where: "repo", cite: 3, icon: "code" },
];
const EDITS: ReasoningEdit[] = [
  {
    file: "checkout.tsx",
    detail: "+2 −2",
    removed: ["const tax = subtotal * TAX_RATE;", "const total = subtotal + tax;"],
    added: ["const discount = annual ? subtotal * DISCOUNT : 0;", "const total = subtotal - discount + (subtotal - discount) * TAX_RATE;"],
  },
  {
    file: "PricingCard.tsx",
    detail: "+2 −2",
    removed: ["<span>{format(price)}</span>", "<small>Billed yearly</small>"],
    added: ["<span>{format(price - discount)}</span>", "<small>Save 10% yearly</small>"],
  },
];

export interface ReasoningPlanStep {
  label: string;
  detail: string;
  /** Explicit step state; omit to keep the demo's auto-play. */
  state?: "done" | "now" | "next";
  /** Overrides the status text shown next to the step. */
  result?: string;
}

export interface ReasoningSource {
  title: string;
  where: string;
  cite: number;
  /** The source's mark; omitted when there is none. */
  icon?: IconName;
}

export interface ReasoningEdit {
  file: string;
  /** A short count, like "2 lines". */
  detail?: string;
  removed?: string[];
  added?: string[];
}

export interface ReasoningTrailProps {
  plan?: ReasoningPlanStep[];
  notes?: string[];
  sources?: ReasoningSource[];
  edits?: ReasoningEdit[];
  /** The tab labels, in order: plan, notes, sources, edits. */
  views?: string[];
  title?: string;
  doneTitle?: string;
  /** The line under the trail once it finishes. */
  summary?: string;
  defaultView?: number;
  defaultOpen?: boolean;
  autoPlay?: boolean;
  /** Controlled running state: true shimmers and counts, false shows the done title and footer. */
  running?: boolean;
  /** Controlled elapsed seconds; supplying it stops the internal counter. */
  seconds?: number;
  /** Controlled tab index; parent advances it through onViewChange. */
  view?: number;
  /** Controlled fold state; parent advances it through onOpenChange. */
  open?: boolean;
  /** Hide the tab strip and show a single view; also implicit when views has one entry. */
  showTabs?: boolean;
  onViewChange?: (index: number, view: string) => void;
  onOpenChange?: (open: boolean) => void;
}

/** The plan, notes, sources and edits behind an answer, under a folding header. */
export function ReasoningTrail(props: ReasoningTrailProps = {}) {
  const plan = () => props.plan ?? PLAN_ROWS;
  const notes = () => props.notes ?? NOTES;
  const sources = () => props.sources ?? SOURCES;
  const edits = () => props.edits ?? EDITS;
  const views = () => props.views ?? TRAIL_VIEWS;
  const title = () => props.title ?? "Reasoning";
  const doneTitle = () => props.doneTitle ?? "Reasoned for 6s";
  const lastView = () => Math.max(0, views().length - 1);
  const view = signal(clamp(props.defaultView ?? 0, 0, lastView()));
  const open = signal(props.defaultOpen ?? true);
  const seconds = signal(0);
  const threshold = () => plan().length;
  const phase = signal(props.autoPlay === false ? threshold() : 0);
  const controlledRunning = () => props.running !== undefined;
  const filled = () => (controlledRunning() ? (props.running ? 0 : plan().length) : clamp(phase(), 0, plan().length));
  const done = () => (controlledRunning() ? !props.running : phase() >= threshold());
  // Controlled state never starts the demo's phase or elapsed-seconds timers.
  effect(() => {
    if (controlledRunning() || props.autoPlay === false) return;
    if (reduceMotion()) {
      phase.set(threshold());
      return;
    }
    if (phase() >= threshold()) return;
    const id = setTimeout(() => phase.update((n) => Math.min(threshold(), n + 1)), 1200);
    return () => clearTimeout(id);
  });
  effect(() => {
    if (controlledRunning() || props.seconds !== undefined || done()) return;
    const id = setInterval(() => seconds.update((n) => n + 1), 1000);
    return () => clearInterval(id);
  });
  const shownSeconds = () => props.seconds ?? seconds();
  const summary = () => props.summary ?? `All ${plan().length} steps done`;
  const showTabs = () => props.showTabs !== false && views().length > 1;
  const currentView = () => clamp(props.view ?? view(), 0, lastView());
  const isOpen = () => props.open ?? open();
  const setView = (i: number) => {
    const next = clamp(i, 0, lastView());
    if (props.view === undefined) view.set(next);
    props.onViewChange?.(next, views()[next] ?? "");
  };
  const setOpen = (next: boolean) => {
    if (props.open === undefined) open.set(next);
    props.onOpenChange?.(next);
  };
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: isOpen() }}
        onPress={() => setOpen(!isOpen())}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          borderRadius: ui().r.inner, paddingHorizontal: 6, paddingVertical: 6, cursor: "pointer",
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
        }}
      >
        {done() ? <Icon name="ok" size={13} color={ui().c.okMark} /> : <ThinkingDots size={13} />}
        {done() ? (
          <T size={13} weight={500}>{doneTitle()}</T>
        ) : (
          <>
            <Shimmer style={{ lineHeight: 18 }}>{title()}</Shimmer>
            <T size={11} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{clock(shownSeconds())}</T>
          </>
        )}
        <View style={{ flex: 1 }} />
        <Icon name="chev-d" size={12} tone="muted" style={{ transform: isOpen() ? undefined : "rotate(-90deg)", transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
      </Row>
      <Fold open={isOpen()}>
        <Col gap={10}>
          <If when={showTabs()}>
            <Segmented options={views()} value={currentView()} onChange={setView} />
          </If>
          <Panel pad={12} elevation="card">
            <Col gap={7}>
              {currentView() === 0 ? (
                <Each of={plan()}>
                  {(row, i) => {
                    const state = row().state ?? (i() < filled() ? "done" : i() === filled() && !done() ? "now" : "next");
                    const result = row().result ?? (state === "done" ? row().detail : state === "now" ? "Working" : undefined);
                    return (
                      <Reveal delay={staggerDelay(i())}>
                        <Row gap={8}><View style={{ width: 14, alignItems: "center" }}>
                          {state === "done" ? <Icon name="check" size={12} color={ui().c.okMark} />
                            : state === "now" ? <Spinner size={11} /> : <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />}
                        </View>
                        <T size={12.5} tone={state === "next" ? "muted" : "fg2"} style={{ flex: 1 }}>{row().label}</T>
                        {result ? <T size={11.5} tone="muted">{result}</T> : null}</Row>
                      </Reveal>
                    );
                  }}
                </Each>
              ) : null}
              {currentView() === 1 ? (
                notes().length === 0 ? <T size={12.5} tone="muted">No notes yet</T>
                  : <Each of={notes()}>
                    {(note, i) => <Reveal delay={staggerDelay(i())}><Row gap={8} ><View style={{ width: 14, alignItems: "center" }}><View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.faint }} /></View><T size={12.5} tone="fg2" style={{ flex: 1 }}>{note()}</T></Row></Reveal>}
                  </Each>
              ) : null}
              {currentView() === 2 ? (
                sources().length === 0 ? <T size={12.5} tone="muted">No sources yet</T>
                  : <Row gap={6} wrap>
                    <Each of={sources()}>
                      {(source) => (
                        <Reveal><Row gap={5} style={{ height: 26, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: `inset 0 0 0 1px ${ui().c.line}` }} >{source().icon ? <Icon name={source().icon!} size={11} tone="muted" /> : null}<T size={11.5} tone="accentFg">{source().title}</T>
                        <T size={10} tone="muted">{source().where}</T>
                        <Tag tone="b">[{source().cite}]</Tag></Row></Reveal>
                      )}
                    </Each>
                  </Row>
              ) : null}
              {currentView() === 3 ? (
                edits().length === 0 ? <T size={12.5} tone="muted">No edits yet</T>
                  : <Each of={edits()}>
                    {(edit, i) => (
                      <Reveal delay={staggerDelay(i())}>
                        <Col gap={3}>
                          <Row gap={6}>
                            <Icon name="edit" size={12} tone="fg2" />
                            <T size={12.5} weight={500}>{edit().file}</T>
                            <T size={11} tone="muted">{edit().detail}</T>
                          </Row>
                          <View testID={`dm-rtr-edit-${i()}`} style={{
                            backgroundColor: ui().c.chip,
                            borderRadius: ui().style === "studio" ? ui().r.box : ui().r.inner,
                            paddingHorizontal: ui().style === "studio" ? 12 : 10,
                            paddingVertical: 8,
                            marginTop: 4,
                            marginBottom: 8,
                          }}>
                            <Each of={edit().removed ?? []} key={(line, n) => `x-${n}`}>
                              {(line, n) => (
                                <T mono size={12} color={ui().c.del} testID={`rtr-x-${i()}-${n()}`} style={{
                                  lineHeight: ui().style === "studio" ? 20 : 19.8,
                                  textDecorationLine: "line-through",
                                  textDecorationColor: `${ui().c.del}66`,
                                }}>{line() || "\u00a0"}</T>
                              )}
                            </Each>
                            <Each of={edit().added ?? []} key={(line, n) => `a-${n}`}>
                              {(line, n) => (
                                <T mono size={12} color={ui().c.add} testID={`rtr-a-${i()}-${n()}`} style={{
                                  lineHeight: ui().style === "studio" ? 20 : 19.8,
                                }}>{line() || "\u00a0"}</T>
                              )}
                            </Each>
                          </View>
                        </Col>
                      </Reveal>
                    )}
                  </Each>
              ) : null}
            </Col>
          </Panel>
          <Fold open={done()}>
            <Row gap={8}><Icon name="check" size={11} tone="ok" /><T size={11.5} tone="muted">{summary()}</T><View style={{ flex: 1 }} /><T size={11.5} tone="muted">{sources().length} sources · {edits().length} edits</T></Row>
          </Fold>
        </Col>
      </Fold>
    </Col>
  );
}

/* ================================================================ Step loader */

export type StepLoaderKind = "radar" | "dots" | "ring" | "bars";

export interface StepLoaderStep {
  label: string;
  done: string;
}

const LOADER_STEPS: StepLoaderStep[] = [
  { label: "Reading Figma frames", done: "Read 4 frames" },
  { label: "Matching tokens", done: "Matched 18 tokens" },
  { label: "Writing components", done: "Wrote 3 components" },
  { label: "Checking contrast", done: "Contrast passes" },
];
const LOADERS: StepLoaderKind[] = ["radar", "dots", "ring", "bars"];

function StepGlyph(props: { kind: StepLoaderKind; state: "done" | "running" | "next"; size?: number }) {
  if (props.state === "done") return <Icon name="check" size={12} color={ui().c.okMark} />;
  if (props.state === "next") return <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />;
  if (props.kind === "dots") return <Row gap={3}>{[0, 1, 2, 3].map((d) => <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.accentMark, animationName: reduceMotion() ? undefined : "pulse", animationDuration: 900, animationDelay: d * 150, animationIterationCount: "infinite" }} />)}</Row>;
  if (props.kind === "ring") return <Spinner size={12} color={ui().c.accentMark} />;
  if (props.kind === "bars") return <Row gap={2} align="flex-end">{[5, 10, 7].map((h, d) => <View style={{ width: 3, height: h, borderRadius: 1, backgroundColor: ui().c.accentMark, animationName: reduceMotion() ? undefined : "pulse", animationDuration: 800, animationDelay: d * 120, animationIterationCount: "infinite" }} />)}</Row>;
  return <Radar size={13} color={ui().c.accentMark} />;
}

export interface StepLoaderProps {
  steps?: StepLoaderStep[];
  /** The loaders offered in the chip row. */
  loaders?: StepLoaderKind[];
  defaultLoader?: StepLoaderKind;
  doneLabel?: string;
  defaultOpen?: boolean;
  autoPlay?: boolean;
  onLoaderChange?: (kind: StepLoaderKind, index: number) => void;
  onStepChange?: (index: number) => void;
  onOpenChange?: (open: boolean) => void;
}

/** Named steps with a pill, a segmented track and a fold listing every step. */
export function StepLoader(props: StepLoaderProps = {}) {
  const steps = props.steps ?? LOADER_STEPS;
  const loaders = props.loaders?.length ? props.loaders : LOADERS;
  const current = signal(0);
  const kind = signal(Math.max(0, loaders.indexOf(props.defaultLoader ?? loaders[0])));
  const open = signal(props.defaultOpen ?? false);
  const later = schedule();
  const total = steps.length;
  const done = () => current() >= total;
  const at = () => clamp(current(), 0, Math.max(0, total - 1));
  const activeLoader = () => loaders[clamp(kind(), 0, loaders.length - 1)] ?? "radar";
  const setOpen = (next: boolean) => {
    open.set(next);
    props.onOpenChange?.(next);
  };
  const setLoader = (index: number) => {
    kind.set(index);
    const next = loaders[index];
    if (next) props.onLoaderChange?.(next, index);
  };
  effect(() => {
    if (props.autoPlay === false) return;
    if (reduceMotion()) {
      current.set(total);
      return;
    }
    const c = current();
    if (c <= total) {
      const id = setTimeout(() => {
        current.set(c + 1);
        props.onStepChange?.(c + 1);
      }, c === total ? 3200 : 1900);
      return () => clearTimeout(id);
    }
    later(700, () => {
      current.set(0);
      props.onStepChange?.(0);
    });
  });
  return (
    <Col gap={12} align="center" style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={6} wrap style={{ justifyContent: "center" }}>
        <Each of={loaders}>
          {(label, i) => <Chip size="sm" active={kind() === i()} onPress={() => setLoader(i())} >{label()}</Chip>}
        </Each>
      </Row>
      <Row
        gap={10}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        onPress={() => setOpen(!open())}
        hoverStyle={{ backgroundColor: ui().c.surface }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          height: 40, minWidth: 250, paddingHorizontal: 14, borderRadius: ui().r.pill,
          backgroundColor: ui().c.surface, boxShadow: ui().shadow.card, cursor: "pointer",
          transitionProperty: "background-color, box-shadow", transitionDuration: ui().motion.fast,
        }}
      >
        {done() ? <Icon name="ok" size={13} color={ui().c.okMark} /> : <StepGlyph kind={activeLoader()} state="running" />}
        {done() ? <T size={13.5}>{props.doneLabel ?? "Ready for review"}</T> : <Shimmer style={{ lineHeight: 18 }}>{steps[at()]?.label ?? "No steps"}</Shimmer>}
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{done() ? `${total}/${total}` : `${at() + 1}/${total}`}</T>
        <View style={{ flex: 1 }} />
        <Icon name="chev-d" size={12} tone="muted" style={{ transform: open() ? "rotate(180deg)" : undefined, transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
      </Row>
      <Row gap={3} style={{ width: "100%", maxWidth: 250 }} role="progressbar" accessibilityState={{ checked: false }}>
        <Each of={steps}>
          {(_, i) => (
            <View style={{
              flex: 1, height: 4, borderRadius: 999,
              backgroundColor: i() < current() || done() ? ui().c.accentMark : ui().c.rail,
              transitionProperty: "background-color", transitionDuration: ui().motion.fast,
            }} />
          )}
        </Each>
      </Row>
      <Fold open={open()}>
        <Col gap={8} style={{ paddingLeft: 4, width: "100%", maxWidth: 300 }}>
          <Each of={steps}>
            {(step, i) => {
              const state = done() || i() < current() ? "done" : i() === current() ? "running" : "next";
              return (
                <Row gap={10} ><View style={{ width: 16, alignItems: "center" }}><StepGlyph kind={activeLoader()} state={state} /></View>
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

export type ThinkingVariant = "orbit" | "morph" | "scan" | "stream" | "matrix" | "stack";
const VARIANTS: ThinkingVariant[] = ["orbit", "morph", "scan", "stream", "matrix", "stack"];
const THINK_LINES = ["Thinking", "Reading 3 files", "Searching the docs", "Comparing 2 options", "Drafting the answer"];

function ThinkMark(props: { variant: ThinkingVariant; reduced: boolean }) {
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

export interface ThinkingStatesProps {
  /** The indicators offered in the segmented control. */
  variants?: ThinkingVariant[];
  /** The status lines; with more than one they take turns. */
  lines?: string[];
  defaultVariant?: ThinkingVariant;
  defaultLine?: number;
  autoPlay?: boolean;
  /** The initial seconds shown at the end of the line. */
  seconds?: number;
  showClock?: boolean;
  hint?: string;
  onVariantChange?: (variant: ThinkingVariant, index: number) => void;
  onLineChange?: (line: string, index: number) => void;
}

/** One indicator at a time, with a status line that takes its turns and a
 * seconds counter, as in a chat composer. */
export function ThinkingStates(props: ThinkingStatesProps = {}) {
  const variants = props.variants?.length ? props.variants : VARIANTS;
  const lines = props.lines?.length ? props.lines : THINK_LINES;
  const lastVariant = Math.max(0, variants.length - 1);
  const lastLine = Math.max(0, lines.length - 1);
  const variant = signal(clamp(variants.indexOf(props.defaultVariant ?? variants[0]), 0, lastVariant));
  const line = signal(clamp(props.defaultLine ?? 0, 0, lastLine));
  const seconds = signal(props.seconds ?? 0);
  const typed = signal(0);
  const v = () => variants[clamp(variant(), 0, lastVariant)] ?? "orbit";
  const text = () => lines[clamp(line(), 0, lastLine)] ?? "";
  effect(() => {
    if (props.autoPlay === false || lines.length < 2 || reduceMotion()) return;
    const id = setInterval(() => {
      const next = (line() + 1) % lines.length;
      line.set(next);
      props.onLineChange?.(lines[next], next);
    }, 2600);
    return () => clearInterval(id);
  });
  effect(() => {
    if (props.autoPlay === false || reduceMotion()) return;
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
  const setVariant = (index: number) => {
    variant.set(index);
    const next = variants[index];
    if (next) props.onVariantChange?.(next, index);
  };
  return (
    <Col gap={12} style={{ width: "100%", maxWidth: 430 }}>
      <Segmented options={variants.map((item) => item.charAt(0).toUpperCase() + item.slice(1))} value={clamp(variant(), 0, lastVariant)} onChange={setVariant} />
      <Panel pad={12} elevation="card">
        <Row gap={10}>
          <View style={{ width: 22, alignItems: "center" }}><ThinkMark variant={v()} reduced={reduceMotion()} /></View>
          <Col gap={1} style={{ flex: 1 }} accessibilityLiveRegion="polite">
            <Shimmer style={{ lineHeight: 18 }}>{v() === "stream" ? text().slice(0, clamp(typed(), 0, text().length)) : text()}</Shimmer>
          </Col>
          {props.showClock === false ? null : <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{seconds() % 30}s</T>}
        </Row>
      </Panel>
      <T size={11.5} tone="muted">{props.hint ?? "Six indicators, one status line. The clock restarts with each question."}</T>
    </Col>
  );
}

/* ================================================================ Context meter */

export interface ContextMeterPart {
  key: string;
  name: string;
  /** How much of the context it takes, in `unit`s. */
  value: number;
  color?: string;
  items?: string;
}

const CONTEXT_PARTS: ContextMeterPart[] = [
  { key: "system", name: "System", value: 12, items: "System prompt · 12k" },
  { key: "tools", name: "Tools", value: 8, items: "Tool output · 8k" },
  { key: "files", name: "Files", value: 24, items: "PricingCard.tsx 8.1k · tokens.css 4.1k" },
  { key: "chat", name: "Chat", value: 18, items: "Last 12 turns · 18k" },
];
const CONTEXT_LIMIT = 64;
const CONTEXT_TONES = ["c2", "c3", "c1", "c4"] as const;

export interface ContextMeterProps {
  parts?: ContextMeterPart[];
  /** The whole context window, in `unit`s. */
  limit?: number;
  /** The unit the values are written in; defaults to k. */
  unit?: string;
  /** From this share of the limit the ring turns orange. */
  warnAt?: number;
  /** The part Compact shrinks. */
  compactKey?: string;
  compactAmount?: number;
  title?: string;
  message?: string;
  busyMessage?: string;
  hint?: string;
  compactLabel?: string;
  undoLabel?: string;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onCompact?: () => void;
  onUndo?: () => void;
}

/** A pill with a ring opens the breakdown above it; Compact frees room and
 * turns into Undo. The popover is absolutely placed inside the pill's anchor. */
export function ContextMeter(props: ContextMeterProps = {}) {
  const parts = props.parts ?? CONTEXT_PARTS;
  const limit = props.limit ?? CONTEXT_LIMIT;
  const unit = props.unit ?? "k";
  const warnAt = props.warnAt ?? 0.85;
  const compactKey = props.compactKey ?? "files";
  const compactAmount = props.compactAmount ?? 12;
  const open = signal(props.defaultOpen ?? false);
  const busy = signal(false);
  const compacted = signal(false);
  const hover = signal<string | null>(null);
  const later = schedule();
  const partValue = (part: ContextMeterPart) => (compacted() && part.key === compactKey ? Math.max(0, part.value - compactAmount) : part.value);
  const used = () => parts.reduce((n, part) => n + partValue(part), 0);
  const share = () => used() / limit;
  const warn = () => share() >= warnAt;
  const partColor = (part: ContextMeterPart, index: number) => part.color ?? ui().c[CONTEXT_TONES[index % CONTEXT_TONES.length]];
  const setOpen = (next: boolean) => {
    open.set(next);
    props.onOpenChange?.(next);
  };
  const compact = () => {
    if (busy() || compacted()) return;
    busy.set(true);
    later(900, () => {
      busy.set(false);
      compacted.set(true);
      props.onCompact?.();
    });
  };
  const undo = () => {
    if (busy() || !compacted()) return;
    compacted.set(false);
    props.onUndo?.();
  };
  const escape = (e: { key: string; repeat: boolean }) => {
    if (e.key === "Escape" && !e.repeat && open()) setOpen(false);
  };
  return (
    <View style={{ position: "relative", alignSelf: "flex-start", width: 380, maxWidth: "100%" }} onKeyDown={escape} focusable>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        accessibilityLabel={`Context, ${Math.round(share() * 100)} percent used`}
        onPress={() => setOpen(!open())}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          height: 40, paddingHorizontal: 12, borderRadius: ui().r.pill,
          backgroundColor: ui().c.surface, boxShadow: ui().shadow.card, cursor: "pointer",
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
        }}
      >
        <View style={{
          width: 20, height: 20, borderRadius: 999, borderWidth: 3,
          borderColor: warn() ? ui().c.warnMark : ui().c.accentMark,
          alignItems: "center", justifyContent: "center",
          transitionProperty: "border-color", transitionDuration: ui().motion.fast,
        }}>
          <View style={{
            width: 6, height: 6, borderRadius: 999,
            backgroundColor: warn() ? ui().c.warnMark : ui().c.accentMark,
            transitionProperty: "background-color", transitionDuration: ui().motion.fast,
          }} />
        </View>
        <T size={13} weight={500}>{Math.round(share() * 100)}% of context used</T>
        <View style={{ flex: 1 }} />
        <Icon name="chev-d" size={12} tone="muted" style={{ transform: open() ? undefined : "rotate(180deg)", transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
      </Row>
      <Fold
        open={open()}
        style={{
          position: "absolute", bottom: 48, left: 0, width: 380, maxWidth: "100%", zIndex: 40,
          padding: 14, borderRadius: ui().r.card, backgroundColor: ui().c.raised, boxShadow: ui().shadow.pop,
        }}
      >
        <Col gap={0}>
          <Row>
            <T size={12} tone="muted" caps>{props.title ?? "In context"}</T>
            <View style={{ flex: 1 }} />
            <T size={12} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{used()}{unit} of {limit}{unit} tokens</T>
          </Row>
          <Row gap={1} style={{ height: 10, marginTop: 10, borderRadius: 999, overflow: "hidden" }}>
            <Each of={parts}>
              {(part, i) => (
                <View onMouseEnter={() => hover.set(part().key)}
                onMouseLeave={() => hover.set(null)}
                style={{ width: `${(partValue(part()) / limit) * 100}%`, height: 10, backgroundColor: partColor(part(), i()) }} />
              )}
            </Each>
            <View style={{ flex: 1, height: 10, backgroundColor: ui().c.rail }} />
          </Row>
          <Col gap={2} style={{ marginTop: 10 }}>
            <Each of={parts}>
              {(part, i) => (
                <Row gap={6} tooltip={part().items} onMouseEnter={() => hover.set(part().key)} onMouseLeave={() => hover.set(null)} style={{ paddingVertical: 3 }} ><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: partColor(part(), i()) }} />
                <T size={11.5} tone={hover() === part().key ? "fg" : "muted"} style={{ flex: 1, transitionProperty: "color", transitionDuration: ui().motion.fast }}>{part().name}</T>
                <T size={11.5} tone={hover() === part().key ? "fg" : "muted"} style={{ fontVariant: ["tabular-nums"], transitionProperty: "color", transitionDuration: ui().motion.fast }}>{partValue(part())}{unit}</T></Row>
              )}
            </Each>
          </Col>
          <Divider style={{ marginVertical: 10 }} />
          <Row gap={8} align="center">
            {busy()
              ? <Shimmer style={{ lineHeight: 18 }}>{props.busyMessage ?? "Summarising older turns"}</Shimmer>
              : compacted()
                ? <Row gap={6}><Icon name="ok" size={12} tone="ok" /><T size={11.5} tone="ok">{props.message ?? `Freed ${compactAmount}${unit} tokens · 9 decisions kept`}</T></Row>
                : warn()
                  ? <Row gap={6}><Icon name="warn" size={12} tone="warn" /><T size={11.5} tone="muted">{props.hint ?? `${limit - used()}${unit} free`}</T></Row>
                  : <T size={11.5} tone="muted">{props.hint ?? `${limit - used()}${unit} free`}</T>}
            <View style={{ flex: 1 }} />
            {busy() ? <Row gap={6}><Spinner size={12} /><T size={11.5} tone="muted">Compacting…</T></Row>
              : <Pill size="sm" variant={warn() && !compacted() ? "warn" : "line"} onPress={compacted() ? undo : compact}>{compacted() ? props.undoLabel ?? "Undo" : props.compactLabel ?? "Compact"}</Pill>}
          </Row>
        </Col>
      </Fold>
    </View>
  );
}

/* ================================================================ Run cost */

export type RunCostStatus = "idle" | "running" | "stopped" | "paused" | "spent";
const COST_BUDGET = 2000;
const COST_CAP = 90;

export interface RunCostProps {
  budget?: number;
  capAt?: number;
  initialUsed?: number;
  initialInput?: number;
  initialOutput?: number;
  initialTools?: number;
  initialStatus?: RunCostStatus;
  defaultCapOn?: boolean;
  autoPlay?: boolean;
  title?: string;
  hint?: string;
  statusLabels?: Partial<Record<RunCostStatus, string>>;
  actionLabels?: Partial<Record<RunCostStatus, string>>;
  onStatusChange?: (status: RunCostStatus) => void;
  onCapChange?: (on: boolean) => void;
  onAction?: (status: RunCostStatus) => void;
}

/** Credits used against a budget, with a cap the agent pauses at and a
 * breakdown of what the spend bought. */
export function RunCost(props: RunCostProps = {}) {
  const budget = props.budget ?? COST_BUDGET;
  const capAt = props.capAt ?? COST_CAP;
  const status = signal<RunCostStatus>(props.initialStatus ?? "idle");
  const capOn = signal(props.defaultCapOn ?? true);
  const used = signal(props.initialUsed ?? 42);
  const input = signal(props.initialInput ?? 5180);
  const output = signal(props.initialOutput ?? 1240);
  const tools = signal(props.initialTools ?? 7);
  const touched = signal(false);
  const limit = () => (capOn() ? budget * (capAt / 100) : budget);
  const paused = () => status() === "paused" || status() === "spent";
  const labels: Record<RunCostStatus, string> = {
    idle: "Idle", running: "Running", stopped: "Stopped",
    paused: `Paused at ${capAt}%`, spent: "Budget used",
  };
  const label = () => props.statusLabels?.[status()] ?? labels[status()];
  const actions: Record<RunCostStatus, string> = {
    idle: "Start run", running: "Stop", stopped: "Resume",
    paused: "Raise cap", spent: "Start over",
  };
  const actionLabel = () => props.actionLabels?.[status()] ?? actions[status()];
  const setStatus = (next: RunCostStatus) => {
    status.set(next);
    props.onStatusChange?.(next);
  };
  effect(() => {
    if (props.autoPlay === false || status() !== "idle" || touched()) return;
    const id = setTimeout(() => { if (!touched()) setStatus("running"); }, 1500);
    return () => clearTimeout(id);
  });
  effect(() => {
    if (status() !== "running" || reduceMotion()) return;
    const id = setInterval(() => {
      const next = Math.min(budget, used() + 16);
      used.set(next);
      input.set(input() + 180);
      output.set(output() + 60);
      if (tools() < 12 && next % 5 === 0) tools.update((n) => n + 1);
      if (next >= limit()) setStatus(capOn() ? "paused" : "spent");
    }, 90);
    return () => clearInterval(id);
  });
  const act = () => {
    touched.set(true);
    let next: RunCostStatus;
    if (status() === "running") next = "stopped";
    else if (status() === "paused") {
      capOn.set(false);
      props.onCapChange?.(false);
      next = "running";
    } else if (status() === "spent") {
      used.set(0);
      input.set(0);
      output.set(0);
      tools.set(0);
      next = "running";
    } else next = "running";
    setStatus(next);
    props.onAction?.(next);
  };
  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 430 }}>
      <Col gap={12}>
        <Row>
          <Col gap={2}>
            <T size={11} weight={500} tone="muted" caps>{props.title ?? "Credits used"}</T>
            <Row gap={6} align="baseline">
              <T size={22} weight={500} style={{ letterSpacing: -0.4, fontVariant: ["tabular-nums"] }}>{Math.round(used()).toLocaleString("en-US")}</T>
              <T size={12} tone="muted">of {budget.toLocaleString("en-US")}</T>
            </Row>
          </Col>
          <View style={{ flex: 1 }} />
          <Tag tone={status() === "paused" || status() === "spent" ? "warn" : status() === "running" ? "b" : "neutral"}>{label()}</Tag>
        </Row>
        <View style={{ height: 8, borderRadius: 999, backgroundColor: ui().c.rail, overflow: "hidden" }} role="progressbar" accessibilityState={{ checked: false }} tooltip="The agent pauses here">
          <View style={{
            height: 8, borderRadius: 999, width: `${clamp((used() / budget) * 100, 0, 100)}%`,
            backgroundColor: paused() ? ui().c.warnMark : ui().c.accentMark,
            transitionProperty: "background-color", transitionDuration: ui().motion.fast,
          }} />
        </View>
        <View style={{ position: "relative", height: 10 }}>
          <View style={{
            position: "absolute", left: `${capAt}%`, top: 0, width: 1, height: 10,
            backgroundColor: capOn() ? ui().c.warnMark : ui().c.rail,
            transitionProperty: "background-color", transitionDuration: ui().motion.fast,
          }} />
        </View>
        <Row gap={16} wrap>
          <Col gap={1}><T size={11.5} tone="muted">Input tokens</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{input().toLocaleString("en-US")}</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Output tokens</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{output().toLocaleString("en-US")}</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Tool calls</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>{tools()}</T></Col>
        </Row>
        <Divider />
        <Row gap={10}>
          <Switch checked={capOn()} onChange={(v) => { capOn.set(v); props.onCapChange?.(v); }} label={`Pause at ${capAt} percent`} />
          <T size={11.5} tone="muted">Pause at {capAt}%</T>
          <View style={{ flex: 1 }} />
          <Pill size="sm" variant={status() === "running" || status() === "stopped" ? "line" : "primary"} onPress={act}>{actionLabel()}</Pill>
        </Row>
        <T size={11.5} tone="muted">{paused() ? "The cap pauses the run. Raise it to finish." : props.hint ?? "Live spend, updated as the run goes."}</T>
      </Col>
    </Panel>
  );
}

/* ================================================================ Toast */

const TOAST_LINES = ["Queued", "Reading the brief", "Writing 6 slides", "Adding charts", "Adding charts"];
const TOAST_STEPS = ["Reading the brief", "Outlining 12 slides", "Drafting the slides", "Adding the charts"];

export interface ToastProps {
  title?: string;
  doneTitle?: string;
  /** The status line under the title, one per step. */
  lines?: string[];
  /** The steps listed when the toast is opened. */
  steps?: string[];
  doneMeta?: string;
  initialStep?: number;
  autoPlay?: boolean;
  defaultStepsOpen?: boolean;
  showLabel?: string;
  onDismiss?: () => void;
  onStop?: () => void;
  onOpen?: () => void;
  onUndo?: () => void;
  onShow?: () => void;
  onStepsOpenChange?: (open: boolean) => void;
}

/** One background job in one toast, from work to done. Close ends it; the
 * steps open inside and the job can be stopped while it runs. */
export function Toast(props: ToastProps = {}) {
  const lines = props.lines ?? TOAST_LINES;
  const steps = props.steps ?? TOAST_STEPS;
  const total = steps.length;
  const step = signal(clamp(props.initialStep ?? 1, 0, total));
  const dead = signal(false);
  const stepsOpen = signal(props.defaultStepsOpen ?? false);
  const working = () => step() < total;
  effect(() => {
    if (dead() || props.autoPlay === false) return;
    if (reduceMotion()) {
      step.set(total);
      return;
    }
    const id = setInterval(() => step.update((n) => (n >= total ? 0 : n + 1)), 1700);
    return () => clearInterval(id);
  });
  const close = () => {
    dead.set(true);
    props.onDismiss?.();
  };
  const stop = () => {
    dead.set(true);
    props.onStop?.();
  };
  const setStepsOpen = (next: boolean) => {
    stepsOpen.set(next);
    props.onStepsOpenChange?.(next);
  };
  const show = () => {
    dead.set(false);
    step.set(0);
    props.onShow?.();
  };
  const line = () => lines[clamp(step(), 0, Math.max(0, lines.length - 1))] ?? "";
  return (
    <If
      when={!dead()}
      else={<Pill variant="line" size="sm" icon="spark" onPress={show}>{props.showLabel ?? "Show toast"}</Pill>}
    >
      <Reveal style={{ width: "100%", alignItems: "center" }}>
        <Panel pad={14} elevation="toast" style={{ width: "100%", maxWidth: 390 }} focusable accessibilityLiveRegion="polite" onKeyDown={(e) => { if (e.key === "Escape" && !e.repeat) close(); }}>
        <Col gap={10}>
          <Row gap={10}>
            <View style={{
              width: 28, height: 28, borderRadius: ui().r.inner,
              backgroundColor: working() ? ui().c.accentBg : ui().c.okBg,
              alignItems: "center", justifyContent: "center",
              transitionProperty: "background-color", transitionDuration: ui().motion.fast,
            }}>
              <Icon name={working() ? "spark" : "ok"} size={15} tone={working() ? "accentFg" : "ok"} />
            </View>
            <Col gap={1} style={{ flex: 1 }}>
              <T size={13} weight={500}>{working() ? props.title ?? "Making slides" : props.doneTitle ?? "Slides ready"}</T>
              <T size={11.5} tone="muted">{working() ? line() : props.doneMeta ?? "12 slides · ready to open"}</T>
            </Col>
            {working() ? <IconButton icon="stop" size={24} label="Stop the job" onPress={stop} /> : null}
            <IconButton icon="x" size={24} label="Dismiss" onPress={close} />
          </Row>
          <Row gap={6}>
            <Row
              gap={6}
              role="button"
              focusable
              accessibilityState={{ expanded: stepsOpen() }}
              onPress={() => setStepsOpen(!stepsOpen())}
              hoverStyle={{ backgroundColor: ui().c.row }}
              focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
              style={{
                borderRadius: ui().r.xs, paddingHorizontal: 2, cursor: "pointer",
                transitionProperty: "background-color", transitionDuration: ui().motion.fast,
              }}
            >
              <Icon name="chev-d" size={11} tone="muted" style={{ transform: stepsOpen() ? "rotate(180deg)" : undefined, transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
              <T size={11.5} tone="muted">{stepsOpen() ? "Hide steps" : `${total} steps`}</T>
            </Row>
            <View style={{ flex: 1 }} />
            <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{working() ? `Step ${clamp(step() + 1, 1, total)} of ${total}` : "Done"}</T>
          </Row>
          <Fold open={stepsOpen()}>
            <Col gap={5}>
              <Each of={steps}>
                {(label, i) => <Row gap={7} >{i() < step() ? <Icon name="check" size={11} tone="ok" /> : i() === step() ? <Spinner size={10} /> : <Icon name="circle" size={11} tone="muted" />}<T size={11.5} tone={i() <= step() ? "fg2" : "muted"}>{label()}</T></Row>}
              </Each>
            </Col>
          </Fold>
          {working() ? null : (
            <Row gap={8} style={{ paddingTop: 2 }}>
              <Pill size="sm" variant="line" onPress={() => { props.onUndo?.(); close(); }}>Undo</Pill>
              <Pill size="sm" variant="primary" onPress={() => { props.onOpen?.(); close(); }}>Open</Pill>
            </Row>
          )}
        </Col>
        </Panel>
      </Reveal>
    </If>
  );
}

/* ================================================================ Toast stack */

export interface ToastStackItem {
  title: string;
  meta: string;
  tone: "ok" | "bad" | "warn";
  icon: IconName;
}

const TOAST_ITEMS: ToastStackItem[] = [
  { title: "Draft ready", meta: "The answer is in the editor", tone: "ok", icon: "ok" },
  { title: "Upload failed", meta: "brand-guide.pdf · retry", tone: "bad", icon: "alert" },
  { title: "Making slides", meta: "4 of 6 slides", tone: "warn", icon: "warn" },
];

export interface ToastStackProps {
  /** The toasts, oldest first; the last one sits in front. */
  notifications?: ToastStackItem[];
  /** Keeps the deck fanned out; false fans only under the pointer or focus. */
  defaultExpanded?: boolean;
  showLabel?: string;
  hint?: string;
  expandedHint?: string;
  onDismiss?: (item: ToastStackItem, index: number) => void;
  onShow?: () => void;
}

/** Notifications in a deck that fans out on hover or focus, each dismissible. */
export function ToastStack(props: ToastStackProps = {}) {
  const notifications = props.notifications ?? TOAST_ITEMS;
  const expanded = signal(props.defaultExpanded ?? false);
  const leaving = signal<number[]>([]);
  const dismissed = signal<number[]>([]);
  const later = schedule();
  const dismiss = (index: number) => {
    if (leaving().includes(index) || dismissed().includes(index)) return;
    const item = notifications[index];
    leaving.set([...leaving(), index]);
    later(ui().motion.exit + 40, () => {
      if (!dismissed().includes(index)) dismissed.set([...dismissed(), index]);
      leaving.set(leaving().filter((n) => n !== index));
      if (item) props.onDismiss?.(item, index);
    });
  };
  const show = () => {
    dismissed.set([]);
    leaving.set([]);
    expanded.set(props.defaultExpanded ?? false);
    props.onShow?.();
  };
  const count = notifications.length;
  return (
    <If
      when={dismissed().length < notifications.length}
      else={<Pill size="sm" variant="line" icon="bell" onPress={show}>{props.showLabel ?? "Show stack"}</Pill>}
    >
    <Col
      gap={8}
      role="region"
      focusable
      onMouseEnter={() => expanded.set(true)}
      onMouseLeave={() => expanded.set(props.defaultExpanded ?? false)}
      onFocus={() => expanded.set(true)}
      onBlur={() => expanded.set(props.defaultExpanded ?? false)}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || e.repeat) return;
        const next = notifications.findIndex((_, i) => !dismissed().includes(i));
        if (next !== -1) dismiss(next);
      }}
      style={{ width: "100%", maxWidth: 380, minHeight: 190, justifyContent: "flex-end" }}
    >
      <Each of={notifications}>
        {(toast, i) => {
          const back = count - 1 - i();
          return (
            <If when={!dismissed().includes(i())}>
              <Reveal delay={staggerDelay(i())} ><Panel
                pad={12}
                elevation="toast"
                style={{
                  transform: [{ translateY: -back * (expanded() ? 58 : 9) }],
                  scale: leaving().includes(i()) ? 0.92 : expanded() ? 1 : 1 - back * 0.05,
                  transformOrigin: "top center",
                  filter: leaving().includes(i()) ? `blur(${ui().motion.blurIn}px)` : "none",
                  opacity: leaving().includes(i()) ? 0 : expanded() || back === 0 ? 1 : 0.55,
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
          );
        }}
      </Each>
      <T size={11.5} tone="muted" align="center">{expanded() ? props.expandedHint ?? "Release to stack" : props.hint ?? "Hover or focus the stack"}</T>
    </Col>
    </If>
  );
}

/* ================================================================ Parallel agents */

export type ParallelAgentStatus = "queued" | "working" | "paused" | "done";

export interface ParallelAgentLane {
  key: string;
  name: string;
  initials: string;
  color?: "b" | "l" | "r" | "k" | "m" | "t" | "y" | "p";
  /** The agent's mark; falls back to its initials when omitted. */
  icon?: IconName;
  task: string;
  handoff?: string;
  log?: string[];
}

const LANES: ParallelAgentLane[] = [
  { key: "scout", name: "Scout", initials: "SC", color: "b", icon: "search", task: "Reading the pricing page", handoff: "to Writer", log: ["Opened 4 frames", "Found the plan table"] },
  { key: "writer", name: "Writer", initials: "WR", color: "l", icon: "palette", task: "Drafting the comparison", handoff: "to Checker", log: ["Outlined 3 sections", "Drafted 600 words"] },
  { key: "checker", name: "Checker", initials: "CH", color: "m", icon: "eye", task: "Verifying 3 claims", handoff: "", log: ["Checked 2 of 3 claims"] },
];
const LANE_FILL: Record<string, string> = {
  b: "#126fe6", l: "#7314fa", r: "#e11d48", k: "#171717", m: "#27cf86", t: "#28c9d8", y: "#e9ac1a", p: "#fda154",
};
const laneFill = (color?: string) => (color && LANE_FILL[color]) || ui().c.pb;
const LANE_STEPS = 3;
const INITIAL_PROGRESS = [70, 45, 25];

export interface ParallelAgentsProps {
  agents?: ParallelAgentLane[];
  /** How many steps each lane's track is cut into. */
  steps?: number;
  initialProgress?: number[];
  defaultPaused?: boolean;
  /** Keys of the lanes that start open. */
  defaultOpen?: string[];
  autoPlay?: boolean;
  title?: string;
  footer?: string;
  finishedFooter?: string;
  pausedFooter?: string;
  onPausedChange?: (paused: boolean) => void;
  onExpandedChange?: (keys: string[]) => void;
}

/** Agents in their own lanes, with status, a stepped track and hand-offs. */
export function ParallelAgents(props: ParallelAgentsProps = {}) {
  const agents = props.agents ?? LANES;
  const laneSteps = Math.max(1, props.steps ?? LANE_STEPS);
  const stepSlots = Array.from({ length: laneSteps }, (_, i) => i);
  const initial = props.initialProgress ?? agents.map((_, i) => INITIAL_PROGRESS[i] ?? 0);
  const elapsed = signal(0);
  const progress = signal(agents.map((_, i) => clamp(initial[i] ?? 0, 0, 100)));
  const paused = signal(props.defaultPaused ?? props.autoPlay === false);
  const open = signal<string[]>(props.defaultOpen ?? []);
  const finished = () => progress().every((p) => p >= 100);
  const statusOf = (i: number): ParallelAgentStatus => {
    if ((progress()[i] ?? 0) >= 100) return "done";
    return paused() ? "paused" : "working";
  };
  effect(() => {
    if (props.autoPlay === false || paused() || finished() || reduceMotion()) return;
    const id = setInterval(() => {
      elapsed.update((n) => n + 1);
      progress.update((xs) => xs.map((p, i) => Math.min(100, p + ([0.8, 0.6, 0.4][i] ?? 0.5))));
    }, 900);
    return () => clearInterval(id);
  });
  const togglePause = () => {
    if (finished()) return;
    const next = !paused();
    paused.set(next);
    props.onPausedChange?.(next);
  };
  const toggleLane = (key: string) => {
    const next = open().includes(key) ? open().filter((item) => item !== key) : [...open(), key];
    open.set(next);
    props.onExpandedChange?.(next);
  };
  const handoffs = agents.filter((lane) => (lane.handoff ?? "").length > 0).length;
  const doneSteps = () => progress().reduce((n, p) => n + Math.min(laneSteps, Math.floor(p / (100 / laneSteps))), 0);
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <Icon name={finished() ? "ok" : "users"} size={14} tone={finished() ? "ok" : "fg2"} />
        <T size={11} weight={500} tone="muted" caps>
          {props.title ?? (finished() ? `All ${agents.length} agents finished` : paused() ? "All agents paused" : `${agents.length} agents · parallel`)}
        </T>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{clock(elapsed())} · {doneSteps()}/{agents.length * laneSteps} steps</T>
        <Pill size="sm" variant="line" icon={paused() ? "play" : "pause"} onPress={togglePause} disabled={finished()}>{paused() ? "Resume" : "Pause all"}</Pill>
      </Row>
      <Col gap={8} style={{ position: "relative" }}>
        <Each of={agents}>
          {(lane, i) => {
            const status = statusOf(i());
            const p = clamp(progress()[i()] ?? 0, 0, 100);
            return (
              <Reveal delay={staggerDelay(i())}>
                <Panel pad={11} elevation="card" ><Row gap={10}>
                  <Row
                    gap={6}
                    role="button"
                    focusable
                    accessibilityState={{ expanded: open().includes(lane().key) }}
                    onPress={() => toggleLane(lane().key)}
                    hoverStyle={{ backgroundColor: ui().c.row }}
                    focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
                    style={{
                      flex: 1, minWidth: 0, cursor: "pointer", borderRadius: ui().r.inner,
                      transitionProperty: "background-color", transitionDuration: ui().motion.fast,
                    }}
                  >
                    {lane().icon
                      ? <View style={{ width: 26, height: 26, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: laneFill(lane().color), flexShrink: 0 }}><Icon name={lane().icon!} size={13} color={inkOn(laneFill(lane().color))} /></View>
                      : <Avatar initials={lane().initials} color={lane().color} size={26} />}
                    <Col gap={4} style={{ flex: 1 }}>
                      <Row gap={6}>
                        <T size={12.5} weight={500}>{lane().name}</T>
                        {status === "working" ? <Shimmer style={{ lineHeight: 17 }}>{lane().task}</Shimmer> : <T size={11.5} tone="muted">{lane().task}</T>}
                      </Row>
                      <Row gap={3}>
                        <Each of={stepSlots}>
                          {(part) => {
                            const stepStart = part() * (100 / laneSteps);
                            const fill = clamp((p - stepStart) / (100 / laneSteps) * 100, 0, 100);
                            return <View style={{ flex: 1, height: 4, borderRadius: 999, backgroundColor: ui().c.rail, overflow: "hidden" }} ><View style={{ width: `${fill}%`, height: 4, backgroundColor: ui().c.accentMark }} /></View>;
                          }}
                        </Each>
                      </Row>
                    </Col>
                  </Row>
                  {status === "done" ? <Tag tone="ok"><Icon name="check" size={10} tone="ok" />Done</Tag>
                    : status === "paused" ? <Tag tone="warn">Paused</Tag>
                    : <Tag tone="b"><Spinner size={10} />Working</Tag>}
                </Row>
                <Fold open={open().includes(lane().key)}>
                  <Col gap={3} style={{ paddingTop: 8 }}>
                    <Each of={lane().log ?? []}>
                      {(entry) => <Row gap={6} ><Icon name="check" size={10} tone="muted" /><T size={11.5} tone="muted" style={{ flex: 1 }}>{entry()}</T></Row>}
                    </Each>
                  </Col>
                </Fold>
                {lane().handoff && status !== "done" ? <T size={10.5} tone="accentFg" style={{ paddingLeft: 36, paddingTop: 4 }}>{lane().handoff}</T> : null}</Panel>
              </Reveal>
            );
          }}
        </Each>
      </Col>
      {finished()
        ? <Row gap={4} accessibilityLiveRegion="polite"><Icon name="check" size={11} tone="ok" /><T size={11.5} tone="muted">{props.finishedFooter ?? `Done in ${clock(elapsed())} · ${handoffs} hand-offs`}</T></Row>
        : <T size={11.5} tone="muted" accessibilityLiveRegion="polite">
            {paused()
              ? props.pausedFooter ?? `Paused at ${clock(elapsed())}`
              : props.footer ?? (agents[0] && agents[1] ? `${agents[0].name} handed the brief to ${agents[1].name}` : "Agents work in parallel")}
          </T>}
    </Col>
  );
}

/* ================================================================ Delegation tree */

export type DelegationStatus = "queued" | "running" | "waiting" | "done" | "failed";

export interface DelegationNode {
  id: string;
  parent: string | null;
  name: string;
  task: string;
  status: DelegationStatus;
  cost: number;
  tokens: number;
  /** The agent's mark, shown beside its name. */
  icon?: IconName;
}

const TREE_NODES: DelegationNode[] = [
  { id: "root", parent: null, name: "Orchestrator", task: "Plan the launch brief", status: "running", cost: 0.84, tokens: 4200, icon: "spark" },
  { id: "research", parent: "root", name: "Research", task: "Market scan · 6 sources", status: "done", cost: 0.22, tokens: 1800, icon: "globe" },
  { id: "web", parent: "research", name: "Web search", task: "12 queries", status: "done", cost: 0.08, tokens: 900, icon: "search" },
  { id: "writing", parent: "root", name: "Writing", task: "First draft · 900 words", status: "running", cost: 0.41, tokens: 2100, icon: "edit" },
  { id: "editor", parent: "writing", name: "Editor", task: "Tighten the intro", status: "waiting", cost: 0.09, tokens: 600, icon: "file-text" },
  { id: "review", parent: "root", name: "Review", task: "Check the numbers", status: "queued", cost: 0.04, tokens: 0, icon: "eye" },
];
const childrenOf = (nodes: DelegationNode[], id: string | null) => nodes.filter((n) => n.parent === id);
const branchCost = (nodes: DelegationNode[], id: string): number => {
  const node = nodes.find((n) => n.id === id);
  if (!node) return 0;
  return node.cost + childrenOf(nodes, id).reduce((sum, child) => sum + branchCost(nodes, child.id), 0);
};
const branchTokens = (nodes: DelegationNode[], id: string): number => {
  const node = nodes.find((n) => n.id === id);
  if (!node) return 0;
  return node.tokens + childrenOf(nodes, id).reduce((sum, child) => sum + branchTokens(nodes, child.id), 0);
};

export interface DelegationTreeProps {
  nodes?: DelegationNode[];
  title?: string;
  statusLabel?: string;
  handoffLabel?: string;
  initialElapsed?: number;
  defaultCollapsed?: string[];
  defaultSelected?: string | null;
  autoPlay?: boolean;
  formatCost?: (dollars: number) => string;
  formatTokens?: (tokens: number) => string;
  onSelect?: (node: DelegationNode | null) => void;
  onCollapsedChange?: (ids: string[]) => void;
}

function DelegationClock(props: {
  elapsed: () => number;
  total: number;
  formatCost: (dollars: number) => string;
}) {
  return (
    <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
      {props.formatCost(props.total)} total · {clock(props.elapsed())}
    </T>
  );
}

function DelegationSummary(props: {
  nodes: DelegationNode[];
  root: DelegationNode;
  selected: () => string | null;
  formatCost: (dollars: number) => string;
  formatTokens: (tokens: number) => string;
}) {
  const chosen = () => props.nodes.find((n) => n.id === props.selected()) ?? props.root;
  const kids = () => childrenOf(props.nodes, chosen().id);
  return (
    <T size={11} tone="muted">
      {chosen().name} · own {props.formatCost(chosen().cost)}{kids().length ? ` · ${kids().length} ${kids().length === 1 ? "step" : "steps"} ${props.formatCost(branchCost(props.nodes, chosen().id) - chosen().cost)}` : ""}
      {` · ${props.formatTokens(branchTokens(props.nodes, chosen().id))} tokens`}
    </T>
  );
}

function DelegationBranch(props: {
  node: DelegationNode;
  nodes: DelegationNode[];
  level: number;
  selected: () => string | null;
  onPick: (node: DelegationNode | null) => void;
  onToggle: (id: string, open: boolean) => void;
  collapsedSet: Set<string>;
  visible: () => DelegationNode[];
  formatCost: (dollars: number) => string;
  initiallyOpen: boolean;
}) {
  const open = signal(props.initiallyOpen);
  const isSelected = computed(() => props.selected() === props.node.id);
  const kids = childrenOf(props.nodes, props.node.id);
  const shut = () => !open();
  const toggle = () => {
    const next = !open();
    open.set(next);
    props.onToggle(props.node.id, next);
  };
  return (
    <Col gap={2}>
      <Row
        gap={8}
        role="treeitem"
        focusable
        accessibilityState={{ expanded: kids.length ? !shut() : undefined, selected: isSelected() }}
        accessibilityLabel={`${props.node.name}, ${props.node.status}, ${props.node.task}, ${props.formatCost(branchCost(props.nodes, props.node.id))}`}
        onPress={() => props.onPick(props.node)}
        onKeyDown={(e) => {
          if (e.repeat) return;
          const visible = props.visible();
          const i = visible.findIndex((n) => n.id === props.node.id);
          if (e.key === "ArrowRight" && kids.length && shut()) {
            toggle();
            props.onPick(props.node);
          } else if (e.key === "ArrowLeft" && kids.length && !shut()) {
            toggle();
            props.onPick(props.node);
          } else if (e.key === "ArrowDown") {
            const next = visible[clamp(i + 1, 0, visible.length - 1)];
            if (next) props.onPick(next);
          } else if (e.key === "ArrowUp") {
            const prev = visible[clamp(i - 1, 0, visible.length - 1)];
            if (prev) props.onPick(prev);
          }
        }}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          paddingVertical: 5, paddingLeft: props.level * 16, borderRadius: ui().r.xs,
          backgroundColor: isSelected() ? ui().c.sel : undefined, cursor: "pointer",
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
        }}
      >
        <View style={{ width: 18, alignItems: "center" }}>
          {kids.length ? <IconButton icon={shut() ? "chev-r" : "chev-d"} size={20} label={shut() ? `Open ${props.node.name}` : `Fold ${props.node.name}`} onPress={toggle} />
            : props.node.status === "done" ? <Icon name="check" size={12} tone="ok" />
            : props.node.status === "running" ? <Spinner size={11} />
            : props.node.status === "waiting" ? <View style={{ width: 8, height: 8, borderRadius: 999, borderWidth: 1.5, borderColor: ui().c.warnMark }} />
            : props.node.status === "failed" ? <Icon name="x" size={12} tone="bad" />
            : <View style={{ width: 6, height: 6, borderRadius: 999, borderWidth: 1, borderColor: ui().c.faint }} />}
        </View>
        {props.node.icon ? <View style={{ width: 22, height: 22, borderRadius: ui().r.inner, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name={props.node.icon} size={12} tone="fg2" /></View> : null}
        <Col gap={1} style={{ flex: 1 }}>
          <T size={12.5} weight={props.level === 0 ? 500 : 400}>{props.node.name}</T>
          <T size={11} tone="muted">{props.node.task}</T>
        </Col>
        <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{props.formatCost(branchCost(props.nodes, props.node.id))}</T>
      </Row>
      <Fold open={kids.length > 0 && !shut()}>
        <Col style={{ paddingLeft: 6, borderLeftWidth: 1, borderColor: ui().c.line }}>
          <Each of={kids} key={(child) => child.id}>
            {(child) => (
              <DelegationBranch
                node={child()}
                nodes={props.nodes}
                level={props.level + 1}
                selected={props.selected}
                onPick={props.onPick}
                onToggle={props.onToggle}
                collapsedSet={props.collapsedSet}
                visible={props.visible}
                formatCost={props.formatCost}
                initiallyOpen={!props.collapsedSet.has(child().id)}
              />
            )}
          </Each>
        </Col>
      </Fold>
    </Col>
  );
}

/** An orchestrator and its agents, with costs rolled up per branch and rows
 * that fold, select and take arrow keys. */
export function DelegationTree(props: DelegationTreeProps = {}) {
  const nodes = props.nodes ?? TREE_NODES;
  const root = nodes.find((n) => n.parent === null) ?? nodes[0];
  const initialSelected = props.defaultSelected !== undefined
    ? props.defaultSelected
    : nodes.some((n) => n.id === "writing")
      ? "writing"
      : nodes.find((n) => n.status === "running")?.id ?? root?.id ?? null;
  const collapsedSet = new Set<string>(props.defaultCollapsed ?? []);
  const selected = signal<string | null>(nodes.some((n) => n.id === initialSelected) ? initialSelected : root?.id ?? null);
  const elapsed = signal(props.initialElapsed ?? 94);
  const formatCost = props.formatCost ?? money;
  const formatTokens = props.formatTokens ?? ((tokens: number) => tokens.toLocaleString("en-US"));
  effect(() => {
    if (props.autoPlay === false || reduceMotion()) return;
    const id = setInterval(() => elapsed.update((n) => n + 1), 1000);
    return () => clearInterval(id);
  });
  const total = nodes.reduce((n, node) => n + node.cost, 0);
  const waiting = nodes.some((n) => n.status === "waiting");
  const onToggle = (id: string, nextOpen: boolean) => {
    if (nextOpen) collapsedSet.delete(id);
    else collapsedSet.add(id);
    props.onCollapsedChange?.([...collapsedSet]);
  };
  const pick = (node: DelegationNode | null) => {
    selected.set(node?.id ?? null);
    props.onSelect?.(node);
  };
  const visible = () => {
    const out: DelegationNode[] = [];
    const walk = (node: DelegationNode) => {
      out.push(node);
      if (!collapsedSet.has(node.id)) childrenOf(nodes, node.id).forEach(walk);
    };
    if (root) walk(root);
    return out;
  };
  if (!root) {
    return (
      <Panel pad={14} style={{ width: "100%", maxWidth: 440 }} role="tree" accessibilityLabel="Agents">
        <T size={12} tone="muted">No agents yet.</T>
      </Panel>
    );
  }
  return (
    <Panel pad={14} style={{ width: "100%", maxWidth: 440 }} role="tree" accessibilityLabel="Agents">
      <Col gap={6}>
        <Row style={{ marginBottom: 6 }}>
          <T size={11} weight={500} tone="muted" caps>{props.title ?? "Delegation"}</T>
          <View style={{ flex: 1 }} />
          <DelegationClock elapsed={elapsed} total={total} formatCost={formatCost} />
        </Row>
        <Row gap={8}><Tag tone={waiting ? "warn" : "b"}>{props.statusLabel ?? (waiting ? "Needs you" : "3 running")}</Tag><T size={11.5} tone="muted">{props.handoffLabel ?? "1 hand-off"}</T></Row>
        <DelegationBranch
          node={root}
          nodes={nodes}
          level={0}
          selected={selected}
          onPick={pick}
          onToggle={onToggle}
          collapsedSet={collapsedSet}
          visible={visible}
          formatCost={formatCost}
          initiallyOpen={!collapsedSet.has(root.id)}
        />
        <Divider />
        <DelegationSummary nodes={nodes} root={root} selected={selected} formatCost={formatCost} formatTokens={formatTokens} />
      </Col>
    </Panel>
  );
}

/* ================================================================ Approval queue */

export type ApprovalGroup = "needs" | "running" | "done";

export interface ApprovalRow {
  id: string;
  title: string;
  agent: string;
  group: ApprovalGroup;
  detail: string;
  failed?: boolean;
  ended?: string;
}

const QUEUE_START: ApprovalRow[] = [
  { id: "pricing", title: "Pricing page rewrite", agent: "Orchestrator", group: "needs", detail: "Needs you · 2 min" },
  { id: "scan", title: "Weekly market scan", agent: "Research", group: "running", detail: "Running · 4 of 6" },
  { id: "board", title: "Q3 board notes", agent: "Writer", group: "needs", detail: "Failed · retry", failed: true },
];
const QUEUE_GROUPS: { key: ApprovalGroup; label: string }[] = [
  { key: "needs", label: "Needs you" },
  { key: "running", label: "Running" },
  { key: "done", label: "Done" },
];

export interface ApprovalQueueProps {
  rows?: ApprovalRow[];
  groups?: { key: ApprovalGroup; label: string }[];
  title?: string;
  footer?: string;
  /** How long a row stays in flight before it lands in Done. */
  actionDelay?: number;
  onAction?: (row: ApprovalRow, action: "approve" | "retry") => void;
  onChange?: (rows: ApprovalRow[]) => void;
}

/** Runs that need you, are running or are done, in their own groups. An
 * action moves a row on once; a row already in flight cannot be pressed again. */
export function ApprovalQueue(props: ApprovalQueueProps = {}) {
  const groups = props.groups ?? QUEUE_GROUPS;
  const rows = signal<ApprovalRow[]>(props.rows ?? QUEUE_START);
  const inFlight = signal<string[]>([]);
  const later = schedule();
  const needs = () => rows().filter((r) => r.group === "needs");
  const move = (id: string) => {
    if (inFlight().includes(id)) return;
    const row = rows().find((r) => r.id === id);
    if (!row || row.group !== "needs") return;
    props.onAction?.(row, row.failed ? "retry" : "approve");
    inFlight.set([...inFlight(), id]);
    const started = rows().map((r) => r.id === id ? { ...r, group: "running" as const, detail: "Running · just started" } : r);
    rows.set(started);
    props.onChange?.(started);
    later(props.actionDelay ?? 2200, () => {
      const finished = rows().map((r) => r.id === id ? { ...r, group: "done" as const, detail: "12s ago", ended: "Done" } : r);
      rows.set(finished);
      props.onChange?.(finished);
      inFlight.set(inFlight().filter((n) => n !== id));
    });
  };
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 430 }}>
      <Row>
        <View style={{ width: 24, height: 24, borderRadius: ui().r.inner, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center" }}><Icon name="mail" size={13} tone="fg2" /></View>
        <T size={11} weight={500} tone="muted" caps>{props.title ?? "Approval queue"}</T>
        <View style={{ flex: 1 }} />
        <Tag tone="warn">{needs().length} needs you</Tag>
      </Row>
      <Each of={groups}>
        {(group) => {
          const items = rows().filter((r) => r.group === group().key);
          if (!items.length) return null;
          return (
            <Col gap={6} ><Row gap={6}><T size={11} weight={500} tone="muted">{group().label}</T><T size={10.5} tone="muted">{items.length}</T></Row>
            <Each of={items}>
              {(row) => (
                <Reveal>
                  <Panel pad={11} elevation="card" ><Row gap={10}>
                    <Avatar initials={row().agent.slice(0, 2).toUpperCase()} color="b" size={24} />
                    <Col gap={1} style={{ flex: 1 }}>
                      <T size={12.5} weight={500}>{row().title}</T>
                      <T size={11} tone={row().failed ? "warn" : "muted"}>{row().detail}</T>
                    </Col>
                    {row().group === "needs" ? (
                      <Pill size="sm" variant={row().failed ? "line" : "primary"} icon={row().failed ? "refresh" : undefined} disabled={inFlight().includes(row().id)} onPress={() => move(row().id)}>{row().failed ? "Retry" : "Approve"}</Pill>
                    ) : row().group === "running" ? (
                      <Row gap={6}><Spinner size={11} /><T size={11.5} tone="muted">0:04</T></Row>
                    ) : (
                      <Row gap={5}><Icon name="ok" size={12} tone="ok" /><T size={11.5} tone="muted">{row().ended}</T></Row>
                    )}
                  </Row></Panel>
                </Reveal>
              )}
            </Each></Col>
          );
        }}
      </Each>
      <T size={11.5} tone="muted">{props.footer ?? "Approve or retry a run to send it on its way."}</T>
    </Col>
  );
}

/* ================================================================ Trace view */

export type TraceSpanKind = "model" | "tool" | "app";

export interface TraceSpan {
  name: string;
  kind: TraceSpanKind;
  start: number;
  ms: number;
  tokens: string;
  detail: string;
  input: string;
  output: string;
  slow?: boolean;
}

const TRACE_SPANS: TraceSpan[] = [
  { name: "Agent run", kind: "model", start: 0, ms: 1240, tokens: "18.2k", detail: "The whole run, from the prompt to the answer.", input: "Update the pricing page", output: "4 files changed" },
  { name: "Model · plan", kind: "model", start: 4, ms: 268, tokens: "2.1k", detail: "Read the request and planned 4 steps.", input: "The task and 2 files", output: "A 4-step plan" },
  { name: "Tool · fetch_page", kind: "tool", start: 29, ms: 2342, tokens: "1.4k", detail: "The page fetch ran long and turned amber.", input: "GET /pricing", output: "8.4 kB", slow: true },
  { name: "Model · answer", kind: "model", start: 60, ms: 446, tokens: "14.7k", detail: "Wrote the answer with 3 citations.", input: "Plan and 5 sources", output: "Final answer" },
];
const KIND_TONE: Record<TraceSpanKind, "b" | "l" | "m"> = { model: "l", tool: "m", app: "b" };
const TRACE_COLOR: Record<TraceSpanKind, "c2" | "c6" | "c4"> = { model: "c2", tool: "c6", app: "c4" };
const KIND_LABEL: Record<TraceSpanKind, string> = { model: "LLM", tool: "Tool", app: "App" };
const KIND_ICON: Record<TraceSpanKind, IconName> = { model: "spark", tool: "term", app: "cpu" };

export interface TraceViewProps {
  spans?: TraceSpan[];
  title?: string;
  meta?: string;
  defaultSelected?: number | null;
  kindLabels?: Partial<Record<TraceSpanKind, string>>;
  onSelect?: (index: number | null, span: TraceSpan | null) => void;
}

/** A waterfall of spans on one axis, each opening to its input, output and
 * timings. Pressing the open row again closes it; Escape closes the detail. */
export function TraceView(props: TraceViewProps = {}) {
  const spans = props.spans ?? TRACE_SPANS;
  const first = spans.length > 1 ? 1 : 0;
  const initial = props.defaultSelected === undefined ? first : props.defaultSelected;
  const selected = signal<number | null>(initial !== null && initial >= 0 && initial < spans.length ? initial : null);
  const active = () => {
    const i = selected();
    return i !== null && i >= 0 && i < spans.length ? spans[i] : null;
  };
  const select = (next: number | null) => {
    selected.set(next);
    props.onSelect?.(next, next !== null ? spans[next] ?? null : null);
  };
  const toggle = (i: number) => select(selected() === i ? null : clamp(i, 0, Math.max(0, spans.length - 1)));
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <View style={{ width: 24, height: 24, borderRadius: ui().r.inner, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center" }}><Icon name="cpu" size={13} tone="fg2" /></View>
        <T size={11} weight={500} tone="muted" caps>{props.title ?? "Trace · 1.24s"}</T>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">{props.meta ?? "18.2k tokens · 1 slow"}</T>
      </Row>
      <Row gap={10} wrap>
        <Each of={["model", "tool", "app"] as TraceSpanKind[]}>
          {(kind) => (
            <Row gap={5}>
              <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c[TRACE_COLOR[kind()]] }} />
              <T size={11} tone="muted">{props.kindLabels?.[kind()] ?? KIND_LABEL[kind()]} {spans.filter((span) => span.kind === kind()).length}</T>
            </Row>
          )}
        </Each>
      </Row>
      <Panel pad={12} elevation="card" focusable onKeyDown={(e) => {
        if (e.repeat || !spans.length) return;
        const i = selected();
        if (e.key === "Escape") select(null);
        else if (e.key === "ArrowDown") select(clamp((i ?? -1) + 1, 0, spans.length - 1));
        else if (e.key === "ArrowUp") select(clamp((i ?? spans.length) - 1, 0, spans.length - 1));
        else if (e.key === "Home") select(0);
        else if (e.key === "End") select(spans.length - 1);
      }}>
        <Col gap={6}>
          <Row><T size={10} tone="muted" style={{ width: 96 }}>Span</T><View style={{ flex: 1 }} /><T size={10} tone="muted" style={{ width: 46, textAlign: "right" }}>Time</T></Row>
          <Each of={spans}>
            {(span, i) => (
              <Row gap={8}
              role="button"
              focusable
              accessibilityState={{ expanded: selected() === i() }}
              accessibilityLabel={`${span().name}, ${span().ms} milliseconds, ${span().tokens} tokens`}
              onPress={() => toggle(i())}
              hoverStyle={{ backgroundColor: ui().c.row }}
              focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
              style={{
                cursor: "pointer", borderRadius: ui().r.xs,
                opacity: selected() !== null && selected() !== i() ? 0.72 : 1,
                transitionProperty: "background-color, opacity", transitionDuration: ui().motion.fast,
              }} ><Row gap={5} style={{ width: 96 }}><Icon name={KIND_ICON[span().kind]} size={12} tone={selected() === i() ? "fg2" : "muted"} /><T size={11.5} tone={selected() === i() ? "fg" : "muted"} style={{ flex: 1 }} numberOfLines={1}>{span().name}</T></Row>
              <View style={{ flex: 1, height: 16, backgroundColor: ui().c.wash, borderRadius: 3, justifyContent: "center" }}>
                <View style={{
                  marginLeft: `${span().start}%`, width: `${clamp(span().ms / 25, 8, 100)}%`,
                  height: 9, borderRadius: 3,
                  backgroundColor: span().slow ? ui().c.warnMark : ui().c.c2,
                  opacity: selected() === i() ? 1 : 0.72,
                  transform: [{ scaleY: selected() === i() ? 1.33 : 1 }],
                  transitionProperty: "transform, background-color, opacity",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.easeSpring,
                }} />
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
                <Icon name={KIND_ICON[active()!.kind]} size={13} tone="fg2" />
                <Tag tone={KIND_TONE[active()!.kind]}>{active()!.kind}</Tag>
                <T size={12} weight={500} style={{ flex: 1 }}>{active()!.name}</T>
                {active()!.slow ? <Tag tone="warn">slow</Tag> : null}
                <IconButton icon="x" size={20} label="Close span details" onPress={() => select(null)} />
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

export type SearchPageStatus = "read" | "skimmed" | "paywall" | "reading";

export interface SearchPage {
  title: string;
  domain: string;
  status: SearchPageStatus;
  cite?: number;
}

export interface SearchQuery {
  query: string;
  results: number;
  time: string;
  rewritten?: boolean;
  pages: SearchPage[];
}

const SEARCHES: SearchQuery[] = [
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
const PAGE_LABEL: Record<SearchPageStatus, string> = { read: "Read", skimmed: "Skimmed", paywall: "Skipped: paywall", reading: "Reading" };

export interface WebSearchProps {
  searches?: SearchQuery[];
  answerCitations?: number[];
  defaultOpen?: boolean;
  defaultOpenQueries?: number[];
  doneLabel?: string;
  emptyText?: string;
  answerLabel?: string;
  statusLabels?: Partial<Record<SearchPageStatus, string>>;
  onOpenChange?: (open: boolean) => void;
  onQueryToggle?: (index: number, open: boolean) => void;
  onCitePress?: (cite: number) => void;
  onPagePress?: (page: SearchPage, query: SearchQuery) => void;
}

/** The agent's searches as a trail: what it asked, what came back, what it
 * read or skipped, and the answer with its citations. */
export function WebSearch(props: WebSearchProps = {}) {
  const searches = props.searches ?? SEARCHES;
  const citations = props.answerCitations ?? [1, 3, 4];
  const open = signal(props.defaultOpen ?? true);
  const qOpen = signal<number[]>(props.defaultOpenQueries ?? (searches.length > 1 ? [1] : searches.length ? [0] : []));
  const hot = signal<number | null>(null);
  const read = searches.flatMap((s) => s.pages).filter((p) => p.status === "read" || p.status === "skimmed").length;
  const domains = [...new Set(searches.flatMap((s) => s.pages).map((p) => p.domain))];
  const setOpen = (next: boolean) => {
    open.set(next);
    props.onOpenChange?.(next);
  };
  const toggleSearch = (i: number) => {
    const next = qOpen().includes(i) ? qOpen().filter((n) => n !== i) : [...qOpen(), i];
    qOpen.set(next);
    props.onQueryToggle?.(i, next.includes(i));
  };
  const citeTone = (n: number) => hot() === n;
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        accessibilityState={{ expanded: open() }}
        onPress={() => setOpen(!open())}
        hoverStyle={{ backgroundColor: ui().c.row }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        style={{
          borderRadius: ui().r.inner, paddingHorizontal: 4, paddingVertical: 3, cursor: "pointer",
          transitionProperty: "background-color", transitionDuration: ui().motion.fast,
        }}
      >
        <Icon name="chev-d" size={12} tone="muted" style={{ transform: open() ? undefined : "rotate(-90deg)", transitionProperty: "transform", transitionDuration: ui().motion.fast, transitionTimingFunction: ui().motion.ease }} />
        <Icon name="globe" size={14} tone="muted" />
        <T size={12.5} tone="fg2" style={{ flex: 1 }}>{searches.length} searches, {read} pages read</T>
        <Each of={domains.slice(0, 4)}>{(domain) => <View style={{ width: 17, height: 17, borderRadius: 999, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center" }} ><T size={9} weight={500}>{domain().charAt(0).toUpperCase()}</T></View>}</Each>
        <Tag tone="ok">{props.doneLabel ?? "done"}</Tag>
      </Row>
      <Fold open={open()}>
        <Col gap={8}>
          <Each of={searches}>
            {(search, i) => (
              <Reveal delay={staggerDelay(i())}><Panel pad={11} elevation="card" ><Col gap={7}>
                <Row gap={7}>
                  <Icon name="search" size={12} tone="muted" />
                  <T size={12.5} weight={500} style={{ flex: 1 }}>{search().query}</T>
                  <T size={11} tone={search().results ? "muted" : "warn"}>{search().results ? `${search().results} results` : "No results"}</T>
                  <T size={10.5} tone="muted">{search().time}</T>
                  <IconButton icon={qOpen().includes(i()) ? "chev-d" : "chev-r"} size={20} label={`Toggle results for ${search().query}`} onPress={() => toggleSearch(i())} />
                </Row>
                {search().rewritten ? <Row gap={5}><Icon name="refresh" size={11} tone="muted" /><T size={11} tone="muted">Asked again in other words</T></Row> : null}
                <Fold open={qOpen().includes(i())}>
                  <Col gap={5} style={{ paddingLeft: 16 }}>
                    {!search().pages.length ? <T size={11.5} tone="muted">{props.emptyText ?? "No results · try a different query"}</T> : null}
                    <Each of={search().pages}>
                      {(page) => (
                        <Row
                          gap={6}
                          role={props.onPagePress ? "button" : undefined}
                          focusable={!!props.onPagePress}
                          onPress={props.onPagePress ? () => props.onPagePress?.(page(), search()) : undefined}
                          onMouseEnter={() => page().cite && hot.set(page().cite!)}
                          onMouseLeave={() => hot.set(null)}
                          onFocus={() => page().cite && hot.set(page().cite!)}
                          onBlur={() => hot.set(null)}
                          style={{
                            borderRadius: ui().r.xs,
                            backgroundColor: page().cite && citeTone(page().cite!) ? ui().c.sel : undefined,
                            cursor: props.onPagePress ? "pointer" : undefined,
                            transitionProperty: "background-color", transitionDuration: ui().motion.fast,
                          }}
                        >
                          <View style={{ width: 18, height: 18, borderRadius: 5, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center", flexShrink: 0 }}><T size={9.5} weight={500} tone={page().status === "paywall" ? "faint" : "fg2"}>{page().domain.charAt(0).toUpperCase()}</T></View>
                          <T size={11.5} tone={page().status === "paywall" ? "muted" : "accentFg"} style={{ flex: 1 }}>{page().title}</T>
                          <T size={10.5} tone={page().status === "paywall" ? "warn" : "muted"}>{props.statusLabels?.[page().status] ?? PAGE_LABEL[page().status]}</T>
                          {page().cite ? <Tag tone="b" style={{ opacity: citeTone(page().cite!) ? 1 : 0.7, transitionProperty: "opacity", transitionDuration: ui().motion.fast }}>[{page().cite}]</Tag> : null}
                        </Row>
                      )}
                    </Each>
                  </Col>
                </Fold>
              </Col></Panel></Reveal>
            )}
          </Each>
        </Col>
      </Fold>
      <Row gap={6} wrap>
        <T size={11.5} tone="muted">{props.answerLabel ?? "Answer cites"}</T>
        <Each of={citations}>
          {(n) => (
            <View role="button"
            focusable
            onPress={() => props.onCitePress?.(n())}
            onMouseEnter={() => hot.set(n())}
            onMouseLeave={() => hot.set(null)}
            onFocus={() => hot.set(n())}
            onBlur={() => hot.set(null)}
            hoverStyle={{ opacity: 1 }}
            style={{
              opacity: citeTone(n()) ? 1 : 0.7,
              cursor: props.onCitePress ? "pointer" : undefined,
              transitionProperty: "opacity", transitionDuration: ui().motion.fast,
            }} ><Tag tone={citeTone(n()) ? "ok" : "b"}>[{n()}]</Tag></View>
          )}
        </Each>
      </Row>
    </Col>
  );
}

/* ================================================================ Run timeline */

export type TimelineKind = "model" | "tool" | "app";

export interface AgentRunStep {
  label: string;
  kind: TimelineKind;
  start: number;
  duration: number;
  cost: number;
  /** The step's own mark; falls back to its kind's mark when omitted. */
  icon?: IconName;
}

const TIMELINE_STEPS: AgentRunStep[] = [
  { label: "Plan the change", kind: "model", start: 0, duration: 8, cost: 0.03, icon: "brain" },
  { label: "Read 6 files", kind: "tool", start: 6, duration: 12, cost: 0.02, icon: "file-text" },
  { label: "Search docs", kind: "app", start: 10, duration: 14, cost: 0.05, icon: "search" },
  { label: "Write the fix", kind: "model", start: 22, duration: 18, cost: 0.21, icon: "edit" },
  { label: "Check the result", kind: "tool", start: 36, duration: 10, cost: 0.03, icon: "term" },
];
const KIND_COLOR: Record<TimelineKind, "c2" | "c6" | "c4"> = { model: "c2", tool: "c6", app: "c4" };
const KIND_NAME: Record<TimelineKind, string> = { model: "Model", tool: "Tools", app: "Apps" };
const TIMELINE_ICON: Record<TimelineKind, IconName> = { model: "brain", tool: "term", app: "cpu" };

export interface AgentRunTimelineProps {
  steps?: AgentRunStep[];
  title?: string;
  /** The seconds the axis covers; defaults to the end of the last step. */
  duration?: number;
  /** Labels on the axis, in seconds. */
  ticks?: number[];
  initialTime?: number;
  autoPlay?: boolean;
  kindLabels?: Partial<Record<TimelineKind, string>>;
  onPlayChange?: (playing: boolean) => void;
  onStepHover?: (step: AgentRunStep, index: number) => void;
  onStepLeave?: () => void;
}

/** A Gantt view of every model and tool step with a playhead that sweeps the
 * run. Hovering a bar gives its time and cost; the footer counts as it goes. */
export function AgentRunTimeline(props: AgentRunTimelineProps = {}) {
  const steps = props.steps ?? TIMELINE_STEPS;
  const end = props.duration ?? Math.max(0, ...steps.map((step) => step.start + step.duration));
  const axis = end || 1;
  const ticks = props.ticks ?? [0, Math.floor(end / 3), Math.floor((2 * end) / 3), Math.max(0, Math.ceil(end) - 1)];
  const t = signal(props.initialTime ?? 0);
  const playing = signal(props.autoPlay !== false);
  const hover = signal<number | null>(null);
  effect(() => {
    if (!playing() || reduceMotion()) {
      if (reduceMotion()) t.set(end);
      return;
    }
    const id = setInterval(() => t.update((n) => Math.min(end, n + 0.2)), 60);
    return () => clearInterval(id);
  });
  const done = () => t() >= end;
  const ran = (step: AgentRunStep) => clamp(Math.min(step.duration, t() - step.start), 0, step.duration);
  const cost = () => steps.reduce((n, step) => n + step.cost * (step.duration > 0 ? ran(step) / step.duration : 0), 0);
  const setPlaying = (next: boolean) => {
    playing.set(next);
    props.onPlayChange?.(next);
  };
  const setHover = (index: number | null) => {
    hover.set(index);
    const step = index === null ? undefined : steps[index];
    if (step && index !== null) props.onStepHover?.(step, index);
    else props.onStepLeave?.();
  };
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <View style={{ width: 24, height: 24, borderRadius: ui().r.inner, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center" }}><Icon name="bolt" size={13} tone="fg2" /></View>
        <T size={11} weight={500} tone="muted" caps>{props.title ?? "Agent run"} · {end}s</T>
        <View style={{ flex: 1 }} />
        {done() ? <Tag tone="ok"><Icon name="check" size={10} tone="ok" />Done</Tag> : playing() ? <Tag tone="b"><Spinner size={10} />Running</Tag> : <Tag tone="warn">Paused</Tag>}
        <Pill size="sm" variant="line" icon={playing() ? "pause" : "play"} onPress={() => { if (!done()) setPlaying(!playing()); }} disabled={done()}>{playing() ? "Pause" : "Resume"}</Pill>
      </Row>
      <Row gap={12} wrap>
        <Each of={["model", "tool", "app"] as TimelineKind[]}>
          {(kind) => <Row gap={5} ><View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c[KIND_COLOR[kind()]] }} /><T size={11} tone="muted">{props.kindLabels?.[kind()] ?? KIND_NAME[kind()]}</T></Row>}
        </Each>
      </Row>
      <Panel pad={12} elevation="card">
        <Col gap={5}>
          <Row style={{ height: 14 }}>
            <Each of={ticks}>{(s) => <T size={10} tone="muted" style={{ width: `${s() === ticks[ticks.length - 1] ? 10 : 25}%` }} >{s()}s</T>}</Each>
          </Row>
          <View style={{ height: 1, backgroundColor: ui().c.line }} />
          <Col gap={5} style={{ paddingTop: 4 }}>
            <Each of={steps}>
              {(step, i) => {
                const width = (ran(step()) / axis) * 100;
                const left = (step().start / axis) * 100;
                return (
                  <Row gap={8}
                  onMouseEnter={() => setHover(i())}
                  onMouseLeave={() => setHover(null)} ><Row gap={5} style={{ width: 96 }}><View style={{ width: 20, height: 20, borderRadius: ui().r.inner, backgroundColor: ui().c.chip, alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Icon name={step().icon ?? TIMELINE_ICON[step().kind]} size={11} tone="fg2" /></View><T size={11.5} tone={hover() === i() ? "fg" : "muted"} style={{ flex: 1 }} numberOfLines={1}>{step().label}</T></Row>
                  <View style={{ flex: 1, height: 12, backgroundColor: ui().c.wash, borderRadius: 2 }}>
                    <View style={{
                      marginLeft: `${left}%`, width: `${width}%`, height: 12, borderRadius: 2,
                      backgroundColor: ui().c[KIND_COLOR[step().kind]],
                      opacity: hover() === null || hover() === i() ? 1 : 0.42,
                      transitionProperty: "opacity, background-color", transitionDuration: ui().motion.fast,
                    }} />
                  </View>
                  <T size={10.5} tone="muted" style={{ width: 48, textAlign: "right", fontVariant: ["tabular-nums"] }}>{hover() === i() ? `${step().cost.toFixed(2)}` : `${ran(step()).toFixed(1)}s`}</T></Row>
                );
              }}
            </Each>
          </Col>
        </Col>
      </Panel>
      <Row gap={16} wrap>
        <Row gap={4}><Icon name="clock" size={11} tone="muted" /><T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{Math.min(t(), end).toFixed(1)}s total</T></Row>
        <Row gap={4}><Icon name="dollar" size={11} tone="muted" /><T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{money(cost())} cost</T></Row>
        <Row gap={4}><Icon name="layers" size={11} tone="muted" /><T size={11.5} tone="muted">{steps.length} steps</T></Row>
      </Row>
      <T size={11.5} tone="muted">
        {hover() !== null && steps[clamp(hover()!, 0, Math.max(0, steps.length - 1))]
          ? `${steps[clamp(hover()!, 0, Math.max(0, steps.length - 1))].label} · ${money(steps[clamp(hover()!, 0, Math.max(0, steps.length - 1))].cost)}`
          : done() ? "Run finished · hover a bar for its cost" : "Hover a bar for its time and cost"}
      </T>
    </Col>
  );
}
