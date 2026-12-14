import { Clipboard, View, effect, signal, reduceMotion, untracked, type JSX, type StyleProp, type ViewStyle } from "nsh";
import {
  Avatar,
  Checkbox,
  Chip,
  Col,
  Field,
  Fold,
  Icon,
  IconButton,
  LiveDot,
  Panel,
  Pill,
  ProgressBar,
  Reveal,
  Row,
  SectionLabel,
  Shimmer,
  Spinner,
  T,
  Tag,
  staggerDelay,
  type IconName,
  type Tone,
} from "../primitives";
import { ui } from "../theme";

/* ================================================================ shared bits */

function clock(ms: number) {
  const s = Math.floor(ms / 1000);
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

/** A 32pt tile for a card's mark, as the review cards draw it. */
function MarkTile(props: { icon: IconName; tone?: Tone; size?: number }) {
  const size = props.size ?? 32;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size >= 28 ? ui().r.inner : ui().r.sm,
        backgroundColor: ui().c.chip,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        boxShadow: ui().style === "studio" ? `inset 0 0 0 1px ${ui().c.line}` : undefined,
      }}
    >
      <Icon name={props.icon} size={Math.round(size * 0.48)} tone={props.tone ?? "fg2"} />
    </View>
  );
}

/** A Fold that also gives back its layout height once it has closed. */
function FoldArea(props: { open: boolean; children: JSX.Element; style?: StyleProp<ViewStyle>; duration?: number }) {
  const height = signal(0);
  const present = signal(props.open);
  effect(() => {
    if (props.open) {
      present.set(true);
      return;
    }
    const id = setTimeout(() => present.set(false), props.duration ?? ui().motion.base);
    return () => clearTimeout(id);
  });
  const held = () => props.open || present();
  return (
    <View
      accessibilityElementsHidden={!props.open}
      style={[
        {
          overflow: "hidden",
          height: held() ? height() || "auto" : 0,
          pointerEvents: props.open ? "auto" : "none",
        },
        props.style,
      ]}
    >
      <View
        onLayout={(e) => height.set(e.bounds.size.height)}
        style={held() ? undefined : { position: "absolute", left: 0, right: 0, top: 0 }}
      >
        <Fold open={props.open} duration={props.duration}>{props.children}</Fold>
      </View>
    </View>
  );
}

/* ================================================================ Plan review */

type StepState = "run" | "retry" | "done";
interface PlanStep {
  id: string;
  text: string;
  skipped?: boolean;
  editing?: boolean;
  edited?: boolean;
  state?: StepState;
  detail?: string;
  open?: boolean;
  comments: { who: string; text: string }[];
}

const PLAN: PlanStep[] = [
  { id: "s0", text: "Read the pricing frames and the brand tokens", comments: [] },
  {
    id: "s1",
    text: "Compare against the three competitor pages",
    comments: [{ who: "M", text: "Keep the annual plan first in the comparison." }],
    open: true,
  },
  { id: "s2", text: "Simplify the plan cards to one CTA each", comments: [] },
  { id: "s3", text: "Move the FAQ below the comparison table", comments: [] },
];

const STEP_DONE: Record<string, string> = {
  s0: "6 frames and 42 tokens read",
  s1: "3 pages compared, after 1 retry",
  s2: "Plan cards now have one CTA each",
  s3: "FAQ now sits under the table",
};

/** A plan the agent proposes: tick steps in or out, edit them, discuss a step, then approve. */
export function PlanReview(props: { title?: string }) {
  const steps = signal<PlanStep[]>(PLAN.map((step) => ({ ...step, comments: step.comments.map((c) => ({ ...c })) })));
  const phase = signal<"review" | "running" | "done">("review");
  const note = signal("Click a step to edit it");
  const meta = signal("");
  const elapsed = signal(0);
  const stopped = signal(false);
  const draft = signal("");
  const reply = signal("");
  const stepTimers: ReturnType<typeof setTimeout>[] = [];

  const title = props.title ?? "Plan: redesign the pricing page";
  const included = () => steps().filter((s) => !s.skipped);

  const update = (id: string, change: Partial<PlanStep>) => {
    steps.update((list) => list.map((s) => (s.id === id ? { ...s, ...change } : s)));
  };

  effect(() => {
    if (phase() !== "running") return;
    const id = setInterval(() => elapsed.update((n) => n + 250), 250);
    return () => clearInterval(id);
  });

  effect(() => {
    if (phase() !== "running") return;
    if (stopped()) return;
    if (reduceMotion()) {
      steps.update((all) =>
        all.map((s) => (s.skipped ? s : { ...s, state: "done", detail: STEP_DONE[s.id] ?? "Done" })),
      );
      phase.set("done");
      note.set("");
      meta.set(clock(elapsed()));
      return;
    }
    let i = 0;
    let alive = true;
    const finish = (id: string) => {
      update(id, { state: "done", detail: STEP_DONE[id] ?? "Done" });
      i += 1;
      const again = setTimeout(runNext, 240);
      stepTimers.push(again);
    };
    const runNext = () => {
      if (!alive || stopped()) return;
      const current = untracked(included);
      if (i >= current.length) {
        phase.set("done");
        note.set("");
        meta.set(clock(elapsed()));
        return;
      }
      const step = current[i];
      update(step.id, { state: "run", detail: undefined });
      const timer = setTimeout(() => {
        if (!alive || stopped()) return;
        if (step.id !== "s1") {
          finish(step.id);
          return;
        }
        let left = 3;
        const retry = () => {
          if (!alive || stopped()) return;
          if (left > 0) {
            update(step.id, { state: "retry", detail: `Rate limited by the browser tool. Retrying in ${left}s` });
            left -= 1;
            stepTimers.push(setTimeout(retry, 700));
            return;
          }
          update(step.id, { state: "run", detail: "Retrying" });
          stepTimers.push(setTimeout(() => {
            if (alive && !stopped()) finish(step.id);
          }, 600));
        };
        retry();
      }, 700);
      stepTimers.push(timer);
    };
    runNext();
    return () => {
      alive = false;
      stepTimers.forEach(clearTimeout);
      stepTimers.length = 0;
    };
  });

  const approve = () => {
    if (phase() !== "review") return;
    stopped.set(false);
    steps.update((list) => list.map((s) => (s.skipped ? s : { ...s, state: undefined, detail: undefined })));
    elapsed.set(0);
    meta.set("0:00");
    note.set("");
    phase.set("running");
  };

  const stop = () => {
    if (phase() !== "running" || stopped()) return;
    stopped.set(true);
    phase.set("done");
    note.set("Stopped, progress kept");
    meta.set(clock(elapsed()));
  };

  const appendReply = (id: string) => {
    const text = reply().trim();
    if (!text || text.length > 240) return;
    steps.update((list) =>
      list.map((s) => (s.id === id ? { ...s, comments: [...s.comments, { who: "Y", text }] } : s)),
    );
    reply.set("");
  };

  return (
    <Panel pad={16} elevation="card" style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={10} style={{ alignItems: "flex-start" }}>
        <View style={{ marginTop: 2 }}>
          <MarkTile icon="sparkles" tone="accentFg" />
        </View>
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={13.5} weight={500}>{title}</T>
          {phase() === "running" ? (
            <Shimmer style={{ fontSize: 12.5 }}>Working through {included().length} steps</Shimmer>
          ) : (
            <T size={12.5} tone="muted">About {Math.max(1, Math.round(included().length * 0.8))} min</T>
          )}
        </Col>
        {meta() ? <T size={12} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{meta()}{" "}</T> : null}
      </Row>

      <Col gap={0} style={{ marginTop: 10, marginHorizontal: -8 }}>
        <Each of={steps()} key={(s) => s.id}>
          {(step) => {
            const s = step();
            const n = () => steps().filter((x) => !x.skipped).findIndex((x) => x.id === s.id) + 1;
            return (
              <View
                style={{
                  paddingHorizontal: 8,
                  paddingVertical: 6,
                  borderRadius: ui().r.sm,
                  opacity: s.skipped ? 0.42 : 1,
                  transitionProperty: "background-color, opacity",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={{ backgroundColor: ui().c.row }}
              >
                <Row gap={9} style={{ alignItems: "flex-start" }}>
                  <View
                    style={{
                      width: 20,
                      height: 20,
                      marginTop: 1,
                      borderRadius: 999,
                      backgroundColor:
                        s.state === "run" ? ui().c.accentBg
                          : s.state === "retry" ? ui().c.warnBg
                            : ui().c.chip,
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                    }}
                  >
                    {s.state === "run" ? (
                      <Spinner size={10} />
                    ) : s.state === "retry" ? (
                      <Icon name="clock" size={11} tone="warn" />
                    ) : s.state === "done" ? (
                      <Icon name="check" size={11} tone="ok" />
                    ) : (
                      <T size={10.5} tone="muted" style={{ lineHeight: 20, fontVariant: ["tabular-nums"] }}>
                        {" "}{s.skipped ? "–" : String(n())}
                      </T>
                    )}
                  </View>
                  <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                    {s.editing ? (
                      <Row gap={6}>
                        <Field
                          value={draft()}
                          onChange={draft.set}
                          onSubmit={() => {
                            const text = draft().trim();
                            if (!text) return;
                            update(s.id, { text, editing: false, edited: text !== PLAN.find((p) => p.id === s.id)?.text });
                          }}
                          style={{ flex: 1, minHeight: 32 }}
                        />
                        <Pill
                          size="sm"
                          variant="soft"
                          onPress={() => {
                            const text = draft().trim();
                            if (!text) return;
                            update(s.id, { text, editing: false, edited: text !== PLAN.find((p) => p.id === s.id)?.text });
                          }}
                        >
                          Save
                        </Pill>
                      </Row>
                    ) : (
                      <Row gap={6} style={{ alignItems: "baseline" }}>
                        <T
                          size={13}
                          role={phase() === "review" ? "button" : undefined}
                          focusable={phase() === "review"}
                          onPress={() => {
                            if (phase() !== "review") return;
                            draft.set(s.text);
                            update(s.id, { editing: true });
                          }}
                          style={{
                            flexShrink: 1,
                            cursor: phase() === "review" ? "text" : undefined,
                            textDecorationLine: s.skipped ? "line-through" : "none",
                            color: s.state === "run" ? ui().c.accentFg : ui().c.fg,
                          }}
                        >
                          {s.text}{" "}
                        </T>
                        {s.edited ? <T size={10.5} tone="muted">edited</T> : null}
                      </Row>
                    )}
                    {s.detail ? (
                      <T size={11.5} tone={s.state === "retry" ? "warn" : "muted"} style={{ marginTop: 1 }}>{s.detail}{" "}</T>
                    ) : null}
                  </Col>
                  <Row gap={2} style={{ flexShrink: 0 }}>
                    <IconButton
                      icon="message"
                      size={26}
                      label={s.open ? "Hide comments" : "Show comments"}
                      onPress={() => update(s.id, { open: !s.open })}
                    />
                    <Checkbox
                      checked={!s.skipped}
                      label={s.skipped ? "Include step" : "Skip step"}
                      onChange={() => update(s.id, { skipped: !s.skipped })}
                      style={{ marginHorizontal: 4 }}
                    />
                  </Row>
                </Row>

                <FoldArea open={!!s.open}>
                    <View
                      style={{
                        marginLeft: 29,
                        marginTop: 7,
                        marginBottom: 2,
                        padding: 9,
                        borderRadius: ui().r.inner,
                        backgroundColor: ui().c.wash,
                        boxShadow: `inset 0 0 0 1px ${ui().c.line}`,
                      }}
                    >
                      <Col gap={7}>
                        <Each of={s.comments} key={(c, i) => i}>
                          {(comment) => (
                            <Row gap={7} style={{ alignItems: "flex-start" }}>
                              <Avatar initials={comment().who} size={18} color={comment().who === "Y" ? "l" : "b"} />
                              <T size={11.5} tone="fg2" style={{ flex: 1 }}>{comment().text}</T>
                            </Row>
                          )}
                        </Each>
                        <Row gap={6}>
                          <Field
                            value={reply()}
                            onChange={reply.set}
                            placeholder="Reply to the agent…"
                            onSubmit={() => appendReply(s.id)}
                            style={{ flex: 1, minHeight: 30 }}
                          />
                          <IconButton icon="send" size={26} label="Send reply" onPress={() => appendReply(s.id)} />
                        </Row>
                      </Col>
                    </View>
                </FoldArea>
              </View>
            );
          }}
        </Each>
      </Col>

      {phase() === "review" ? (
        <Row
          role="button"
          focusable
          gap={9}
          onPress={() => {
            if (phase() !== "review") return;
            const id = "s" + steps().length;
            steps.update((list) => [...list, { id, text: "New step", comments: [], editing: true }]);
            draft.set("New step");
          }}
          style={{ marginTop: 2, marginHorizontal: -8, paddingHorizontal: 8, height: 30, borderRadius: ui().r.sm, cursor: "pointer" }}
          hoverStyle={{ backgroundColor: ui().c.row }}
        >
          <Icon name="plus" size={13} tone="muted" />
          <T size={12.5} tone="fg2">Add a step</T>
        </Row>
      ) : null}

      <View style={{ marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderColor: ui().c.line }}>
        <Row gap={6}>
          <T size={11.5} tone="muted" style={{ flex: 1 }} numberOfLines={1}>
            {note()}{" "}
          </T>
          {phase() === "review" ? (
            <>
              <Pill size="sm" variant="ghost" onPress={() => note.set("Tell the agent what to change in chat")}>Ask for changes</Pill>
              <Pill size="sm" variant="primary" onPress={approve}>Approve plan</Pill>
            </>
          ) : phase() === "running" ? (
            <Pill size="sm" variant="ghost" icon="stop" onPress={stop}>Stop</Pill>
          ) : (
            <Pill size="sm" variant="line" icon="eye" onPress={() => note.set("Opening every change…")}>See changes</Pill>
          )}
        </Row>
      </View>
    </Panel>
  );
}

/* ================================================================ Permission gate */

type PermissionStatus = "asking" | "allowed" | "denied";
interface Scope { key: string; label: string; detail: string; risk?: string }

const SCOPES: Scope[] = [
  { key: "files", label: "Files", detail: "Read and write the pricing project" },
  { key: "network", label: "Network", detail: "Fetch competitor pricing pages", risk: "Risky" },
  { key: "tools", label: "Tools", detail: "Run tests and builds in the workspace" },
];

const DURATIONS = [
  { value: "Once", detail: "Just this action" },
  { value: "Session", detail: "Until you close the tab" },
  { value: "Always", detail: "Until you revoke it" },
];

/** The agent asks before it acts: choose scopes and a duration, then allow or decline. */
export function PermissionGate() {
  const picked = signal<string[]>([]);
  const status = signal<PermissionStatus>("asking");
  const duration = signal("Session");
  const menu = signal(false);
  const remaining = signal(30);

  effect(() => {
    if (status() !== "allowed") return;
    const id = setInterval(() => remaining.update((n) => (n > 0 ? n - 1 : 0)), 1000);
    return () => clearInterval(id);
  });

  const toggle = (key: string) => {
    if (status() !== "asking" || !SCOPES.some((scope) => scope.key === key)) return;
    picked.update((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...SCOPES.map((s) => s.key).filter((k) => k === key || list.includes(k))]));
  };

  const allow = () => {
    if (status() !== "asking" || !picked().length) return;
    remaining.set(30);
    menu.set(false);
    status.set("allowed");
  };

  const deny = () => {
    if (status() !== "asking") return;
    menu.set(false);
    status.set("denied");
  };

  return (
    <Panel pad={16} elevation="card" style={{ width: "100%", maxWidth: 410, position: "relative" }}>
      <Row gap={12}>
        <MarkTile icon="shield" tone="fg2" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>Allow the agent to edit Figma?</T>
          <T size={12.5} tone="muted">It needs this to update the pricing frames.</T>
        </Col>
        {status() === "allowed" ? (
          <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.okMark }} />
        ) : null}
      </Row>

      {status() === "asking" ? (
        <>
          <Col gap={1} style={{ marginTop: 12, marginHorizontal: -8 }}>
            <Each of={SCOPES} key={(s) => s.key}>
              {(scope) => {
                const s = scope();
                const on = picked().includes(s.key);
                return (
                  <Row
                    gap={12}
                    onPress={() => toggle(s.key)}
                    role="checkbox"
                    accessibilityState={{ checked: on }}
                    style={{
                      height: 42,
                      paddingHorizontal: 8,
                      borderRadius: ui().r.sm,
                      cursor: "pointer",
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ backgroundColor: ui().c.row }}
                  >
                    <Checkbox checked={on} onChange={() => toggle(s.key)} style={{ width: 18, height: 18, pointerEvents: "none" }} />
                    <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                      <T size={13.5}>{s.label}</T>
                      <T size={11.5} tone="muted" numberOfLines={1}>{s.detail}</T>
                    </Col>
                    {s.risk ? <Tag tone="warn">{s.risk}</Tag> : null}
                  </Row>
                );
              }}
            </Each>
          </Col>

          <View style={{ paddingTop: 12, borderTopWidth: 1, borderColor: ui().c.line }}>
            <Row gap={6}>
              <Row
                role="button"
                focusable
                gap={5}
                onPress={() => { if (status() === "asking") menu.set(!menu()); }}
                accessibilityState={{ expanded: menu() }}
                style={{ height: 28, paddingHorizontal: 9, borderRadius: ui().r.pill, cursor: "pointer" }}
                hoverStyle={{ backgroundColor: ui().c.row }}
              >
                <T size={12.5} tone="fg2">For {duration().toLowerCase()}</T>
                <Icon name="chevron-down" size={11} tone="muted" />
              </Row>
              <View style={{ flex: 1 }} />
              <Pill size="sm" variant="ghost" onPress={deny}>Not now</Pill>
              <Pill size="sm" variant="primary" disabled={!picked().length} onPress={allow}>
                {picked().length ? <>Allow {picked().length} {picked().length === 1 ? "scope" : "scopes"}</> : "Pick a scope"}
              </Pill>
            </Row>
          </View>
        </>
      ) : status() === "allowed" ? (
        <Col gap={9} style={{ marginTop: 12 }}>
          <View style={{ borderRadius: ui().r.inner, backgroundColor: ui().c.chip, padding: 10 }}>
            <Row gap={10}>
              <MarkTile icon="check" tone="ok" size={28} />
              <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                <T size={13.5} weight={500}>Allowed {picked().length} {picked().length === 1 ? "scope" : "scopes"} for {duration().toLowerCase()}</T>
                <T size={11.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
                  {" "}{remaining() > 0 ? `Expires in 0:${String(remaining()).padStart(2, "0")}` : "Permission expired"}
                </T>
              </Col>
              <Pill
                size="sm"
                variant="line"
                onPress={() => {
                  if (status() !== "allowed") return;
                  status.set("asking");
                  remaining.set(30);
                  picked.set([]);
                }}
              >
                Revoke
              </Pill>
            </Row>
          </View>
          <ProgressBar value={(remaining() / 30) * 100} height={3} color={ui().c.okMark} />
        </Col>
      ) : (
        <Col gap={9} style={{ marginTop: 12 }}>
          <View style={{ borderRadius: ui().r.inner, backgroundColor: ui().c.chip, padding: 10 }}>
            <Row gap={10}>
              <MarkTile icon="info" tone="fg2" size={28} />
              <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                <T size={13.5} weight={500}>The agent will skip these changes</T>
                <T size={11.5} tone="muted">Nothing was allowed.</T>
              </Col>
              <Pill size="sm" variant="line" onPress={() => { if (status() === "denied") { status.set("asking"); picked.set([]); } }}>Undo</Pill>
            </Row>
          </View>
        </Col>
      )}

      <Fold
        open={menu() && status() === "asking"}
        style={{
          position: "absolute",
          left: 16,
          bottom: 58,
          width: 236,
          zIndex: 30,
          pointerEvents: menu() && status() === "asking" ? "auto" : "none",
        }}
      >
        <View
          style={{
            padding: 5,
            borderRadius: ui().r.card,
            backgroundColor: ui().c.raised,
            boxShadow: ui().shadow.pop,
          }}
        >
          <T size={10.5} tone="muted" caps style={{ paddingHorizontal: 8, paddingTop: 5, paddingBottom: 4, letterSpacing: 0.6 }}>How long</T>
          <Each of={DURATIONS} key={(d) => d.value}>
            {(option) => {
              const d = option();
              const on = duration() === d.value;
              return (
                <Row
                  role="menuitemradio"
                  focusable
                  accessibilityState={{ checked: on }}
                  onPress={() => { if (status() === "asking") { duration.set(d.value); menu.set(false); } }}
                  gap={8}
                  style={{ minHeight: 34, paddingHorizontal: 8, borderRadius: ui().r.sm, cursor: "pointer" }}
                  hoverStyle={{ backgroundColor: ui().c.row }}
                >
                  <Col gap={0} style={{ flex: 1 }}>
                    <T size={12.5}>{d.value}</T>
                    <T size={10.5} tone="muted">{d.detail}</T>
                  </Col>
                  {on ? <Icon name="check" size={12} tone="accentFg" /> : null}
                </Row>
              );
            }}
          </Each>
        </View>
      </Fold>
    </Panel>
  );
}

/* ================================================================ Decision prompt */

interface DecisionOption { label: string; detail?: string; recommended?: boolean }
interface DecisionQuestion { label: string; question: string; options: DecisionOption[] }

const QUESTIONS: DecisionQuestion[] = [
  {
    label: "Corners",
    question: "How rounded should the new pricing cards be?",
    options: [
      { label: "Soft, 12pt", detail: "Matches the dashboard" },
      { label: "Square", detail: "Blueprint's own shape" },
      { label: "Match the brand", detail: "Uses the 16pt token", recommended: true },
    ],
  },
  {
    label: "Variants",
    question: "How many price variants should ship?",
    options: [
      { label: "Three", detail: "Monthly, annual, teams" },
      { label: "Two", detail: "Monthly and annual", recommended: true },
    ],
  },
];

/** The agent asks a quick question before it starts. Number keys pick, Enter continues. */
export function DecisionPrompt() {
  const at = signal(0);
  const sel = signal(2);
  const answers = signal<(number | null)[]>([]);
  const done = signal(false);
  const started = signal(false);

  effect(() => {
    if (!done()) return;
    if (reduceMotion()) {
      started.set(true);
      return;
    }
    const id = setTimeout(() => started.set(true), 900);
    return () => clearTimeout(id);
  });

  const current = () => Math.min(Math.max(at(), 0), QUESTIONS.length - 1);
  const next = (skipped = false) => {
    if (done()) return;
    const index = current();
    if (answers().length !== index) return;
    const choice = skipped ? null : Math.min(Math.max(sel(), 0), QUESTIONS[index].options.length - 1);
    answers.update((list) => [...list.slice(0, index), choice]);
    if (index >= QUESTIONS.length - 1) {
      done.set(true);
      return;
    }
    at.set(index + 1);
    const recommended = QUESTIONS[index + 1].options.findIndex((o) => o.recommended);
    sel.set(recommended < 0 ? 0 : recommended);
  };

  const reset = () => {
    at.set(0);
    sel.set(2);
    answers.set([]);
    done.set(false);
    started.set(false);
  };

  const q = () => QUESTIONS[current()];

  return (
    <Panel
      pad={16}
      elevation="card"
      style={{ width: "100%", maxWidth: 400 }}
      onKeyDown={(e) => {
        if (done()) return;
        const n = Number(e.key);
        if (n >= 1 && n <= q().options.length) { sel.set(n - 1); return; }
        if (e.key === "Enter") { next(); return; }
        if (e.key === "ArrowDown") sel.update((i) => (i + 1) % q().options.length);
        if (e.key === "ArrowUp") sel.update((i) => (i + q().options.length - 1) % q().options.length);
      }}
      focusable
    >
      {done() ? null : (
        <Row gap={8}>
          <T size={11.5} tone="muted">Question {at() + 1} of {QUESTIONS.length}</T>
          <View style={{ flex: 1 }} />
          <Row gap={3}>
            <Each of={QUESTIONS} key={(x, i) => i}>
              {(question, i) => (
                <View
                  style={{
                    width: i() === at() ? 16 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i() <= at() ? ui().c.accentMark : ui().c.line,
                    transitionProperty: "background-color",
                    transitionDuration: ui().motion.base,
                    transitionTimingFunction: ui().motion.ease,
                  }}
                />
              )}
            </Each>
          </Row>
        </Row>
      )}

      {done() ? (
        <Col gap={8}>
          {QUESTIONS.map((question, i) => {
            const answer = answers()[i];
            return (
              <Row gap={8}>
                <T size={12} tone="muted" style={{ width: 74 }}>{question.label}</T>
                <T size={12.5} weight={500} style={{ flex: 1 }}>
                  {answer === null ? "Agent decides" : question.options[answer]?.label}
                </T>
                {answer === null ? null : <Icon name="check" size={11} tone="ok" />}
              </Row>
            );
          })}
        </Col>
      ) : (
        <Each of={[at()]} key={(i) => i}>
          {() => (
            <Reveal delay={0}>
              <Col gap={12} style={{ marginTop: 10 }}>
                <T size={14} weight={500} style={{ lineHeight: 20 }} accessibilityLabel="Question text">{q().question}</T>
                <Col gap={6}>
                  <Each of={q().options} key={(o) => o.label}>
              {(option, i) => {
                const o = option();
                const on = sel() === i();
                return (
                  <Row
                    role="radio"
                    focusable
                    accessibilityState={{ checked: on }}
                    onPress={() => (on ? next() : sel.set(i()))}
                    gap={10}
                    style={{
                      minHeight: 40,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: ui().r.inner,
                      backgroundColor: ui().c.surface,
                      boxShadow: `inset 0 0 0 1px ${on ? ui().c.lineStrong : ui().c.fieldLine}`,
                      cursor: "pointer",
                      transitionProperty: "background-color, box-shadow",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ backgroundColor: ui().c.row }}
                  >
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: 5,
                        backgroundColor: on ? ui().c.accent : ui().c.chip,
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <T size={10.5} mono weight={500} color={on ? ui().c.onAccent : ui().c.fg2} style={{ lineHeight: 20 }}>{i() + 1}</T>
                    </View>
                    <T size={13.5} tone={on ? "fg" : "fg2"} style={{ flex: 1 }}>{o.label}</T>
                    {o.recommended ? <Tag tone="ok">Recommended</Tag> : null}
                    {o.detail ? <T size={11} tone="muted">{o.detail}</T> : null}
                  </Row>
                );
              }}
                  </Each>
                </Col>
              </Col>
            </Reveal>
          )}
        </Each>
      )}

      <Row gap={6} style={{ marginTop: 12 }}>
        {done() ? (
          <Row gap={7} style={{ flex: 1 }}>
            {started() ? <Icon name="check" size={13} tone="ok" /> : <Spinner size={11} />}
            {started() ? <T size={12.5} tone="fg2" accessibilityLabel="Agent started">Agent started</T> : <Shimmer style={{ fontSize: 12.5 }}>Starting</Shimmer>}
          </Row>
        ) : (
          <>
            <T size={11} tone="muted" style={{ flex: 1 }}>Number keys pick · Enter continues</T>
            <Pill size="sm" variant="ghost" accessibilityLabel="Skip question" onPress={() => next(true)}>Skip</Pill>
            <Pill size="sm" variant="primary" accessibilityLabel="Continue" trailing="arrow-right" onPress={() => next()}>Continue</Pill>
          </>
        )}
        {done() ? <Pill size="sm" variant="ghost" onPress={reset}>Edit answers</Pill> : null}
      </Row>
    </Panel>
  );
}

/* ================================================================ Action cards */

interface QuickAction {
  id: string;
  title: string;
  detail: string;
  action: string;
  done: string;
  icon: IconName;
  tone: Tone;
  bg: string;
}

/** What is waiting on a person: a short row of cards, each with an icon and press feedback. */
export function ActionCards() {
  const colors = () => {
    const c = ui().c;
    return [
      { id: "open", title: "Open file", detail: "src/checkout.tsx", action: "Open file", done: "Opened", icon: "file" as IconName, tone: "pb" as Tone, bg: c.pbBg },
      { id: "test", title: "Run tests", detail: "42 tests · 6.1s", action: "Run tests", done: "42 passed", icon: "play" as IconName, tone: "pm" as Tone, bg: c.pmBg },
      { id: "pr", title: "Create PR", detail: "12 files · +184 −62", action: "Create PR", done: "PR #128", icon: "branch" as IconName, tone: "pl" as Tone, bg: c.plBg },
    ];
  };
  const active = signal<string | null>(null);
  const finished = signal<string | null>(null);

  const run = (id: string) => {
    if (active()) return;
    finished.set(null);
    active.set(id);
  };

  effect(() => {
    const id = active();
    if (!id) return;
    const timer = setTimeout(() => {
      finished.set(id);
      active.set(null);
    }, 800);
    return () => clearTimeout(timer);
  });

  effect(() => {
    const id = finished();
    if (!id) return;
    const timer = setTimeout(() => finished.set(null), 2400);
    return () => clearTimeout(timer);
  });

  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 430 }}>
      <Row>
        <SectionLabel>Next steps</SectionLabel>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">3 waiting</T>
      </Row>
      <Row gap={8} align="stretch">
        <Each of={colors()} key={(card) => card.id}>
          {(card) => {
            const c = card();
            const busy = active() === c.id;
            const done = finished() === c.id;
            return (
              <Panel
                pad={11}
                elevation="card"
                role="button"
                focusable
                accessibilityLabel={`Action: ${c.action}`}
                onPress={() => run(c.id)}
                style={{
                  flex: 1,
                  minWidth: 0,
                  minHeight: 158,
                  cursor: "pointer",
                  transitionProperty: "transform, opacity",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={{ transform: "translateY(-2px)" }}
                activeStyle={{ transform: "scale(0.985)", opacity: 0.9 }}
              >
                <Col gap={8} style={{ height: "100%" }}>
                  <View
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: ui().r.sm,
                      backgroundColor: c.bg,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name={c.icon} size={14} color={ui().c[c.tone] as string} />
                  </View>
                  <Col gap={1}>
                    <T size={12.5} weight={500} numberOfLines={2}>{c.title}</T>
                    <T size={10.5} tone="muted" numberOfLines={2}>{c.detail}</T>
                  </Col>
                  <View style={{ flex: 1 }} />
                  <View
                    style={{
                      height: 26,
                      borderRadius: ui().r.pill,
                      paddingHorizontal: 8,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                      backgroundColor: done ? ui().c.okBg : ui().c.surface,
                      boxShadow: done ? undefined : `inset 0 0 0 1px ${ui().c.line}`,
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                  >
                    {busy ? <Spinner size={10} /> : done ? <Icon name="check" size={11} tone="ok" /> : null}
                    {busy ? (
                      <T size={11.5} weight={500} tone="fg2" numberOfLines={1}>Working…</T>
                    ) : done ? (
                      <T size={11.5} weight={500} tone="ok" numberOfLines={1}>{c.done}</T>
                    ) : (
                      <T size={11.5} weight={500} tone="fg2" numberOfLines={1}>{c.action}</T>
                    )}
                  </View>
                </Col>
              </Panel>
            );
          }}
        </Each>
      </Row>
      {active() ? (
        <T size={11} tone="muted" style={{ textAlign: "center" }}>Running the action…</T>
      ) : finished() ? (
        <T size={11} tone="muted" style={{ textAlign: "center" }}>Done. The card settles back in a moment.</T>
      ) : (
        <T size={11} tone="muted" style={{ textAlign: "center" }}>Press a card to run its action.</T>
      )}
    </Col>
  );
}

/* ================================================================ Inline text diff */

interface DiffPart { text: string; mark?: boolean }
interface DiffChange { id: string; from: DiffPart[]; to: DiffPart[]; fromNo: string; toNo: string }

const CHANGES: DiffChange[] = [
  {
    id: "c1",
    fromNo: "41",
    toNo: "42",
    from: [{ text: "const discount = " }, { text: "0.1", mark: true }, { text: ";" }],
    to: [{ text: "const discount = " }, { text: "planRate(user)", mark: true }, { text: ";" }],
  },
  {
    id: "c2",
    fromNo: "44",
    toNo: "45",
    from: [{ text: "total = subtotal " }, { text: " * 0.9", mark: true }, { text: ";" }],
    to: [{ text: "total = subtotal " }, { text: "- credit(user)", mark: true }, { text: ";" }],
  },
];

/** The agent's edits to a file, as a unified diff: accept or reject each change, and fold the hunk away. */
export function InlineTextDiff() {
  const collapsed = signal(false);
  const decisions = signal<Record<string, "accepted" | "rejected">>({});

  const left = () => CHANGES.filter((c) => !decisions()[c.id]).length;
  const accepted = () => CHANGES.filter((c) => decisions()[c.id] === "accepted").length;
  const decide = (id: string, value: "accepted" | "rejected") => {
    if (decisions()[id]) return;
    decisions.update((list) => ({ ...list, [id]: value }));
  };

  const decideAll = (value: "accepted" | "rejected") => {
    if (left() === 0) return;
    decisions.set(Object.fromEntries(CHANGES.map((c) => [c.id, value])));
  };

  const code = (part: DiffPart, kind: "from" | "to", active: boolean) => (
    <T
      mono
      size={11.5}
      color={active ? (kind === "from" ? ui().c.del : ui().c.add) : ui().c.fg2}
      style={{
        lineHeight: 20,
        backgroundColor: part.mark ? ui().c.surface : undefined,
        textDecorationLine: part.mark ? "underline" : undefined,
        textDecorationColor: part.mark ? (kind === "from" ? ui().c.badMark : ui().c.okMark) : undefined,
      }}
    >
      {part.text}
    </T>
  );

  const line = (parts: DiffPart[], kind: "from" | "to", active: boolean, change: DiffChange) => (
    <Row
      gap={0}
      style={{
        minHeight: 20,
        paddingHorizontal: 8,
        backgroundColor: active ? (kind === "from" ? ui().c.badBg : ui().c.okBg) : "transparent",
        alignItems: "flex-start",
      }}
    >
      <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right", fontVariant: ["tabular-nums"] }}>
        {kind === "from" ? change.fromNo : change.toNo}
      </T>
      <T size={11.5} mono weight={500} color={kind === "from" ? ui().c.del : ui().c.add} style={{ width: 16, lineHeight: 20, textAlign: "center" }}>
        {kind === "from" ? "−" : "+"}
      </T>
      <Row gap={0} style={{ flex: 1, minWidth: 0, flexWrap: "wrap" }}>
        {parts.map((part) => code(part, kind, active))}
      </Row>
      {active && kind === "to" ? (
        <Row gap={1} style={{ flexShrink: 0, marginTop: 1 }}>
          <IconButton icon="check" size={20} label="Accept change" onPress={() => decide(change.id, "accepted")} />
          <IconButton icon="x" size={20} label="Reject change" onPress={() => decide(change.id, "rejected")} />
        </Row>
      ) : null}
    </Row>
  );

  return (
    <Panel pad={0} elevation="card" style={{ width: "100%", maxWidth: 430, overflow: "hidden" }}>
      <View style={{ padding: 14 }}>
        <Row gap={9}>
          <MarkTile icon="file" tone="fg2" size={30} />
          <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
            <T size={13.5} weight={500}>checkout.tsx</T>
            {left() === CHANGES.length ? (
              <T size={11.5} tone="muted">{left()} changes to review</T>
            ) : left() ? (
              <T size={11.5} tone="muted">{left()} of {CHANGES.length} left</T>
            ) : (
              <T size={11.5} tone="muted">{accepted()} accepted, {CHANGES.length - accepted()} rejected</T>
            )}
          </Col>
          {left() > 0 ? (
            <Row gap={6}>
              <Pill size="sm" variant="ghost" onPress={() => decideAll("rejected")}>
                Reject all
              </Pill>
              <Pill size="sm" variant="primary" onPress={() => decideAll("accepted")}>
                Accept all
              </Pill>
            </Row>
          ) : (
            <Pill size="sm" variant="line" onPress={() => { if (left() === 0) decisions.set({}); }}>Reset</Pill>
          )}
        </Row>
      </View>

      <Row
        role="button"
        focusable
        onPress={() => collapsed.set(!collapsed())}
        accessibilityState={{ expanded: !collapsed() }}
        gap={6}
        style={{
          paddingHorizontal: 14,
          height: 30,
          backgroundColor: ui().c.wash,
          borderTopWidth: 1,
          borderBottomWidth: collapsed() ? 0 : 1,
          borderColor: ui().c.line,
          cursor: "pointer",
        }}
        hoverStyle={{ backgroundColor: ui().c.row }}
      >
        <Icon name={collapsed() ? "chevron-right" : "chevron-down"} size={11} tone="muted" />
        <T size={11.5} tone="fg2">{collapsed() ? "Show hunk" : "Collapse hunk"}</T>
        <View style={{ flex: 1 }} />
        <T size={11} tone="muted" mono>+2 −2</T>
      </Row>

      <FoldArea open={!collapsed()}>
          <View style={{ paddingVertical: 6 }}>
            <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
              <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>40</T>
              <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>if (user.plan === "annual") {"{"}</T>
            </Row>
            <Each of={CHANGES} key={(c) => c.id}>
              {(change) => {
                const c = change();
                const d = decisions()[c.id];
                if (d === "accepted") {
                  return (
                    <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
                      <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{c.toNo}</T>
                      <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>{c.to.map((p) => p.text)}</T>
                      <Icon name="check" size={11} tone="ok" style={{ marginLeft: 6 }} />
                    </Row>
                  );
                }
                if (d === "rejected") {
                  return (
                    <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
                      <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{c.fromNo}</T>
                      <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20, textDecorationLine: "line-through" }}>{c.from.map((p) => p.text)}</T>
                      <Icon name="x" size={11} tone="muted" style={{ marginLeft: 6 }} />
                    </Row>
                  );
                }
                return (
                  <Col gap={0}>
                    {line(c.from, "from", true, c)}
                    {line(c.to, "to", true, c)}
                  </Col>
                );
              }}
            </Each>
            <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
              <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>46</T>
              <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>{"}"}</T>
            </Row>
          </View>
      </FoldArea>

      <View style={{ paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, borderColor: ui().c.line }}>
        <Row gap={6}>
          {left() === 0 ? <Icon name="check-circle" size={12} tone="ok" /> : <LiveDot color={ui().c.warnMark} />}
          {left() === 0 ? (
            <T size={11.5} tone="ok">All changes decided. Saved to Pricing v4.</T>
          ) : (
            <T size={11.5} tone="muted">Pick a change to accept or reject it.</T>
          )}
        </Row>
      </View>
    </Panel>
  );
}

/* ================================================================ Terminal stream */

interface TermLine { text: string; tone: "cmd" | "out" | "ok" | "dim" | "warn" }

const TERM_LINES: TermLine[] = [
  { text: "$ npm run build", tone: "cmd" },
  { text: "> acme@2.4.0 build", tone: "dim" },
  { text: "> tsc --noEmit && vite build", tone: "dim" },
  { text: "✓ 42 modules transformed.", tone: "ok" },
  { text: "dist/index.html   0.48 kB", tone: "out" },
  { text: "✓ built in 6.1s", tone: "ok" },
  { text: "$ git status --short", tone: "cmd" },
  { text: " M src/checkout.tsx", tone: "warn" },
  { text: " M src/PricingCard.tsx", tone: "warn" },
  { text: "✓ 2 files changed, ready to commit", tone: "ok" },
];

const TERM = {
  bg: "#151515",
  head: "#1b1b1b",
  line: "rgba(255,255,255,0.09)",
  fg: "#e8e8e8",
  dim: "#9a9a9a",
  faint: "#6c6c6c",
  blue: "#7db1ff",
  green: "#5ed48b",
  red: "#ff8a80",
  yellow: "#ffd479",
};

function TermControl(props: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Row
      role="button"
      focusable
      gap={5}
      onPress={props.onPress}
      style={{ height: 26, paddingHorizontal: 8, borderRadius: ui().r.pill, backgroundColor: "rgba(255,255,255,0.07)", cursor: "pointer" }}
      hoverStyle={{ backgroundColor: "rgba(255,255,255,0.14)" }}
      activeStyle={{ opacity: 0.7 }}
    >
      <Icon name={props.icon} size={11} color={TERM.fg} />
      <T size={11.5} color={TERM.fg}>{props.label}</T>
    </Row>
  );
}

/** A compact dark terminal: a command streams its log, a cursor blinks, and Stop and Copy sit in the header. */
export function TerminalStream(props: { cwd?: string }) {
  const shown = signal(2);
  const running = signal(true);
  const stopped = signal(false);
  const copied = signal(false);
  const elapsed = signal(0);

  effect(() => {
    if (!running()) return;
    if (reduceMotion()) {
      shown.set(TERM_LINES.length);
      running.set(false);
      return;
    }
    const id = setInterval(() => {
      const n = shown();
      if (n >= TERM_LINES.length) return;
      shown.set(n + 1);
      if (n + 1 >= TERM_LINES.length) running.set(false);
    }, 470);
    return () => clearInterval(id);
  });

  effect(() => {
    if (!running()) return;
    const id = setInterval(() => elapsed.update((n) => n + 100), 100);
    return () => clearInterval(id);
  });

  effect(() => {
    if (!copied()) return;
    const id = setTimeout(() => copied.set(false), 1400);
    return () => clearTimeout(id);
  });

  const copy = () => {
    if (copied()) return;
    Clipboard.writeText(TERM_LINES.map((l) => l.text).join("\n"));
    copied.set(true);
  };

  const stopRun = () => {
    if (!running() || stopped()) return;
    running.set(false);
    stopped.set(true);
  };

  const restart = () => {
    if (running()) return;
    shown.set(2);
    elapsed.set(0);
    stopped.set(false);
    copied.set(false);
    running.set(true);
  };

  const state = () => (running() ? "running" : stopped() ? "stopped" : "passed");
  const commandsRun = () => TERM_LINES.slice(0, shown()).filter((line) => line.tone === "cmd").length;
  const visible = () =>
    TERM_LINES.slice(0, shown())
      .map((line, index) => ({ line, index }))
      .slice(-7);

  const lineColor = (tone: TermLine["tone"]) =>
    tone === "cmd" ? TERM.fg : tone === "ok" ? TERM.green : tone === "warn" ? TERM.yellow : tone === "dim" ? TERM.faint : TERM.dim;

  return (
    <View
      style={{
        width: "100%",
        maxWidth: 430,
        borderRadius: ui().r.card,
        backgroundColor: TERM.bg,
        overflow: "hidden",
        boxShadow: ui().style === "blueprint" ? "0 0 0 1px rgba(0,0,0,0.5)" : ui().shadow.lift,
      }}
    >
      <Row
        gap={8}
        style={{
          height: 44,
          paddingHorizontal: 14,
          backgroundColor: TERM.head,
          borderBottomWidth: 1,
          borderColor: TERM.line,
        }}
      >
        <Icon name="terminal" size={14} color={TERM.dim} />
        <T size={11.5} mono color={TERM.dim} numberOfLines={1} style={{ flexShrink: 1 }}>{props.cwd ?? "~/acme/web"}</T>
        <Row gap={5} style={{ flexShrink: 0 }}>
          {running() ? <Spinner size={9} color={TERM.green} /> : stopped() ? <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: TERM.red }} /> : <Icon name="check" size={11} color={TERM.green} />}
          {running() ? (
            <T size={11} mono color={TERM.green}>Running · {clock(elapsed())}</T>
          ) : stopped() ? (
            <T size={11} mono color={TERM.red}>Stopped</T>
          ) : (
            <T size={11} mono color={TERM.green}>Passed · 6.1s</T>
          )}
        </Row>
        <View style={{ flex: 1 }} />
        {running() ? (
          <TermControl icon="stop" label="Stop" onPress={stopRun} />
        ) : (
          <TermControl icon="refresh" label="Run" onPress={restart} />
        )}
        {copied() ? (
          <TermControl icon="check" label="Copied" onPress={copy} />
        ) : (
          <TermControl icon="copy" label="Copy" onPress={copy} />
        )}
      </Row>

      <View style={{ paddingVertical: 8, paddingHorizontal: 14, minHeight: 168 }}>
        <Each of={visible()} key={(entry) => entry.index}>
          {(entry, i) => {
            const item = entry();
            const l = item.line;
            const active = running() && item.index === shown() - 1;
            const mono = { fontFamily: ui().mono, fontSize: 11.5, lineHeight: 19 };
            return (
              <Reveal delay={staggerDelay(i())}>
                {l.tone === "cmd" ? (
                  <Row gap={7} style={{ minHeight: 19 }}>
                    <T size={11.5} mono weight={500} color={TERM.green} style={{ lineHeight: 19 }}>$</T>
                    {active ? (
                      <Shimmer style={[mono, { fontWeight: 500 }]}>{l.text.slice(2)}</Shimmer>
                    ) : (
                      <T size={11.5} mono weight={500} color={TERM.fg} style={{ lineHeight: 19 }}>{l.text.slice(2)}</T>
                    )}
                  </Row>
                ) : active ? (
                  <Shimmer style={mono}>{l.text}</Shimmer>
                ) : (
                  <T size={11.5} mono color={lineColor(l.tone)} style={{ lineHeight: 19 }}>{l.text}</T>
                )}
              </Reveal>
            );
          }}
        </Each>
        <Row gap={6} style={{ minHeight: 19, alignItems: "center" }}>
          <T size={11.5} mono color={TERM.green} style={{ lineHeight: 19 }}>$</T>
          <View
            style={{
              width: 7,
              height: 13,
              backgroundColor: running() ? TERM.green : TERM.faint,
              opacity: 1,
              animationName: running() && !reduceMotion() ? "pulse" : "none",
              animationDuration: 1000,
              animationIterationCount: "infinite",
              animationTimingFunction: "linear",
            }}
          />
        </Row>
      </View>

      <Row
        gap={7}
        style={{
          height: 34,
          paddingHorizontal: 14,
          backgroundColor: "rgba(255,255,255,0.035)",
          borderTopWidth: 1,
          borderColor: TERM.line,
        }}
      >
        <Icon name={state() === "passed" ? "check-circle" : stopped() ? "alert" : "activity"} size={12} color={state() === "passed" ? TERM.green : stopped() ? TERM.red : TERM.dim} />
        {state() === "running" ? (
          <T size={11} mono color={TERM.dim} accessibilityLiveRegion="polite">Streaming {shown()} of {TERM_LINES.length} lines</T>
        ) : stopped() ? (
          <T size={11} mono color={TERM.dim} accessibilityLiveRegion="polite">Stopped after {commandsRun()} {commandsRun() === 1 ? "command" : "commands"}</T>
        ) : (
          <T size={11} mono color={TERM.dim} accessibilityLiveRegion="polite">Ran 2 commands in 6.1s</T>
        )}
        <View style={{ flex: 1 }} />
        {copied() ? (
          <T size={10.5} mono color={TERM.faint}>copied to clipboard</T>
        ) : (
          <T size={10.5} mono color={TERM.faint}>utf-8</T>
        )}
      </Row>
    </View>
  );
}

/* ================================================================ Citation hover card */

interface CitationSource {
  mark: string;
  color: string;
  ink: string;
  site: string;
  title: string;
  quote: { text: string; mark?: boolean }[];
  meta: string;
}

/** An answer with numbered citations; pointing at or focusing one opens its source card. */
export function CitationHoverCard() {
  const sources = (): CitationSource[] => [
    {
      mark: "B",
      color: ui().c.pb,
      ink: "#ffffff",
      site: "baymard.com",
      title: "Pricing page UX benchmark",
      quote: [
        { text: "Of 64 SaaS sites tested, those leading with the annual plan saw " },
        { text: "a 12 to 20% higher trial to paid rate", mark: true },
        { text: " than monthly first layouts." },
      ],
      meta: "Read 4 days ago",
    },
    {
      mark: "C",
      color: ui().c.pr,
      ink: "#ffffff",
      site: "cxl.com",
      title: "Price anchoring in plan selection",
      quote: [
        { text: "When the monthly price stayed visible with a strike through, " },
        { text: "annual selection rose by a further 9 points", mark: true },
        { text: " in the anchored group." },
      ],
      meta: "Read 4 days ago",
    },
    {
      mark: "CSV",
      color: ui().c.pm,
      ink: "#ffffff",
      site: "Drive",
      title: "Q3 conversion export.csv",
      quote: [
        { text: "Rows 412 to 480: " },
        { text: "trial to paid moves from 18.6% to 26.3%", mark: true },
        { text: " between Sep 18 and Oct 17." },
      ],
      meta: "Your file",
    },
  ];

  const open = signal(0);
  const opened = signal(false);
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  const cancelHide = () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = undefined;
  };
  const scheduleHide = () => {
    cancelHide();
    hideTimer = setTimeout(() => open.set(-1), 160);
  };

  effect(() => () => cancelHide());

  effect(() => {
    if (!opened()) return;
    const id = setTimeout(() => opened.set(false), 1400);
    return () => clearTimeout(id);
  });

  const cite = (n: number) => {
    const i = n - 1;
    return (
      <View
        role="button"
        focusable
        accessibilityLabel={`Source ${n}: ${sources()[i].title}`}
        onPress={() => { cancelHide(); open.set(open() === i ? -1 : i); }}
        onMouseEnter={() => { cancelHide(); open.set(i); }}
        onMouseLeave={scheduleHide}
        onFocus={() => { cancelHide(); open.set(i); }}
        onBlur={scheduleHide}
        onKeyDown={(e) => { if (e.key === "Escape") open.set(-1); }}
        style={{
          minWidth: 18,
          height: 18,
          paddingHorizontal: 5,
          marginHorizontal: 2,
          borderRadius: ui().r.xs,
          backgroundColor: open() === i ? ui().c.accentBg : ui().c.chip,
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transitionProperty: "background-color",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        }}
        hoverStyle={{ backgroundColor: ui().c.accentBg }}
      >
        <T size={10.5} weight={500} color={open() === i ? ui().c.accentFg : ui().c.fg2} style={{ lineHeight: 18 }}>{n}</T>
      </View>
    );
  };

  const segment = (text: string) => <T size={13} style={{ lineHeight: 20 }}>{text}</T>;
  const source = () => sources()[Math.max(0, open())];

  return (
    <View style={{ width: "100%", maxWidth: 410, position: "relative", minHeight: 280 }}>
      <Col gap={2}>
        <Row gap={0} wrap>
          {segment("Teams that show the annual price first see higher paid conversion")}
          {cite(1)}
          {segment(", and the effect is stronger when the monthly price stays visible beside it")}
          {cite(2)}
          {segment(".")}
        </Row>
        <Row gap={0} wrap>
          {segment("Your own data shows the same pattern since the September update")}
          {cite(3)}
          {segment(".")}
        </Row>
      </Col>

      <View
        onMouseEnter={cancelHide}
        onMouseLeave={scheduleHide}
        onKeyDown={(e) => { if (e.key === "Escape") open.set(-1); }}
        style={{ position: "absolute", left: 0, right: 0, top: 74, zIndex: 30 }}
      >
        {open() >= 0 ? (
          <Each of={[open()]} key={(i) => i}>
            {() => (
              <Reveal>
                <View style={{ width: "100%", maxWidth: 320 }}>
                  <Panel pad={14} elevation="pop" style={{ width: "100%" }}>
                    <Row gap={8}>
                      <View
                        style={{
                          width: 22,
                          height: 22,
                          borderRadius: ui().r.sm,
                          backgroundColor: source().color,
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <T size={9} weight={500} color={source().ink}>{source().mark}</T>
                      </View>
                      <T size={11.5} tone="muted" style={{ flex: 1 }}>{source().site}</T>
                    </Row>
                    <T size={13} weight={500} style={{ marginTop: 8 }}>{source().title}</T>
                    <Row gap={0} align="stretch" style={{ marginTop: 6 }}>
                      <View style={{ width: 2, backgroundColor: ui().c.faint, marginRight: 9, flexShrink: 0 }} />
                      <T size={12} tone="fg2" style={{ flex: 1, lineHeight: 19 }}>
                        {source().quote.map((part) => (
                          <T
                            size={12}
                            tone={part.mark ? "accentFg" : "fg2"}
                            style={{
                              backgroundColor: part.mark ? ui().c.sel : undefined,
                              borderRadius: 3,
                            }}
                          >
                            {part.text}
                          </T>
                        ))}
                      </T>
                    </Row>
                    <Row style={{ marginTop: 10, paddingTop: 9, borderTopWidth: 1, borderColor: ui().c.line }}>
                      <T size={11} tone="muted" style={{ flex: 1 }}>{source().meta}</T>
                      <Row
                        role="button"
                        focusable
                        gap={4}
                        onPress={() => { if (!opened()) opened.set(true); }}
                        style={{ cursor: "pointer" }}
                      >
                        {opened() ? (
                          <T size={11.5} weight={500} tone="accentFg">Opened</T>
                        ) : (
                          <T size={11.5} weight={500} tone="accentFg">Open source</T>
                        )}
                        {opened() ? <Icon name="check" size={11} tone="accentFg" /> : <Icon name="external" size={11} tone="accentFg" />}
                      </Row>
                    </Row>
                  </Panel>
                </View>
              </Reveal>
            )}
          </Each>
        ) : (
          <View style={{ height: 52, borderRadius: ui().r.card, backgroundColor: ui().c.wash, boxShadow: `inset 0 0 0 1px ${ui().c.line}`, alignItems: "center", justifyContent: "center" }}>
            <T size={11.5} tone="muted">Hover or focus a citation to see its source.</T>
          </View>
        )}
      </View>
    </View>
  );
}

/* ================================================================ Source stack */

interface StackSource { kind: string; title: string; host: string; relevance: number; mark: string; color: string; ink: string }

const STACK: StackSource[] = [
  { kind: "web", title: "Baymard: pricing page UX", host: "baymard.com", relevance: 0.92, mark: "B", color: "#126fe6", ink: "#ffffff" },
  { kind: "web", title: "Annual vs monthly anchoring study", host: "cxl.com", relevance: 0.88, mark: "C", color: "#ce1141", ink: "#ffffff" },
  { kind: "file", title: "Q3 conversion export.csv", host: "Drive", relevance: 0.84, mark: "CSV", color: "#0c7a38", ink: "#ffffff" },
  { kind: "figma", title: "Pricing v4, frame 2", host: "Figma", relevance: 0.8, mark: "F", color: "#7314fa", ink: "#ffffff" },
  { kind: "web", title: "Stripe billing docs", host: "stripe.com", relevance: 0.66, mark: "S", color: "#c6107e", ink: "#ffffff" },
];

const FILTERS = [
  { value: "all", label: "All" },
  { value: "web", label: "Web" },
  { value: "file", label: "Files" },
  { value: "figma", label: "Figma" },
];

/** Everything the agent read as a small stack of source cards; hover fans them out, a card opens the list. */
export function SourceStack() {
  const hovered = signal(false);
  const selected = signal(0);
  const opened = signal(false);
  const filter = signal("all");
  const interacted = signal(false);

  effect(() => {
    if (interacted()) return;
    if (reduceMotion()) {
      opened.set(true);
      return;
    }
    const id = setTimeout(() => opened.set(true), 900);
    return () => clearTimeout(id);
  });

  const fanned = () => hovered() || opened();
  const items = () => STACK.filter((s) => filter() === "all" || s.kind === filter());

  const select = (i: number) => {
    if (!Number.isInteger(i) || i < 0 || i >= STACK.length) return;
    selected.set(i);
  };

  const pick = (i: number) => {
    if (!Number.isInteger(i) || i < 0 || i >= STACK.length) return;
    interacted.set(true);
    if (selected() === i) opened.set(!opened());
    else {
      selected.set(i);
      opened.set(true);
    }
  };

  return (
    <View
      style={{ width: "100%", maxWidth: 410 }}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
    >
      <T size={12.5} tone="fg2" style={{ lineHeight: 19, marginBottom: 10 }}>
        Annual plans convert about 18% better when the monthly price is shown crossed out next to them.
      </T>

      <View style={{ height: 88, position: "relative" }}>
        <Each of={STACK.slice(0, 3)} key={(s) => s.title}>
          {(source, i) => {
            const s = source();
            const on = selected() === i();
            return (
              <View
                role="button"
                focusable
                accessibilityLabel={`${s.title}, ${s.host}`}
                onPress={() => pick(i())}
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  width: 126,
                  height: 78,
                  padding: 9,
                  borderRadius: ui().r.card,
                  backgroundColor: ui().c.surface,
                  boxShadow: on && fanned() ? `inset 0 0 0 1.5px ${ui().c.accentMark}, ${ui().shadow.card}` : ui().shadow.card,
                  zIndex: on ? 6 : 4 - i(),
                  cursor: "pointer",
                  transform: fanned()
                    ? [{ translateX: i() * 136 }, { rotate: 0 }]
                    : [{ translateX: i() * 14 }, { translateY: i() * 6 }, { rotate: (i() - 1) * 2.4 }],
                  transitionProperty: "transform, box-shadow",
                  transitionDuration: ui().motion.slow,
                  transitionTimingFunction: ui().motion.ease,
                }}
              >
                <Col gap={6}>
                  <Row gap={6}>
                    <View
                      style={{
                        width: 20,
                        height: 20,
                        borderRadius: ui().r.xs,
                        backgroundColor: ui().style === "studio" ? ui().c.chip : s.color,
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      <T size={8.5} weight={500} color={ui().style === "studio" ? ui().c.fg2 : s.ink}>{s.mark}</T>
                    </View>
                    <T size={10.5} tone="muted" numberOfLines={1} style={{ flex: 1 }}>{s.host}</T>
                  </Row>
                  <T size={11.5} weight={500} numberOfLines={2} style={{ lineHeight: 15 }}>{s.title}</T>
                </Col>
              </View>
            );
          }}
        </Each>
      </View>

      <Row gap={6} style={{ marginTop: 2 }}>
        <Row
          role="button"
          focusable
          gap={5}
          onPress={() => { interacted.set(true); opened.set(!opened()); }}
          accessibilityState={{ expanded: opened() }}
          style={{ height: 28, paddingHorizontal: 9, borderRadius: ui().r.pill, backgroundColor: ui().c.chip, cursor: "pointer" }}
          hoverStyle={{ backgroundColor: ui().c.hover }}
        >
          <Row gap={-5} style={{ paddingLeft: 5 }}>
            {STACK.slice(0, 3).map((s) => (
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: ui().style === "studio" ? ui().c.chip : s.color,
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: `0 0 0 2px ${ui().c.chip}`,
                }}
              >
                <T size={8} weight={500} color={ui().style === "studio" ? ui().c.fg2 : s.ink}>{s.mark[0]}</T>
              </View>
            ))}
          </Row>
          <T size={11.5} tone="fg2">{`${STACK.length} sources`}</T>
          <Icon name="chevron-down" size={10} tone="muted" />
        </Row>
        <View style={{ flex: 1 }} />
        {fanned() ? (
          <T size={10.5} tone="muted">Click a card for its list</T>
        ) : (
          <T size={10.5} tone="muted">Hover to fan</T>
        )}
      </Row>

      <FoldArea open={opened()}>
          <Panel pad={10} elevation="card" tone="wash" style={{ marginTop: 9 }}>
            <Col gap={8}>
              <Row gap={6} wrap>
                <T size={10.5} tone="muted" caps style={{ letterSpacing: 0.6 }}>Sources</T>
                <View style={{ flex: 1 }} />
                <Each of={FILTERS} key={(f) => f.value}>
                  {(option) => {
                    const f = option();
                    return (
                      <Chip size="sm" active={filter() === f.value} onPress={() => filter.set(f.value)}>
                        {f.label}
                      </Chip>
                    );
                  }}
                </Each>
              </Row>
              <Each of={items()} key={(s) => s.title}>
                {(source) => {
                  const s = source();
                  const i = STACK.findIndex((x) => x.title === s.title);
                  return (
                    <Row
                      role="button"
                      focusable
                      gap={8}
                      onPress={() => select(i)}
                      style={{
                        height: 30,
                        marginHorizontal: -5,
                        paddingHorizontal: 5,
                        borderRadius: ui().r.sm,
                        backgroundColor: selected() === i ? ui().c.accentBg : "transparent",
                        cursor: "pointer",
                        transitionProperty: "background-color",
                        transitionDuration: ui().motion.fast,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                      hoverStyle={{ backgroundColor: selected() === i ? ui().c.accentBg : ui().c.row }}
                    >
                      <View
                        style={{
                          width: 20,
                          height: 20,
                          borderRadius: ui().r.xs,
                          backgroundColor: ui().style === "studio" ? ui().c.chip : s.color,
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <T size={8} weight={500} color={ui().style === "studio" ? ui().c.fg2 : s.ink}>{s.mark}</T>
                      </View>
                      <T size={12} style={{ flex: 1 }} numberOfLines={1}>{s.title}</T>
                      <T size={10.5} tone="muted" numberOfLines={1}>{`· ${s.host}`}</T>
                      <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: ui().c.rail, overflow: "hidden" }}>
                        <View style={{ width: `${Math.round(s.relevance * 100)}%`, height: 4, borderRadius: 2, backgroundColor: ui().c.accentMark }} />
                      </View>
                      <IconButton
                        icon="external"
                        size={22}
                        label={`Open ${s.title}`}
                        onPress={() => select(i)}
                      />
                    </Row>
                  );
                }}
              </Each>
            </Col>
          </Panel>
      </FoldArea>
    </View>
  );
}

/* ================================================================ demos */

export const PlanReviewDemo = PlanReview;
export const PermissionGateDemo = PermissionGate;
export const DecisionPromptDemo = DecisionPrompt;
export const ActionCardsDemo = ActionCards;
export const InlineTextDiffDemo = InlineTextDiff;
export const TerminalStreamDemo = TerminalStream;
export const CitationHoverCardDemo = CitationHoverCard;
export const SourceStackDemo = SourceStack;
