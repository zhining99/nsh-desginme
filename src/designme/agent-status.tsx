import { View, effect, signal, reduceMotion, type JSX } from "nsh";
import {
  Avatar,
  Chip,
  Col,
  Divider,
  Icon,
  IconButton,
  Kbd,
  LiveDot,
  Panel,
  Pill,
  ProgressBar,
  Row,
  SectionLabel,
  Shimmer,
  Spinner,
  T,
  Tag,
} from "../primitives";
import { ui } from "../theme";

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

function StateGlyph(props: { state: StatusPillState }) {
  if (props.state === "thinking") return <Spinner size={12} duration={1600} />;
  if (props.state === "reading") {
    return (
      <View style={{ width: 13, height: 13, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", width: 13, height: 13, borderRadius: 999, borderWidth: 1.3, borderColor: ui().c.fg, borderRightColor: "transparent", animationName: "spin", animationDuration: 900, animationIterationCount: "infinite" }} />
        <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.fg }} />
      </View>
    );
  }
  if (props.state === "working") return <Spinner size={12} />;
  if (props.state === "waiting") return <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.warnMark }} />;
  if (props.state === "done") return <Icon name="check" size={13} color={ui().c.okMark} />;
  return <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.faint }} />;
}

export function StatusPill(props: StatusPillProps) {
  const { state = "idle", progress = 0, variant = "pill" } = props;
  const live = LIVE_STATES.includes(state);
  const bar = variant === "bar";
  return (
    <Panel
      pad={0}
      elevation="card"
      radius={bar ? ui().r.card : ui().r.pill}
      style={{ minWidth: bar ? 300 : undefined, alignSelf: "flex-start", overflow: "hidden" }}
    >
      <Row
        gap={9}
        style={{ paddingLeft: bar ? 16 : 14, paddingRight: bar ? 16 : 6, paddingVertical: bar ? 12 : 0, height: bar ? undefined : 40, minHeight: bar ? 40 : undefined }}
      >
        <StateGlyph state={state} />
        {live ? <Shimmer style={{ lineHeight: 18 }}>{props.label}</Shimmer> : <T size={13.5} tone={state === "idle" ? "fg2" : "fg"} style={{ lineHeight: 18 }}>{props.label}</T>}
        {props.file ? (
          <Row gap={5} style={{ height: 24, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: ui().c.surface, boxShadow: `inset 0 0 0 1px ${ui().c.line}`, flexShrink: 0 }}>
            {props.file.type ? <T size={9.5} weight={500} color={ui().c.ts} caps>{props.file.type}</T> : null}
            <T size={12.5}>{props.file.name}</T>
          </Row>
        ) : null}
        {props.meta ? <T size={12.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{props.meta}</T> : null}
        <View style={{ flex: 1 }} />
        {props.action ? <Pill size="sm" variant="primary" onPress={props.action.onClick}>{props.action.label}</Pill> : null}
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
  type Frame = { state: StatusPillState; label: string; meta?: string; file?: { name: string; type?: string }; action?: { label: string; onClick: () => void } };
  const states: Frame[] = [
    { state: "thinking", label: "Thinking", meta: "2 of 4" },
    { state: "reading", label: "Reading", file: { name: "PricingCard.tsx", type: "tsx" } },
    { state: "working", label: "Applying the discount", meta: "60%" },
    { state: "waiting", label: "Waiting for you", action: { label: "Review", onClick: () => {} } },
    { state: "done", label: "Discount applied", meta: "4 files" },
  ];
  const step = signal(0);
  effect(() => {
    if (reduceMotion()) return;
    const id = setInterval(() => step.update((n) => (n + 1) % states.length), 2400);
    return () => clearInterval(id);
  });
  return (
    <Col gap={14} align="center">
      <StatusPill {...states[step()]} />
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

export function Thinking(props: { open?: boolean }) {
  const open = signal(props.open ?? true);
  const rows = signal(2);
  effect(() => {
    const id = setInterval(() => rows.update((n) => (n >= 4 ? 0 : n + 1)), 1400);
    return () => clearInterval(id);
  });
  const lines = [
    "Reading the checkout flow",
    "Found the total in calculateTotal",
    "The discount applies after tax",
    "Editing PricingCard.tsx",
  ];
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row
        gap={8}
        role="button"
        focusable
        onPress={() => open.set(!open())}
        style={{ cursor: "pointer" }}
      >
        <Icon name={open() ? "chevron-down" : "chevron-right"} size={13} tone="muted" />
        <T size={13} tone="fg2">Thought for 4.2s</T>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">{open() ? "Hide" : "Show"}</T>
      </Row>
      {open() ? (
        <Col gap={0} style={{ paddingLeft: 3 }}>
          <Each of={lines}>
            {(line, i) => (
              <Row gap={9} style={{ minHeight: 26 }}>
                <View style={{ width: 14, alignItems: "center", paddingTop: 4 }}>
                  {i() < rows() ? <LiveDot color={ui().c.accentMark} size={5} /> : i() === rows() ? <Spinner size={10} /> : <Icon name="check" size={11} tone="muted" />}
                </View>
                <T size={12.5} tone={i() <= rows() ? "fg2" : "muted"} style={{ flex: 1 }}>{line()}</T>
              </Row>
            )}
          </Each>
        </Col>
      ) : null}
    </Col>
  );
}

/* ================================================================ Reasoning trail */

export function ReasoningTrail() {
  const tab = signal(0);
  const tabs = ["Plan", "Notes", "Sources", "Edits"];
  const content = [
    ["Read the pricing table", "Check the discount rules", "Update the total in checkout", "Run the tests"],
    ["Tax is applied before the discount.", "The 10% code only covers annual plans.", "Refunds keep the original tax."],
    ["pricing.md · internal", "discounts.spec.ts · repo", "checkout.tsx · repo"],
    ["checkout.tsx +18 −6", "PricingCard.tsx +4 −2", "discounts.spec.ts +22"],
  ];
  return (
    <Col gap={12} style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={4}>
        <Each of={tabs}>
          {(label, i) => (
            <View
              role="button"
              onPress={() => tab.set(i())}
              style={{ paddingHorizontal: 10, height: 28, borderRadius: ui().r.pill, backgroundColor: tab() === i() ? ui().c.surface : "transparent", boxShadow: tab() === i() ? `inset 0 0 0 1px ${ui().c.line}` : undefined, justifyContent: "center", cursor: "pointer" }}
            >
              <T size={12} tone={tab() === i() ? "fg" : "muted"}>{label()}</T>
            </View>
          )}
        </Each>
      </Row>
      <Panel pad={12} elevation="card">
        <Col gap={7}>
          <Each of={content[tab()]}>
            {(line, i) => (
              <Row gap={8}>
                <T size={11} tone="muted" mono style={{ width: 16 }}>{String(i() + 1).padStart(2, "0")}</T>
                <T size={12.5} tone={tab() === 2 ? "accentFg" : "fg2"} style={{ flex: 1 }}>{line()}</T>
              </Row>
            )}
          </Each>
        </Col>
      </Panel>
    </Col>
  );
}

/* ================================================================ Step loader */

export function StepLoader() {
  const step = signal(1);
  const kind = signal(0);
  const steps = ["Searching sources", "Reading 4 pages", "Drafting the answer"];
  effect(() => {
    const id = setInterval(() => step.update((n) => (n + 1) % 3), 2200);
    return () => clearInterval(id);
  });
  const loader = (i: number) => {
    if (i === 0) return (
      <View style={{ width: 13, height: 13, alignItems: "center", justifyContent: "center" }}>
        <View style={{ position: "absolute", width: 13, height: 13, borderRadius: 999, borderWidth: 1.3, borderColor: ui().c.accentMark, borderRightColor: "transparent", animationName: "spin", animationDuration: 1000, animationIterationCount: "infinite" }} />
        <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.accentMark }} />
      </View>
    );
    if (i === 1) return (
      <Row gap={3}>
        {[0, 1, 2].map((d) => (
          <View style={{ width: 4, height: 4, borderRadius: 999, backgroundColor: ui().c.accentMark, animationName: "pulse", animationDuration: 900, animationDelay: d * 150, animationIterationCount: "infinite" }} />
        ))}
      </Row>
    );
    if (i === 2) return <Spinner size={12} color={ui().c.accentMark} />;
    return (
      <Row gap={2} align="flex-end">
        {[5, 10, 7].map((h, d) => (
          <View style={{ width: 3, height: h, borderRadius: 1, backgroundColor: ui().c.accentMark, animationName: "pulse", animationDuration: 800, animationDelay: d * 120, animationIterationCount: "infinite" }} />
        ))}
      </Row>
    );
  };
  return (
    <Col gap={14} style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={6}>
        {["Radar", "Dots", "Ring", "Bars"].map((label, i) => (
          <Chip size="sm" active={kind() === i} onPress={() => kind.set(i)}>{label}</Chip>
        ))}
      </Row>
      <Col gap={10}>
        <Each of={steps}>
          {(label, i) => (
            <Row gap={10}>
              <View style={{ width: 16, alignItems: "center" }}>
                {i() < step() ? <Icon name="check" size={13} tone="ok" /> : i() === step() ? loader(kind()) : <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.faint }} />}
              </View>
              <T size={13} tone={i() <= step() ? "fg" : "muted"} style={{ flex: 1 }}>{label()}</T>
              {i() === step() ? <T size={11.5} tone="muted">now</T> : i() < step() ? <T size={11.5} tone="muted">done</T> : null}
            </Row>
          )}
        </Each>
      </Col>
      <Col gap={6}>
        <ProgressBar value={((step() + 1) / 3) * 100} height={4} />
        <T size={11.5} tone="muted">Step {step() + 1} of 3</T>
      </Col>
    </Col>
  );
}

/* ================================================================ Thinking states */

export function ThinkingStates() {
  const rows: { mark: JSX.Element; label: string; status: string }[] = [
    { mark: <Spinner size={13} />, label: "Reading", status: "Reading 4 pages" },
    { mark: <Icon name="search" size={13} tone="fg" />, label: "Searching", status: "3 results so far" },
    { mark: <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: ui().c.accentMark, animationName: "pulse", animationDuration: 1400, animationIterationCount: "infinite" }} />, label: "Thinking", status: "Working through it" },
    { mark: <Row gap={2}>{[0, 1, 2].map((d) => <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: ui().c.fg, animationName: "pulse", animationDuration: 900, animationDelay: d * 140, animationIterationCount: "infinite" }} />)}</Row>, label: "Building", status: "Writing the file" },
    { mark: <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: ui().c.warnMark }} />, label: "Waiting", status: "Needs your input" },
    { mark: <Icon name="check" size={13} tone="ok" />, label: "Done", status: "Finished in 12s" },
  ];
  return (
    <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 8, width: "100%", maxWidth: 430 }}>
      <Each of={rows}>
        {(row) => (
          <Panel pad={10} elevation="card" style={{ width: "48%", flexGrow: 1, minWidth: 180 }}>
            <Row gap={9}>
              <View style={{ width: 18, alignItems: "center" }}>{row().mark}</View>
              <Col gap={1} style={{ flex: 1 }}>
                <T size={12.5} weight={500}>{row().label}</T>
                <T size={11.5} tone="muted">{row().status}</T>
              </Col>
            </Row>
          </Panel>
        )}
      </Each>
    </View>
  );
}

/* ================================================================ Context meter */

export function ContextMeter() {
  const compacted = signal(false);
  const hover = signal(-1);
  const parts = () => {
    const base = [
      { name: "System", value: 12, color: ui().c.c2 },
      { name: "Tools", value: 8, color: ui().c.c3 },
      { name: "Files", value: compacted() ? 12 : 24, color: ui().c.c1 },
      { name: "Chat", value: 18, color: ui().c.c4 },
    ];
    return base;
  };
  const used = () => parts().reduce((n, p) => n + p.value, 0);
  return (
    <Col gap={14} style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={6}>
        <T size={13} weight={500}>Context</T>
        <View style={{ flex: 1 }} />
        <T size={12} tone={used() > 55 ? "warn" : "muted"}>{used()}k / 64k</T>
      </Row>
      <Col gap={8}>
        <View style={{ display: "flex", flexDirection: "row", height: 10, borderRadius: 999, overflow: "hidden", gap: 1 }}>
          <Each of={parts()}>
            {(part, i) => (
              <View
                onMouseEnter={() => hover.set(i())}
                onMouseLeave={() => hover.set(-1)}
                style={{ flexGrow: part().value, height: 10, backgroundColor: part().color }}
              />
            )}
          </Each>
          <View style={{ flex: 1, height: 10, backgroundColor: ui().c.rail }} />
        </View>
        <Row gap={12} wrap>
          <Each of={parts()}>
            {(part, i) => (
              <Row gap={5} onMouseEnter={() => hover.set(i())} onMouseLeave={() => hover.set(-1)}>
                <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: part().color }} />
                <T size={11.5} tone={hover() === i() ? "fg" : "muted"}>{part().name} {part().value}k</T>
              </Row>
            )}
          </Each>
        </Row>
      </Col>
      <Row gap={8}>
        <Pill size="sm" variant="line" icon="layers" onPress={() => compacted.set(true)} disabled={compacted()}>Compact</Pill>
        <T size={11.5} tone={compacted() ? "ok" : "muted"}>{compacted() ? "Freed 12k tokens" : "38k free"}</T>
      </Row>
    </Col>
  );
}

/* ================================================================ Run cost */

export function RunCost() {
  const running = signal(true);
  const cost = signal(0.42);
  const cap = 2.0;
  effect(() => {
    if (!running()) return;
    const id = setInterval(() => cost.update((c) => (c >= cap ? cap : c + 0.03)), 700);
    return () => clearInterval(id);
  });
  const paused = () => cost() >= cap;
  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 430 }}>
      <Col gap={12}>
        <Row>
          <Col gap={2}>
            <SectionLabel>Run cost</SectionLabel>
            <Row gap={6} align="baseline">
              <T size={22} weight={500} style={{ letterSpacing: -0.4 }}>${cost().toFixed(2)}</T>
              <T size={12} tone="muted">of ${cap.toFixed(2)}</T>
            </Row>
          </Col>
          <View style={{ flex: 1 }} />
          <Tag tone={paused() ? "warn" : "ok"}>{paused() ? "Paused · cap" : running() ? "Running" : "Paused"}</Tag>
        </Row>
        <ProgressBar value={(cost() / cap) * 100} height={6} color={paused() ? ui().c.warnMark : ui().c.accentMark} />
        <Row gap={16}>
          <Col gap={1}><T size={11.5} tone="muted">Tokens</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>18,204</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Credits</T><T size={13} style={{ fontVariant: ["tabular-nums"] }}>42</T></Col>
          <Col gap={1}><T size={11.5} tone="muted">Per min</T><T size={13}>$0.08</T></Col>
        </Row>
        <Divider />
        <Row gap={8}>
          <Pill size="sm" variant={paused() ? "primary" : "line"} icon={running() ? "pause" : "play"} onPress={() => { if (paused()) cost.set(0.1); running.set(!running()); }}>{paused() ? "Resume" : running() ? "Pause" : "Resume"}</Pill>
          <T size={11.5} tone="muted">{paused() ? "The cap pauses the run." : "Live spend, updated every second."}</T>
        </Row>
      </Col>
    </Panel>
  );
}

/* ================================================================ Toast */

export function Toast() {
  const step = signal(1);
  const dead = signal(false);
  effect(() => {
    const id = setInterval(() => step.update((n) => (n >= 3 ? 0 : n + 1)), 1700);
    return () => clearInterval(id);
  });
  if (dead()) return <Pill variant="line" size="sm" icon="bell" onPress={() => dead.set(false)}>Show toast</Pill>;
  return (
    <Panel pad={14} elevation="toast" style={{ width: "100%", maxWidth: 390 }}>
      <Col gap={10}>
        <Row gap={10}>
          <View style={{ width: 28, height: 28, borderRadius: ui().r.inner, backgroundColor: ui().c.accentBg, alignItems: "center", justifyContent: "center" }}>
            <Icon name="sparkles" size={15} tone="accentFg" />
          </View>
          <Col gap={1} style={{ flex: 1 }}>
            <T size={13} weight={500}>Making slides</T>
            <T size={11.5} tone="muted">{["Queued", "Reading the brief", "Writing 6 slides", "Adding charts"][step()]}</T>
          </Col>
          <IconButton icon="x" size={24} label="Dismiss" onPress={() => dead.set(true)} />
        </Row>
        <ProgressBar value={((step() + 1) / 4) * 100} height={3} />
        <Row gap={8}>
          <T size={11.5} tone="muted">Step {step() + 1} of 4</T>
          <View style={{ flex: 1 }} />
          <T size={11.5} tone="accentFg">Open</T>
        </Row>
      </Col>
    </Panel>
  );
}

export function ToastStack() {
  const hover = signal(false);
  const open = signal(true);
  const toasts = [
    { title: "Draft ready", meta: "The answer is in the editor", tone: "ok" as const, icon: "check-circle" as const },
    { title: "Upload failed", meta: "brand-guide.pdf · retry", tone: "bad" as const, icon: "alert" as const },
    { title: "Making slides", meta: "4 of 6 slides", tone: "warn" as const, icon: "sparkles" as const },
  ];
  if (!open()) return <Pill size="sm" variant="line" icon="bell" onPress={() => open.set(true)}>Show stack</Pill>;
  return (
    <Col
      gap={8}
      onMouseEnter={() => hover.set(true)}
      onMouseLeave={() => hover.set(false)}
      style={{ width: "100%", maxWidth: 380, minHeight: 190, justifyContent: "flex-end" }}
    >
      <Each of={toasts}>
        {(toast, i) => {
          const spread = () => hover() ? 1 : 0;
          const y = () => (2 - i()) * (hover() ? 58 : 9);
          const opacity = () => (hover() || i() === 2 ? 1 : 0.55);
          return (
            <Panel
              pad={12}
              elevation="toast"
              style={{
                transform: [{ translateY: -y() }],
                opacity: opacity(),
                transitionProperty: "transform, opacity",
                transitionDuration: ui().motion.base,
                transitionTimingFunction: ui().motion.ease,
                zIndex: i() + 1,
              }}
            >
              <Row gap={9}>
                <Icon name={toast().icon} size={15} tone={toast().tone === "ok" ? "ok" : toast().tone === "bad" ? "bad" : "warn"} />
                <Col gap={1} style={{ flex: 1 }}>
                  <T size={12.5} weight={500}>{toast().title}</T>
                  <T size={11.5} tone="muted">{toast().meta}</T>
                </Col>
                <IconButton icon="x" size={22} label="Dismiss" onPress={() => {}} />
              </Row>
            </Panel>
          );
        }}
      </Each>
      <T size={11.5} tone="muted" align="center">{hover() ? "Release to stack" : "Hover the stack"}</T>
    </Col>
  );
}

/* ================================================================ Parallel agents */

export function ParallelAgents() {
  const tick = signal(0);
  effect(() => {
    const id = setInterval(() => tick.update((n) => (n + 1) % 100), 900);
    return () => clearInterval(id);
  });
  const lanes = [
    { name: "Scout", initials: "SC", color: "b" as const, task: "Reading the pricing page", p: 70, handoff: "to Writer" },
    { name: "Writer", initials: "WR", color: "l" as const, task: "Drafting the comparison", p: 45, handoff: "to Checker" },
    { name: "Checker", initials: "CH", color: "m" as const, task: "Verifying 3 claims", p: 25, handoff: "" },
  ];
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <SectionLabel>3 agents · parallel</SectionLabel>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">1 hand-off</T>
      </Row>
      <Col gap={8}>
        <Each of={lanes}>
          {(lane) => (
            <Panel pad={11} elevation="card">
              <Row gap={10}>
                <Avatar initials={lane().initials} color={lane().color} size={26} />
                <Col gap={4} style={{ flex: 1 }}>
                  <Row gap={6}>
                    <T size={12.5} weight={500}>{lane().name}</T>
                    <T size={11.5} tone="muted">{lane().task}</T>
                  </Row>
                  <ProgressBar value={Math.min(100, lane().p + tick() * 0.2)} height={3} />
                </Col>
                {lane().handoff ? <Tag tone="b">{lane().handoff}</Tag> : <Icon name="check" size={13} tone="ok" />}
              </Row>
            </Panel>
          )}
        </Each>
      </Col>
    </Col>
  );
}

/* ================================================================ Delegation tree */

export function DelegationTree() {
  const rows = [
    { indent: 0, name: "Orchestrator", task: "Plan the launch brief", cost: "$0.84", p: 100, kind: "root" },
    { indent: 1, name: "Research", task: "Market scan · 6 sources", cost: "$0.22", p: 100, kind: "agent" },
    { indent: 2, name: "Web search", task: "12 queries", cost: "$0.08", p: 100, kind: "tool" },
    { indent: 1, name: "Writing", task: "First draft · 900 words", cost: "$0.41", p: 65, kind: "agent" },
    { indent: 2, name: "Editor", task: "Tighten the intro", cost: "$0.09", p: 30, kind: "agent" },
    { indent: 1, name: "Review", task: "Check the numbers", cost: "$0.04", p: 0, kind: "agent" },
  ];
  return (
    <Panel pad={14} style={{ width: "100%", maxWidth: 440 }}>
      <Col gap={4}>
        <Row style={{ marginBottom: 6 }}>
          <SectionLabel>Delegation</SectionLabel>
          <View style={{ flex: 1 }} />
          <T size={11.5} tone="muted">$0.84 total</T>
        </Row>
        <Each of={rows}>
          {(row) => (
            <Row gap={8} style={{ paddingVertical: 5, paddingLeft: row().indent * 16, borderLeftWidth: row().indent ? 1 : 0, borderColor: ui().c.line, marginLeft: row().indent ? 8 : 0 }}>
              <View style={{ width: 18, alignItems: "center" }}>
                {row().kind === "root" ? <Icon name="layers" size={14} tone="fg2" /> : row().kind === "tool" ? <Icon name="terminal" size={13} tone="muted" /> : row().p === 100 ? <Icon name="check" size={12} tone="ok" /> : row().p > 0 ? <Spinner size={11} /> : <View style={{ width: 6, height: 6, borderRadius: 999, borderWidth: 1, borderColor: ui().c.faint }} />}
              </View>
              <Col gap={1} style={{ flex: 1 }}>
                <T size={12.5} weight={row().kind === "root" ? 500 : 400}>{row().name}</T>
                <T size={11} tone="muted">{row().task}</T>
              </Col>
              <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{row().cost}</T>
            </Row>
          )}
        </Each>
      </Col>
    </Panel>
  );
}

/* ================================================================ Approval queue */

export function ApprovalQueue() {
  const rows = signal([
    { title: "Pricing page rewrite", meta: "Needs you · 2 min", action: "Approve", tone: "warn" as const },
    { title: "Weekly market scan", meta: "Running · 4 of 6", action: "", tone: "ok" as const },
    { title: "Q3 board notes", meta: "Failed · retry", action: "Retry", tone: "bad" as const },
  ]);
  const done = signal<Record<string, boolean>>({});
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row>
        <SectionLabel>Approval queue</SectionLabel>
        <View style={{ flex: 1 }} />
        <Tag tone="warn">1 needs you</Tag>
      </Row>
      <Each of={rows()}>
        {(row) => (
          <Panel pad={11} elevation="card">
            <Row gap={10}>
              {row().tone === "warn" ? <LiveDot color={ui().c.warnMark} /> : row().tone === "ok" ? <Spinner size={11} /> : <Icon name="alert" size={13} tone="bad" />}
              <Col gap={1} style={{ flex: 1 }}>
                <T size={12.5} weight={500}>{done()[row().title] ? row().title + " ✓" : row().title}</T>
                <T size={11} tone="muted">{row().meta}</T>
              </Col>
              {row().action ? (
                <Pill size="sm" variant={row().tone === "warn" ? "primary" : "line"} onPress={() => done.set({ ...done(), [row().title]: true })} disabled={!!done()[row().title]}>
                  {done()[row().title] ? "Done" : row().action}
                </Pill>
              ) : <T size={11.5} tone="muted">45%</T>}
            </Row>
          </Panel>
        )}
      </Each>
    </Col>
  );
}

/* ================================================================ Trace view */

export function TraceView() {
  const sel = signal(1);
  const spans = [
    { name: "Agent run", start: 0, width: 100, ms: 1240, tokens: "18.2k", color: ui().c.c2, detail: "The whole run, from the prompt to the answer." },
    { name: "Model · plan", start: 4, width: 22, ms: 268, tokens: "2.1k", color: ui().c.c1, detail: "Read the request and planned 4 steps." },
    { name: "Tool · search", start: 29, width: 28, ms: 342, tokens: "1.4k", color: ui().c.c3, detail: "Searched 12 pages, read 4." },
    { name: "Model · answer", start: 60, width: 36, ms: 446, tokens: "14.7k", color: ui().c.c4, detail: "Wrote the answer with 3 citations." },
  ];
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <SectionLabel>Trace · 1.24s</SectionLabel>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">18.2k tokens</T>
      </Row>
      <Panel pad={12} elevation="card">
        <Col gap={6}>
          <Each of={spans}>
            {(span, i) => (
              <View role="button" onPress={() => sel.set(i())} style={{ cursor: "pointer" }}>
                <Row gap={8}>
                  <T size={11.5} tone={sel() === i() ? "fg" : "muted"} style={{ width: 96 }} numberOfLines={1}>{span().name}</T>
                  <View style={{ flex: 1, height: 16, backgroundColor: ui().c.wash, borderRadius: 3, justifyContent: "center" }}>
                    <View style={{ marginLeft: `${span().start}%`, width: `${span().width}%`, height: sel() === i() ? 12 : 9, borderRadius: 3, backgroundColor: span().color, opacity: sel() === i() ? 1 : 0.72 }} />
                  </View>
                  <T size={10.5} tone="muted" style={{ width: 40, textAlign: "right", fontVariant: ["tabular-nums"] }}>{span().ms}ms</T>
                </Row>
              </View>
            )}
          </Each>
        </Col>
      </Panel>
      <Panel pad={11} elevation="none" tone="wash">
        <Col gap={2}>
          <T size={12} weight={500}>{spans[sel()].name}</T>
          <T size={11.5} tone="muted">{spans[sel()].detail} · {spans[sel()].tokens} tokens</T>
        </Col>
      </Panel>
    </Col>
  );
}

/* ================================================================ Web search */

export function WebSearch() {
  const open = signal(0);
  const searches = [
    { q: "pricing benchmarks 2025", reads: ["stripe.com/pricing", "paddle.com/benchmarks", "openviewpartners.com"], skipped: ["blogspam.io"] },
    { q: "annual discount norms", reads: ["saastr.com/annual-plans", "chargebee.com/guide"], skipped: [] },
  ];
  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={8}>
        <Icon name="search" size={14} tone="muted" />
        <T size={12.5} tone="fg2" style={{ flex: 1 }}>2 searches · 5 pages read</T>
        <Tag tone="ok">done</Tag>
      </Row>
      <Each of={searches}>
        {(search, i) => (
          <Panel pad={11} elevation="card">
            <Col gap={7}>
              <Row role="button" onPress={() => open.set(open() === i() ? -1 : i())} style={{ cursor: "pointer" }}>
                <Icon name={open() === i() ? "chevron-down" : "chevron-right"} size={12} tone="muted" />
                <T size={12.5} weight={500} style={{ flex: 1 }}>{search().q}</T>
                <T size={11} tone="muted">{search().reads.length} read</T>
              </Row>
              {open() === i() ? (
                <Col gap={5} style={{ paddingLeft: 18 }}>
                  <Each of={search().reads}>
                    {(url) => <Row gap={6}><Icon name="globe" size={11} tone="muted" /><T size={11.5} tone="accentFg" style={{ flex: 1 }}>{url()}</T><T size={10.5} tone="ok">read</T></Row>}
                  </Each>
                  <Each of={search().skipped}>
                    {(url) => <Row gap={6}><Icon name="globe" size={11} tone="faint" /><T size={11.5} tone="muted" style={{ flex: 1 }}>{url()}</T><T size={10.5} tone="muted">skipped</T></Row>}
                  </Each>
                </Col>
              ) : null}
            </Col>
          </Panel>
        )}
      </Each>
      <Row gap={6}>
        <T size={11.5} tone="muted">Answer cites</T>
        <Tag tone="b">1</Tag><Tag tone="b">3</Tag><Tag tone="b">4</Tag>
      </Row>
    </Col>
  );
}

/* ================================================================ Run timeline */

export function AgentRunTimeline() {
  const hover = signal(-1);
  const steps = [
    { name: "Plan", start: 0, len: 18, color: ui().c.c2, cost: "$0.02" },
    { name: "Search", start: 12, len: 26, color: ui().c.c3, cost: "$0.08" },
    { name: "Read", start: 30, len: 22, color: ui().c.c6, cost: "$0.04" },
    { name: "Write", start: 48, len: 38, color: ui().c.c1, cost: "$0.21" },
    { name: "Check", start: 84, len: 12, color: ui().c.c5, cost: "$0.03" },
  ];
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 440 }}>
      <Row>
        <SectionLabel>Agent run · 46s</SectionLabel>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">$0.38</T>
      </Row>
      <Panel pad={12} elevation="card">
        <Col gap={5}>
          <Row style={{ height: 14 }}>
            <Each of={[0, 15, 30, 45]}>{(s) => <T size={10} tone="muted" style={{ width: `${s() === 45 ? 10 : 25}%` }}>{s() + "s"}</T>}</Each>
          </Row>
          <View style={{ height: 1, backgroundColor: ui().c.line }} />
          <Col gap={5} style={{ paddingTop: 4 }}>
            <Each of={steps}>
              {(step, i) => (
                <Row
                  gap={8}
                  onMouseEnter={() => hover.set(i())}
                  onMouseLeave={() => hover.set(-1)}
                >
                  <T size={11.5} tone={hover() === i() ? "fg" : "muted"} style={{ width: 48 }}>{step().name}</T>
                  <View style={{ flex: 1, height: 12, backgroundColor: ui().c.wash, borderRadius: 2 }}>
                    <View style={{ marginLeft: `${step().start}%`, width: `${step().len}%`, height: 12, borderRadius: 2, backgroundColor: step().color, opacity: hover() === -1 || hover() === i() ? 1 : 0.42 }} />
                  </View>
                  {hover() === i() ? <T size={10.5} tone="muted" style={{ width: 42 }}>{step().cost}</T> : <View style={{ width: 42 }} />}
                </Row>
              )}
            </Each>
          </Col>
        </Col>
      </Panel>
      <T size={11.5} tone="muted">{hover() >= 0 ? steps[hover()].name + " · " + steps[hover()].cost : "Hover a bar for its time and cost"}</T>
    </Col>
  );
}
