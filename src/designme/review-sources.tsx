import { Clipboard, Scroll, View, effect, signal, reduceMotion, untracked, type JSX, type StyleProp, type ViewStyle } from "nsh";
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
import { modeSignal, ui } from "../theme";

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

export type StepState = "run" | "retry" | "done";
export interface PlanStep {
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

export type PlanReviewPhase = "review" | "running" | "done";
export type PlanReviewAction =
  | "approve"
  | "stop"
  | "see-changes"
  | "ask-changes"
  | "add-step"
  | "toggle-comments"
  | "skip-step"
  | "edit-step"
  | "reply";

export interface PlanReviewProps {
  title?: string;
  steps?: PlanStep[];
  initialPhase?: PlanReviewPhase;
  onChange?: (steps: PlanStep[]) => void;
  onApprove?: (steps: PlanStep[]) => void;
  onStop?: () => void;
  onAction?: (action: PlanReviewAction, steps: PlanStep[]) => void;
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
export function PlanReview(props: PlanReviewProps) {
  const baseSteps = props.steps ?? PLAN;
  const steps = signal<PlanStep[]>(baseSteps.map((step) => ({ ...step, comments: step.comments.map((c) => ({ ...c })) })));
  const phase = signal<PlanReviewPhase>(props.initialPhase ?? "review");
  const note = signal(phase() === "review" ? "Click a step to edit it" : "");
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

  const emit = (action: PlanReviewAction) => {
    untracked(() => props.onAction?.(action, steps()));
  };

  const changed = (action: PlanReviewAction) => {
    untracked(() => {
      props.onChange?.(steps());
      props.onAction?.(action, steps());
    });
  };

  const saveEdit = (step: PlanStep) => {
    const text = draft().trim();
    if (!text) return;
    update(step.id, {
      text,
      editing: false,
      edited: text !== (baseSteps.find((p) => p.id === step.id)?.text ?? text),
    });
    changed("edit-step");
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
    untracked(() => props.onApprove?.(steps()));
    changed("approve");
  };

  const stop = () => {
    if (phase() !== "running" || stopped()) return;
    stopped.set(true);
    phase.set("done");
    note.set("Stopped, progress kept");
    meta.set(clock(elapsed()));
    untracked(() => props.onStop?.());
    emit("stop");
  };

  const appendReply = (id: string) => {
    const text = reply().trim();
    if (!text || text.length > 240) return;
    steps.update((list) =>
      list.map((s) => (s.id === id ? { ...s, comments: [...s.comments, { who: "Y", text }] } : s)),
    );
    reply.set("");
    changed("reply");
  };

  return (
    <Panel pad={16} elevation="card" style={{ width: "100%", maxWidth: 430 }}>
      <Row gap={10} style={{ alignItems: "flex-start" }}>
        <View style={{ marginTop: 2 }}>
          <MarkTile icon="spark" tone="accentFg" />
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
          {(step, index) => {
            const s = step();
            const n = () => steps().filter((x) => !x.skipped).findIndex((x) => x.id === s.id) + 1;
            return (
              <Reveal delay={staggerDelay(index())}>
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
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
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
                      <Reveal>
                      <Row gap={6}>
                        <Field
                          value={draft()}
                          onChange={draft.set}
                          onSubmit={() => saveEdit(s)}
                          style={{ flex: 1, minHeight: 32 }}
                        />
                        <Pill
                          size="sm"
                          variant="soft"
                          onPress={() => saveEdit(s)}
                        >
                          Save
                        </Pill>
                      </Row>
                      </Reveal>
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
                            transitionProperty: "color",
                            transitionDuration: ui().motion.fast,
                            transitionTimingFunction: ui().motion.ease,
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
                      icon="comment"
                      size={26}
                      label={s.open ? "Hide comments" : "Show comments"}
                      onPress={() => {
                        update(s.id, { open: !s.open });
                        emit("toggle-comments");
                      }}
                    />
                    <Checkbox
                      checked={!s.skipped}
                      label={s.skipped ? "Include step" : "Skip step"}
                      onChange={() => {
                        update(s.id, { skipped: !s.skipped });
                        changed("skip-step");
                      }}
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
                          {(comment, commentIndex) => (
                            <Reveal delay={staggerDelay(commentIndex())}>
                            <Row gap={7} style={{ alignItems: "flex-start" }}>
                              <Avatar initials={comment().who} size={18} color={comment().who === "Y" ? "l" : "b"} />
                              <T size={11.5} tone="fg2" style={{ flex: 1 }}>{comment().text}</T>
                            </Row>
                            </Reveal>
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
              </Reveal>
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
            changed("add-step");
          }}
          style={{
            marginTop: 2,
            marginHorizontal: -8,
            paddingHorizontal: 8,
            height: 30,
            borderRadius: ui().r.sm,
            cursor: "pointer",
            transitionProperty: "background-color",
            transitionDuration: ui().motion.fast,
            transitionTimingFunction: ui().motion.ease,
          }}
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
              <Pill size="sm" variant="ghost" onPress={() => { note.set("Tell the agent what to change in chat"); emit("ask-changes"); }}>Ask for changes</Pill>
              <Pill size="sm" variant="primary" onPress={approve}>Approve plan</Pill>
            </>
          ) : phase() === "running" ? (
            <Pill size="sm" variant="ghost" icon="stop" onPress={stop}>Stop</Pill>
          ) : (
            <Pill size="sm" variant="line" icon="eye" onPress={() => { note.set("Opening every change…"); emit("see-changes"); }}>See changes</Pill>
          )}
        </Row>
      </View>
    </Panel>
  );
}

/* ================================================================ Permission gate */

export type PermissionStatus = "asking" | "allowed" | "denied";
export interface Scope { key: string; label: string; detail: string; risk?: string }
export interface PermissionDuration { value: string; detail: string }
export interface PermissionGateState {
  selected: string[];
  duration: string;
  status: PermissionStatus;
  remaining: number;
}
export type PermissionAction = "toggle-scope" | "set-duration" | "allow" | "deny" | "revoke" | "undo";

export interface PermissionGateProps {
  title?: string;
  description?: string;
  scopes?: Scope[];
  durations?: PermissionDuration[];
  initialSelected?: string[];
  initialDuration?: string;
  initialStatus?: PermissionStatus;
  expiresIn?: number;
  onAllow?: (selection: { scopes: string[]; duration: string }) => void;
  onDeny?: () => void;
  onRevoke?: () => void;
  onChange?: (state: PermissionGateState) => void;
  onAction?: (action: PermissionAction, state: PermissionGateState) => void;
}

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
export function PermissionGate(props: PermissionGateProps) {
  const scopes = props.scopes ?? SCOPES;
  const durations = props.durations ?? DURATIONS;
  const expiresIn = props.expiresIn ?? 30;
  const picked = signal<string[]>(
    (props.initialSelected ?? []).filter((key) => scopes.some((scope) => scope.key === key)),
  );
  const status = signal<PermissionStatus>(props.initialStatus ?? "asking");
  const duration = signal(
    props.initialDuration
      ?? durations.find((d) => d.value === "Session")?.value
      ?? durations[0]?.value
      ?? "Session",
  );
  const menu = signal(false);
  const remaining = signal(expiresIn);

  const snapshot = (): PermissionGateState => ({
    selected: picked(),
    duration: duration(),
    status: status(),
    remaining: remaining(),
  });

  const notify = (action: PermissionAction) => {
    const state = snapshot();
    untracked(() => {
      props.onChange?.(state);
      props.onAction?.(action, state);
    });
  };

  effect(() => {
    if (status() !== "allowed") return;
    const id = setInterval(() => remaining.update((n) => (n > 0 ? n - 1 : 0)), 1000);
    return () => clearInterval(id);
  });

  const toggle = (key: string) => {
    if (status() !== "asking" || !scopes.some((scope) => scope.key === key)) return;
    picked.update((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...scopes.map((s) => s.key).filter((k) => k === key || list.includes(k))]));
    notify("toggle-scope");
  };

  const setDuration = (value: string) => {
    if (status() !== "asking") return;
    duration.set(value);
    menu.set(false);
    notify("set-duration");
  };

  const allow = () => {
    if (status() !== "asking" || !picked().length) return;
    remaining.set(expiresIn);
    menu.set(false);
    status.set("allowed");
    untracked(() => props.onAllow?.({ scopes: picked(), duration: duration() }));
    notify("allow");
  };

  const deny = () => {
    if (status() !== "asking") return;
    menu.set(false);
    status.set("denied");
    untracked(() => props.onDeny?.());
    notify("deny");
  };

  const revoke = () => {
    if (status() !== "allowed") return;
    status.set("asking");
    remaining.set(expiresIn);
    picked.set([]);
    untracked(() => props.onRevoke?.());
    notify("revoke");
  };

  const undo = () => {
    if (status() !== "denied") return;
    status.set("asking");
    picked.set([]);
    notify("undo");
  };

  return (
    <Panel pad={16} elevation="card" style={{ width: "100%", maxWidth: 410, position: "relative" }}>
      <Row gap={12}>
        <MarkTile icon="figma" tone="fg2" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{props.title ?? "Allow the agent to edit Figma?"}</T>
          <T size={12.5} tone="muted">{props.description ?? "It needs this to update the pricing frames."}</T>
        </Col>
        {status() === "allowed" ? (
          <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.okMark }} />
        ) : null}
      </Row>

      {status() === "asking" ? (
        <Reveal>
        <View>
          <Col gap={1} style={{ marginTop: 12, marginHorizontal: -8 }}>
            <Each of={scopes} key={(s) => s.key}>
              {(scope) => {
                const s = scope();
                const on = () => picked().includes(s.key);
                return (
                  <Row
                    gap={12}
                    onPress={() => toggle(s.key)}
                    role="checkbox"
                    accessibilityState={{ checked: on() }}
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
                    <Checkbox checked={on()} onChange={() => toggle(s.key)} style={{ width: 18, height: 18, pointerEvents: "none" }} />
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
                style={{
                  height: 28,
                  paddingHorizontal: 9,
                  borderRadius: ui().r.pill,
                  cursor: "pointer",
                  transitionProperty: "background-color",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={{ backgroundColor: ui().c.row }}
              >
                <T size={12.5} tone="fg2">For {duration().toLowerCase()}</T>
                <Icon name="chev-d" size={11} tone="muted" />
              </Row>
              <View style={{ flex: 1 }} />
              <Pill size="sm" variant="ghost" onPress={deny}>Not now</Pill>
              <Pill size="sm" variant="primary" disabled={!picked().length} onPress={allow}>
                {picked().length ? <>Allow {picked().length} {picked().length === 1 ? "scope" : "scopes"}</> : "Pick a scope"}
              </Pill>
            </Row>
          </View>
        </View>
        </Reveal>
      ) : status() === "allowed" ? (
        <Reveal>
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
                onPress={revoke}
              >
                Revoke
              </Pill>
            </Row>
          </View>
          <ProgressBar value={expiresIn > 0 ? (remaining() / expiresIn) * 100 : 0} height={3} color={ui().c.okMark} />
        </Col>
        </Reveal>
      ) : (
        <Reveal>
        <Col gap={9} style={{ marginTop: 12 }}>
          <View style={{ borderRadius: ui().r.inner, backgroundColor: ui().c.chip, padding: 10 }}>
            <Row gap={10}>
              <MarkTile icon="info" tone="fg2" size={28} />
              <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                <T size={13.5} weight={500}>The agent will skip these changes</T>
                <T size={11.5} tone="muted">Nothing was allowed.</T>
              </Col>
              <Pill size="sm" variant="line" onPress={undo}>Undo</Pill>
            </Row>
          </View>
        </Col>
        </Reveal>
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
          <Each of={durations} key={(d) => d.value}>
            {(option) => {
              const d = option();
              const on = () => duration() === d.value;
              return (
                <Row
                  role="menuitemradio"
                  focusable
                  accessibilityState={{ checked: on() }}
                  onPress={() => setDuration(d.value)}
                  gap={8}
                  style={{
                    minHeight: 34,
                    paddingHorizontal: 8,
                    borderRadius: ui().r.sm,
                    cursor: "pointer",
                    transitionProperty: "background-color",
                    transitionDuration: ui().motion.fast,
                    transitionTimingFunction: ui().motion.ease,
                  }}
                  hoverStyle={{ backgroundColor: ui().c.row }}
                >
                  <Col gap={0} style={{ flex: 1 }}>
                    <T size={12.5}>{d.value}</T>
                    <T size={10.5} tone="muted">{d.detail}</T>
                  </Col>
                  {on() ? <Icon name="check" size={12} tone="accentFg" /> : null}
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

export interface DecisionOption {
  label: string;
  detail?: string;
  recommended?: boolean;
  /** Stable machine value for the choice; indices remain the answer keys. */
  value?: string;
}
export interface DecisionQuestion {
  label: string;
  question: string;
  options: DecisionOption[];
  id?: string;
  description?: string;
  /** Multiple options can be chosen before submitting. */
  multiple?: boolean;
  /** Adds a free-text input (also shown when options is empty). */
  allowFreeform?: boolean;
  /** true blocks submit until a choice or free text is present; false allows Skip. */
  required?: boolean;
}
export interface DecisionAnswer {
  chosen: number[];
  freeform?: string;
  skipped?: boolean;
}
export interface DecisionPromptProps {
  questions?: DecisionQuestion[];
  initialQuestion?: number;
  initialSelection?: number;
  startDelayMs?: number;
  /** Controlled state: parent owns index/answers/done and advances them via callbacks. */
  index?: number;
  answers?: DecisionAnswer[];
  done?: boolean;
  cancelLabel?: string;
  submitLabel?: string;
  onSelect?: (optionIndex: number, question: DecisionQuestion) => void;
  onAnswer?: (question: DecisionQuestion, choice: number | null, answers: (number | null)[]) => void;
  onComplete?: (answers: (number | null)[]) => void;
  onChange?: (answers: (number | null)[], current: number) => void;
  onReset?: () => void;
  /** Fires immediately with the full answer list, including multi-select and free text. */
  onChosenChange?: (answers: DecisionAnswer[]) => void;
  /** Fires when the controlled index should move (Continue / Back / Edit answers). */
  onIndexChange?: (index: number) => void;
  onCancel?: () => void;
}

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
export function DecisionPrompt(props: DecisionPromptProps) {
  const questions = (): DecisionQuestion[] => (props.questions?.length ? props.questions : QUESTIONS);
  const recommended = (question: DecisionQuestion) => {
    const index = question.options.findIndex((option) => option.recommended);
    return index < 0 ? 0 : index;
  };
  const initialAt = Math.min(Math.max(props.initialQuestion ?? 0, 0), questions().length - 1);
  const initialSel = Math.min(
    Math.max(props.initialSelection ?? recommended(questions()[initialAt]), 0),
    Math.max(0, questions()[initialAt].options.length - 1),
  );
  const at = signal(initialAt);
  const sel = signal(initialSel);
  const picked = signal<number[]>([]);
  const freeform = signal("");
  const answers = signal<DecisionAnswer[]>(Array.from({ length: initialAt }, () => ({ chosen: [], skipped: true })));
  const done = signal(false);
  const started = signal(false);
  const controlledIndex = () => props.index !== undefined;
  const controlledAnswers = () => props.answers !== undefined;
  const controlledDone = () => props.done !== undefined;
  const current = () => Math.min(Math.max(controlledIndex() ? props.index! : at(), 0), questions().length - 1);
  const isDone = () => (controlledDone() ? props.done! : done());
  const answerList = () => (controlledAnswers() ? props.answers! : answers());
  const answerAt = (i: number) => answerList()[i];
  const q = () => questions()[current()];
  /** Everything typed/selected on the current question, from props when controlled. */
  const draftAnswer = (): DecisionAnswer => {
    if (controlledAnswers()) return answerAt(current()) ?? { chosen: [], skipped: true };
    const stored = answers()[current()];
    const chosen = picked().length ? picked() : stored?.chosen?.length ? stored.chosen : sel() >= 0 ? [sel()] : [];
    return { chosen, freeform: freeform(), skipped: false };
  };
  const legacy = (list: DecisionAnswer[]) => list.map((answer) => (answer?.chosen?.length ? answer.chosen[0] : null));
  const replaceAnswer = (list: DecisionAnswer[], i: number, answer: DecisionAnswer) => [...list.slice(0, i), answer, ...list.slice(i + 1)];
  const blocked = () => q().required === true && draftAnswer().chosen.length === 0 && !draftAnswer().freeform?.trim();

  effect(() => {
    if (!isDone()) return;
    if (controlledDone() || reduceMotion()) {
      started.set(true);
      return;
    }
    const id = setTimeout(() => started.set(true), props.startDelayMs ?? 900);
    return () => clearTimeout(id);
  });

  const commit = (skipped = false) => {
    if (isDone() || blocked()) return;
    const index = current();
    const question = q();
    const chosen = skipped ? [] : draftAnswer().chosen;
    const free = skipped ? undefined : draftAnswer().freeform?.trim() || undefined;
    const answer: DecisionAnswer = { chosen, freeform: free, skipped: skipped || (!chosen.length && !free) };
    const nextAnswers = replaceAnswer(answerList(), index, answer);
    if (controlledAnswers()) untracked(() => props.onChosenChange?.(nextAnswers));
    else answers.set(nextAnswers);
    untracked(() => props.onAnswer?.(question, chosen[0] ?? null, legacy(nextAnswers)));
    if (index >= questions().length - 1) {
      if (!controlledDone()) done.set(true);
      untracked(() => props.onComplete?.(legacy(nextAnswers)));
      return;
    }
    const next = index + 1;
    if (controlledIndex()) untracked(() => props.onIndexChange?.(next));
    else {
      at.set(next);
      sel.set(recommended(questions()[next]));
      picked.set(nextAnswers[next]?.chosen ?? []);
      freeform.set(nextAnswers[next]?.freeform ?? "");
    }
    untracked(() => props.onChange?.(legacy(nextAnswers), next));
  };

  const back = () => {
    if (isDone() || current() === 0) return;
    const prev = current() - 1;
    if (controlledIndex()) untracked(() => props.onIndexChange?.(prev));
    else {
      at.set(prev);
      sel.set(recommended(questions()[prev]));
      picked.set(answers()[prev]?.chosen ?? []);
      freeform.set(answers()[prev]?.freeform ?? "");
    }
  };

  const reset = () => {
    if (controlledIndex()) untracked(() => props.onIndexChange?.(initialAt));
    else at.set(initialAt);
    if (!controlledAnswers()) {
      answers.set(Array.from({ length: initialAt }, () => ({ chosen: [], skipped: true })));
      picked.set([]);
      freeform.set("");
    }
    sel.set(initialSel);
    if (!controlledDone()) done.set(false);
    started.set(false);
    untracked(() => props.onReset?.());
  };

  const setFreeform = (value: string) => {
    if (controlledAnswers()) {
      const nextAnswers = replaceAnswer(answerList(), current(), { ...draftAnswer(), chosen: draftAnswer().chosen, freeform: value, skipped: false });
      untracked(() => props.onChosenChange?.(nextAnswers));
    } else freeform.set(value);
  };

  const choose = (index: number) => {
    if (isDone()) return;
    const question = q();
    if (question.multiple || controlledAnswers()) {
      const from = draftAnswer().chosen;
      const chosen = question.multiple
        ? (from.includes(index) ? from.filter((n) => n !== index) : [...from, index])
        : [index];
      const nextAnswers = replaceAnswer(answerList(), current(), { chosen, freeform: draftAnswer().freeform || undefined, skipped: false });
      if (controlledAnswers()) untracked(() => props.onChosenChange?.(nextAnswers));
      else {
        picked.set(chosen);
        sel.set(index);
      }
      untracked(() => props.onSelect?.(index, question));
      return;
    }
    if (sel() === index) {
      commit();
      return;
    }
    sel.set(index);
    picked.set([index]);
    untracked(() => props.onSelect?.(index, question));
  };

  return (
    <Panel
      pad={16}
      elevation="card"
      style={{ width: "100%", maxWidth: 400 }}
      onKeyDown={(e) => {
        if (isDone()) return;
        const n = Number(e.key);
        if (n >= 1 && n <= q().options.length) { choose(n - 1); return; }
        if (e.key === "Enter") { commit(); return; }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          if (q().options.length === 0) return;
          const step = e.key === "ArrowDown" ? 1 : q().options.length - 1;
          const next = (draftAnswer().chosen[0] ?? 0) + step;
          const target = ((next % q().options.length) + q().options.length) % q().options.length;
          if (controlledAnswers()) choose(target);
          else sel.set(target);
        }
      }}
      focusable
    >
      {isDone() ? null : (
        <Row gap={8}>
          <T size={11.5} tone="muted">Question {current() + 1} of {questions().length}</T>
          <View style={{ flex: 1 }} />
          <Row gap={3}>
            <Each of={questions()} key={(x, i) => i}>
              {(question, i) => (
                <View
                  style={{
                    width: i() === current() ? 16 : 6,
                    height: 6,
                    borderRadius: 3,
                    backgroundColor: i() <= current() ? ui().c.accentMark : ui().c.line,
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

      {isDone() ? (
        <Reveal>
        <Col gap={8}>
          {questions().map((question, i) => {
            const answer = () => answerList()[i];
            const answerText = () => {
              const given = answer();
              const labels = (given?.chosen ?? []).map((n) => question.options[n]?.label ?? question.options[n]?.value ?? "").filter(Boolean);
              const free = given?.freeform?.trim();
              return [...labels, free].filter(Boolean).join(", ") || "Agent decides";
            };
            return (
              <Row gap={8}>
                <T size={12} tone="muted" style={{ width: 74 }}>{question.label}</T>
                <T size={12.5} weight={500} style={{ flex: 1 }}>{answerText()}</T>
                {answer()?.chosen?.length || answer()?.freeform ? <Icon name="check" size={11} tone="ok" /> : null}
              </Row>
            );
          })}
        </Col>
        </Reveal>
      ) : (
        <Each of={[current()]} key={(i) => i}>
          {() => (
            <Reveal delay={0}>
              <Col gap={12} style={{ marginTop: 10 }}>
                <T size={11} weight={500} tone="muted" caps>{q().label}</T>
                <T size={14} weight={500} style={{ lineHeight: 20 }} accessibilityLabel="Question text">{q().question}</T>
                <If when={q().description !== undefined}>
                  <T size={12} tone="muted">{q().description ?? ""}</T>
                </If>
                <Col gap={6}>
                  <Each of={q().options} key={(o) => o.label}>
              {(option, i) => {
                const o = option();
                const on = () => draftAnswer().chosen.includes(i());
                return (
                  <Row
                    role="radio"
                    focusable
                    accessibilityState={{ checked: on() }}
                    onPress={() => choose(i())}
                    gap={10}
                    style={{
                      minHeight: 40,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: ui().r.inner,
                      backgroundColor: ui().c.surface,
                      boxShadow: `inset 0 0 0 1px ${on() ? ui().c.lineStrong : ui().c.fieldLine}`,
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
                        backgroundColor: on() ? ui().c.accent : ui().c.chip,
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        transitionProperty: "background-color",
                        transitionDuration: ui().motion.fast,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                    >
                      {on() && q().multiple ? <Icon name="check" size={11} color={ui().c.onAccent} /> : <T size={10.5} mono weight={500} color={on() ? ui().c.onAccent : ui().c.fg2} style={{ lineHeight: 20 }}>{i() + 1}</T>}
                    </View>
                    <T size={13.5} tone={on() ? "fg" : "fg2"} style={{ flex: 1 }}>{o.label}</T>
                    {o.recommended ? <Tag tone="ok">Recommended</Tag> : null}
                    {o.detail ? <T size={11} tone="muted">{o.detail}</T> : null}
                  </Row>
                );
              }}
                  </Each>
                </Col>
                <If when={q().allowFreeform || q().options.length === 0}>
                  <Field
                    value={draftAnswer().freeform ?? ""}
                    onChange={setFreeform}
                    placeholder="Type your answer"
                    accessibilityLabel="Freeform answer"
                  />
                </If>
              </Col>
            </Reveal>
          )}
        </Each>
      )}

      <Row gap={6} style={{ marginTop: 12 }}>
        {isDone() ? (
          <Row gap={7} style={{ flex: 1 }}>
            {started() ? <Icon name="check" size={13} tone="ok" /> : <Spinner size={11} />}
            {started() ? <T size={12.5} tone="fg2" accessibilityLabel="Agent started">Agent started</T> : <Shimmer style={{ fontSize: 12.5 }}>Starting</Shimmer>}
          </Row>
        ) : (
          <>
            <T size={11} tone="muted" style={{ flex: 1 }}>Number keys pick · Enter continues</T>
            {controlledIndex() && current() > 0 ? (
              <Pill size="sm" variant="ghost" accessibilityLabel="Back" onPress={back}>Back</Pill>
            ) : null}
            {q().required === true ? null : (
              <Pill size="sm" variant="ghost" accessibilityLabel="Skip question" onPress={() => commit(true)}>Skip</Pill>
            )}
            <Pill
              size="sm"
              variant="primary"
              accessibilityLabel={props.submitLabel ?? "Continue"}
              trailing="right"
              disabled={blocked()}
              onPress={() => commit()}
            >
              {props.submitLabel ?? "Continue"}
            </Pill>
          </>
        )}
        {isDone() ? <Pill size="sm" variant="ghost" onPress={reset}>Edit answers</Pill> : null}
        {props.onCancel ? (
          <Pill
            size="sm"
            variant="ghost"
            accessibilityLabel={props.cancelLabel ?? "Cancel"}
            onPress={() => untracked(() => props.onCancel?.())}
          >
            {props.cancelLabel ?? "Cancel"}
          </Pill>
        ) : null}
      </Row>
    </Panel>
  );
}

/* ================================================================ Action cards */

export interface QuickAction {
  id: string;
  title: string;
  detail: string;
  action?: string;
  done?: string;
  icon: IconName;
  tone?: Tone;
  bg?: string;
}

export interface ActionCardsProps {
  title?: string;
  actions?: QuickAction[];
  initialFinished?: string | null;
  runDurationMs?: number;
  settleDurationMs?: number;
  onAction?: (action: QuickAction) => void;
  onComplete?: (action: QuickAction) => void;
  onSettled?: () => void;
}

type ResolvedQuickAction = QuickAction & { action: string; done: string; tone: Tone; bg: string };

/** What is waiting on a person: a short row of cards, each with an icon and press feedback. */
export function ActionCards(props: ActionCardsProps) {
  const actions = (): ResolvedQuickAction[] => {
    const c = ui().c;
    const defaults: QuickAction[] = [
      { id: "open", title: "Open file", detail: "src/checkout.tsx", action: "Open file", done: "Opened", icon: "file", tone: "pb", bg: c.pbBg },
      { id: "test", title: "Run tests", detail: "42 tests · 6.1s", action: "Run tests", done: "42 passed", icon: "play", tone: "pm", bg: c.pmBg },
      { id: "pr", title: "Create PR", detail: "12 files · +184 −62", action: "Create PR", done: "PR #128", icon: "pr", tone: "pl", bg: c.plBg },
    ];
    return (props.actions ?? defaults).map((card) => ({
      ...card,
      action: card.action ?? card.title,
      done: card.done ?? card.title,
      tone: card.tone ?? "pb",
      bg: card.bg ?? c.chip,
    }));
  };
  const active = signal<string | null>(null);
  const finished = signal<string | null>(props.initialFinished ?? null);

  const run = (id: string) => {
    if (active()) return;
    const card = actions().find((item) => item.id === id);
    if (!card) return;
    finished.set(null);
    active.set(id);
    untracked(() => props.onAction?.(card));
  };

  effect(() => {
    const id = active();
    if (!id) return;
    const timer = setTimeout(() => {
      const card = actions().find((item) => item.id === id);
      finished.set(id);
      active.set(null);
      if (card) untracked(() => props.onComplete?.(card));
    }, props.runDurationMs ?? 800);
    return () => clearTimeout(timer);
  });

  effect(() => {
    const id = finished();
    if (!id) return;
    const timer = setTimeout(() => {
      finished.set(null);
      untracked(() => props.onSettled?.());
    }, props.settleDurationMs ?? 2400);
    return () => clearTimeout(timer);
  });

  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 430 }}>
      <Row>
        <SectionLabel>{props.title ?? "Next steps"}</SectionLabel>
        <View style={{ flex: 1 }} />
        <T size={11.5} tone="muted">{actions().length} waiting</T>
      </Row>
      <Row gap={8} align="stretch">
        <Each of={actions()} key={(card) => card.id}>
          {(card) => {
            const c = card();
            const busy = () => active() === c.id;
            const done = () => finished() === c.id;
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
                      backgroundColor: done() ? ui().c.okBg : ui().c.surface,
                      boxShadow: done() ? undefined : `inset 0 0 0 1px ${ui().c.line}`,
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                  >
                    {busy() ? <Spinner size={10} /> : done() ? <Icon name="check" size={11} tone="ok" /> : null}
                    {busy() ? (
                      <T size={11.5} weight={500} tone="fg2" numberOfLines={1}>Working…</T>
                    ) : done() ? (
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

export interface DiffPart { text: string; mark?: boolean }
export interface DiffChange { id: string; from: DiffPart[]; to: DiffPart[]; fromNo: string; toNo: string }
export type DiffDecision = "accepted" | "rejected";
export interface DiffContextLine { no: string; text: string }
export interface DiffState { collapsed: boolean; decisions: Record<string, DiffDecision> }

export interface InlineTextDiffProps {
  fileName?: string;
  changes?: DiffChange[];
  contextBefore?: DiffContextLine;
  contextAfter?: DiffContextLine;
  savedTo?: string;
  initialCollapsed?: boolean;
  initialDecisions?: Record<string, DiffDecision>;
  onDecision?: (changeId: string, decision: DiffDecision, decisions: Record<string, DiffDecision>) => void;
  onDecideAll?: (decision: DiffDecision, decisions: Record<string, DiffDecision>) => void;
  onToggle?: (collapsed: boolean) => void;
  onReset?: () => void;
  onChange?: (state: DiffState) => void;
}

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
export function InlineTextDiff(props: InlineTextDiffProps) {
  const changes = props.changes ?? CHANGES;
  const contextBefore = props.contextBefore ?? { no: "40", text: 'if (user.plan === "annual") {' };
  const contextAfter = props.contextAfter ?? { no: "46", text: "}" };
  const collapsed = signal(props.initialCollapsed ?? false);
  const decisions = signal<Record<string, DiffDecision>>({ ...props.initialDecisions });

  const snapshot = (): DiffState => ({ collapsed: collapsed(), decisions: decisions() });
  const notify = () => untracked(() => props.onChange?.(snapshot()));

  const left = () => changes.filter((c) => !decisions()[c.id]).length;
  const accepted = () => changes.filter((c) => decisions()[c.id] === "accepted").length;
  const decide = (id: string, value: DiffDecision) => {
    if (decisions()[id]) return;
    const next = { ...decisions(), [id]: value };
    decisions.set(next);
    untracked(() => {
      props.onDecision?.(id, value, next);
      props.onChange?.({ collapsed: collapsed(), decisions: next });
    });
  };

  const decideAll = (value: DiffDecision) => {
    if (left() === 0) return;
    const next = Object.fromEntries(changes.map((c) => [c.id, value]));
    decisions.set(next);
    untracked(() => {
      props.onDecideAll?.(value, next);
      props.onChange?.({ collapsed: collapsed(), decisions: next });
    });
  };

  const toggle = () => {
    const next = !collapsed();
    collapsed.set(next);
    untracked(() => props.onToggle?.(next));
    notify();
  };

  const reset = () => {
    if (left() !== 0) return;
    decisions.set({});
    untracked(() => props.onReset?.());
    notify();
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
            <T size={13.5} weight={500}>{props.fileName ?? "checkout.tsx"}</T>
            {left() === changes.length ? (
              <T size={11.5} tone="muted">{left()} changes to review</T>
            ) : left() ? (
              <T size={11.5} tone="muted">{left()} of {changes.length} left</T>
            ) : (
              <T size={11.5} tone="muted">{accepted()} accepted, {changes.length - accepted()} rejected</T>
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
            <Pill size="sm" variant="line" onPress={reset}>Reset</Pill>
          )}
        </Row>
      </View>

      <Row
        role="button"
        focusable
        onPress={toggle}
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
          transitionProperty: "background-color, border-color",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        }}
        hoverStyle={{ backgroundColor: ui().c.row }}
      >
        <Icon name={collapsed() ? "chev-r" : "chev-d"} size={11} tone="muted" />
        <T size={11.5} tone="fg2">{collapsed() ? "Show hunk" : "Collapse hunk"}</T>
        <View style={{ flex: 1 }} />
        <T size={11} tone="muted" mono>{`+${changes.length} −${changes.length}`}</T>
      </Row>

      <FoldArea open={!collapsed()}>
          <View style={{ paddingVertical: 6 }}>
            <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
              <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{contextBefore.no}</T>
              <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>{contextBefore.text}</T>
            </Row>
            <Each of={changes} key={(c) => c.id}>
              {(change) => {
                const c = change();
                const d = () => decisions()[c.id];
                return (
                  <If
                    when={d() === "accepted"}
                    else={
                      <If
                        when={d() === "rejected"}
                        else={
                          <Col gap={0}>
                            {line(c.from, "from", true, c)}
                            {line(c.to, "to", true, c)}
                          </Col>
                        }
                      >
                        <Reveal>
                          <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
                            <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{c.fromNo}</T>
                            <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20, textDecorationLine: "line-through" }}>{c.from.map((p) => p.text)}</T>
                            <Icon name="x" size={11} tone="muted" style={{ marginLeft: 6 }} />
                          </Row>
                        </Reveal>
                      </If>
                    }
                  >
                    <Reveal>
                      <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
                        <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{c.toNo}</T>
                        <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>{c.to.map((p) => p.text)}</T>
                        <Icon name="check" size={11} tone="ok" style={{ marginLeft: 6 }} />
                      </Row>
                    </Reveal>
                  </If>
                );
              }}
            </Each>
            <Row style={{ minHeight: 20, paddingHorizontal: 8 }}>
              <T size={10} mono tone="faint" style={{ width: 22, lineHeight: 20, textAlign: "right" }}>{contextAfter.no}</T>
              <T size={11.5} mono tone="muted" style={{ paddingLeft: 16, lineHeight: 20 }}>{contextAfter.text}</T>
            </Row>
          </View>
      </FoldArea>

      <View style={{ paddingHorizontal: 14, paddingVertical: 9, borderTopWidth: 1, borderColor: ui().c.line }}>
        <Row gap={6}>
          {left() === 0 ? <Icon name="ok" size={12} tone="ok" /> : <LiveDot color={ui().c.warnMark} />}
          {left() === 0 ? (
              <T size={11.5} tone="ok">All changes decided. Saved to {props.savedTo ?? "Pricing v4"}.</T>
          ) : (
            <T size={11.5} tone="muted">Pick a change to accept or reject it.</T>
          )}
        </Row>
      </View>
    </Panel>
  );
}

/* ================================================================ Terminal stream */

export interface TermLine { text: string; tone: "cmd" | "out" | "ok" | "dim" | "warn" }
export type TerminalState = "running" | "stopped" | "passed";
export interface TerminalStreamProps {
  /** Forwarded to the terminal's outer view, for layout checks and embedding. */
  testID?: string;
  cwd?: string;
  lines?: TermLine[];
  initialShown?: number;
  intervalMs?: number;
  passedLabel?: string;
  /** Demo playback only; false or any controlled prop stops all timers. */
  autoPlay?: boolean;
  /** Controlled number of visible lines. */
  shown?: number;
  /** Controlled header state, overriding the internal one. */
  state?: TerminalState;
  onCopy?: (text: string) => void;
  onStop?: () => void;
  onRun?: () => void;
  onLine?: (line: TermLine, index: number) => void;
  onComplete?: (lines: TermLine[]) => void;
}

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

const TERM_DARK = {
  bg: "#151515",
  head: "#1b1b1b",
  line: "rgba(255,255,255,0.09)",
  fg: "#e8e8e8",
  dim: "#b8b8b8",
  faint: "#a3a3a3",
  blue: "#7db1ff",
  green: "#5ed48b",
  red: "#ff8a80",
  yellow: "#ffd479",
  control: "rgba(255,255,255,0.07)",
  controlHover: "rgba(255,255,255,0.14)",
  foot: "rgba(255,255,255,0.035)",
};

/** Terminal ink follows the app theme: a light panel in light mode, dark in dark mode. */
function term() {
  if (modeSignal() === "dark") return TERM_DARK;
  const c = ui().c;
  return {
    bg: c.strip,
    head: c.chip,
    line: c.line,
    fg: c.fg,
    dim: c.fg2,
    faint: c.muted,
    blue: c.accentFg,
    green: c.ok,
    red: c.bad,
    yellow: c.warn,
    control: c.soft,
    controlHover: c.softH,
    foot: c.wash,
  };
}

function TermControl(props: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Row
      role="button"
      focusable
      gap={5}
      onPress={props.onPress}
      style={{
        height: 26,
        paddingHorizontal: 8,
        borderRadius: ui().r.pill,
        backgroundColor: term().control,
        cursor: "pointer",
        transitionProperty: "background-color, opacity",
        transitionDuration: ui().motion.fast,
        transitionTimingFunction: ui().motion.ease,
      }}
      hoverStyle={{ backgroundColor: term().controlHover }}
      activeStyle={{ opacity: 0.7 }}
    >
      <Icon name={props.icon} size={11} color={term().fg} />
      <T size={11.5} color={term().fg}>{props.label}</T>
    </Row>
  );
}

/** A compact dark terminal: a command streams its log, a cursor blinks, and Stop and Copy sit in the header. */
export function TerminalStream(props: TerminalStreamProps) {
  const lines = () => props.lines ?? TERM_LINES;
  const initialShown = () => Math.min(Math.max(props.initialShown ?? 2, 0), lines().length);
  const shown = signal(initialShown());
  const running = signal(initialShown() < lines().length);
  const stopped = signal(false);
  const copied = signal(false);
  const elapsed = signal(0);
  const controlled = () => props.autoPlay === false || props.shown !== undefined || props.state !== undefined;
  const visibleCount = () => Math.min(Math.max(props.shown ?? shown(), 0), lines().length);
  const currentState = (): TerminalState => props.state ?? (running() ? "running" : stopped() ? "stopped" : "passed");

  effect(() => {
    if (controlled() || !running()) return;
    if (reduceMotion()) {
      const from = untracked(shown);
      lines().forEach((line, index) => {
        if (index >= from) untracked(() => props.onLine?.(line, index));
      });
      shown.set(lines().length);
      running.set(false);
      untracked(() => props.onComplete?.(lines()));
      return;
    }
    const id = setInterval(() => {
      const n = shown();
      if (n >= lines().length) return;
      shown.set(n + 1);
      untracked(() => props.onLine?.(lines()[n], n));
      if (n + 1 >= lines().length) {
        running.set(false);
        untracked(() => props.onComplete?.(lines()));
      }
    }, props.intervalMs ?? 470);
    return () => clearInterval(id);
  });

  effect(() => {
    if (controlled() || !running()) return;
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
    const text = lines().map((l) => l.text).join("\n");
    void Clipboard.writeText(text).catch(() => Clipboard.write({ text }));
    copied.set(true);
    untracked(() => props.onCopy?.(text));
  };

  const stopRun = () => {
    if (currentState() !== "running") return;
    if (controlled()) {
      untracked(() => props.onStop?.());
      return;
    }
    if (!running() || stopped()) return;
    running.set(false);
    stopped.set(true);
    untracked(() => props.onStop?.());
  };

  const restart = () => {
    if (currentState() === "running") return;
    if (controlled()) {
      untracked(() => props.onRun?.());
      return;
    }
    if (running() || !lines().length) return;
    shown.set(initialShown() >= lines().length ? 0 : initialShown());
    elapsed.set(0);
    stopped.set(false);
    copied.set(false);
    running.set(true);
    untracked(() => props.onRun?.());
  };

  const commandsRun = () => lines().slice(0, visibleCount()).filter((line) => line.tone === "cmd").length;
  const visible = () =>
    lines().slice(0, visibleCount())
      .map((line, index) => ({ line, index }))
      .slice(-7);

  const lineColor = (tone: TermLine["tone"]) =>
    tone === "cmd" ? term().fg : tone === "ok" ? term().green : tone === "warn" ? term().yellow : tone === "dim" ? term().faint : term().dim;

  return (
    <View
      testID={props.testID}
      style={{
        width: "100%",
        minWidth: 0,
        alignSelf: "stretch",
        flexShrink: 1,
        borderRadius: ui().r.card,
        borderWidth: 1,
        borderColor: ui().c.line,
        backgroundColor: term().bg,
        overflow: "hidden",
        boxShadow: ui().style === "blueprint" ? undefined : ui().shadow.lift,
      }}
    >
      <Row
        gap={8}
        wrap
        style={{
          minHeight: 44,
          paddingHorizontal: 14,
          backgroundColor: term().head,
          borderBottomWidth: 1,
          borderColor: term().line,
        }}
      >
        <Icon name="term" size={14} color={term().dim} />
        <T size={11.5} mono color={term().dim} numberOfLines={1} style={{ flexShrink: 1 }}>{props.cwd ?? "~/acme/web"}</T>
        <Row gap={5} style={{ flexShrink: 0 }}>
          {currentState() === "running" ? <Spinner size={9} color={term().green} /> : currentState() === "stopped" ? <Icon name="stop" size={11} color={term().red} /> : <Icon name="check" size={11} color={term().green} />}
          {currentState() === "running" ? (
            <T size={11} mono color={term().green}>Running · {clock(elapsed())}</T>
          ) : currentState() === "stopped" ? (
            <T size={11} mono color={term().red}>Stopped</T>
          ) : (
            <T size={11} mono color={term().green}>Passed · {props.passedLabel ?? "6.1s"}</T>
          )}
        </Row>
        <View style={{ flex: 1 }} />
        {currentState() === "running" ? (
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

      <Scroll testID="terminal-body" style={{ width: "100%", minWidth: 0, maxHeight: 260, paddingVertical: 8, paddingHorizontal: 14, flexShrink: 1 }}>
        <Each of={visible()} key={(entry) => entry.index}>
          {(entry, i) => {
            const item = entry();
            const l = item.line;
            const active = () => currentState() === "running" && item.index === visibleCount() - 1;
            return (
              <Reveal delay={staggerDelay(i())}>
                {l.tone === "cmd" ? (
                  <Row gap={7} wrap style={{ minHeight: 19, alignItems: "flex-start" }}>
                    <T size={11.5} mono weight={500} color={term().green} style={{ lineHeight: 19, flexShrink: 0 }}>$</T>
                    <T size={11.5} mono weight={500} color={term().fg} style={{ lineHeight: 19, flex: 1, minWidth: 0 }}>{l.text.slice(2)}</T>
                  </Row>
                ) : active() ? (
                  <T size={11.5} mono color={term().dim} style={{ lineHeight: 19, flexShrink: 1 }}>{l.text}</T>
                ) : (
                  <T size={11.5} mono color={lineColor(l.tone)} style={{ lineHeight: 19, flexShrink: 1 }}>{l.text}</T>
                )}
              </Reveal>
            );
          }}
        </Each>
        <Row gap={6} style={{ minHeight: 19, alignItems: "center" }}>
          <T size={11.5} mono color={term().green} style={{ lineHeight: 19 }}>$</T>
          <View
            style={{
              width: 7,
              height: 13,
              backgroundColor: currentState() === "running" ? term().green : term().faint,
              opacity: 1,
              animationName: currentState() === "running" && !reduceMotion() ? "pulse" : "none",
              animationDuration: 1000,
              animationIterationCount: "infinite",
              animationTimingFunction: "linear",
            }}
          />
        </Row>
      </Scroll>

      <Row
        gap={7}
        wrap
        style={{
          minHeight: 34,
          paddingHorizontal: 14,
          backgroundColor: term().foot,
          borderTopWidth: 1,
          borderColor: term().line,
        }}
      >
        <Icon name={currentState() === "passed" ? "ok" : currentState() === "stopped" ? "stop" : "wave"} size={12} color={currentState() === "passed" ? term().green : currentState() === "stopped" ? term().red : term().dim} />
        {currentState() === "running" ? (
          <T size={11} mono color={term().dim} accessibilityLiveRegion="polite">Streaming {visibleCount()} of {lines().length} lines</T>
        ) : currentState() === "stopped" ? (
          <T size={11} mono color={term().dim} accessibilityLiveRegion="polite">Stopped after {commandsRun()} {commandsRun() === 1 ? "command" : "commands"}</T>
        ) : (
          <T size={11} mono color={term().dim} accessibilityLiveRegion="polite">Ran {commandsRun()} {commandsRun() === 1 ? "command" : "commands"} in {props.passedLabel ?? "6.1s"}</T>
        )}
        <View style={{ flex: 1 }} />
        {copied() ? (
          <T size={10.5} mono color={term().faint}>copied to clipboard</T>
        ) : (
          <T size={10.5} mono color={term().faint}>utf-8</T>
        )}
      </Row>
    </View>
  );
}

/* ================================================================ Citation hover card */

export interface CitationQuotePart { text: string; mark?: boolean }
export interface CitationSource {
  mark: string;
  color: string;
  ink: string;
  site: string;
  title: string;
  quote: CitationQuotePart[];
  meta: string;
}
export interface CitationSegment { text?: string; cite?: number }
export type CitationParagraph = CitationSegment[];

export interface CitationHoverCardProps {
  paragraphs?: CitationParagraph[];
  sources?: CitationSource[];
  initialOpen?: number;
  initialOpened?: boolean;
  hideDelayMs?: number;
  openedResetMs?: number;
  emptyHint?: string;
  onOpenChange?: (index: number) => void;
  onOpenSource?: (source: CitationSource, index: number) => void;
}

const ANSWER: CitationParagraph[] = [
  [
    { text: "Teams that show the annual price first see higher paid conversion" },
    { cite: 1 },
    { text: ", and the effect is stronger when the monthly price stays visible beside it" },
    { cite: 2 },
    { text: "." },
  ],
  [
    { text: "Your own data shows the same pattern since the September update" },
    { cite: 3 },
    { text: "." },
  ],
];

/** An answer with numbered citations; pointing at or focusing one opens its source card. */
export function CitationHoverCard(props: CitationHoverCardProps) {
  const sources = (): CitationSource[] => props.sources ?? [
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
  const paragraphs = props.paragraphs ?? ANSWER;
  const open = signal(props.initialOpen ?? 0);
  const opened = signal(props.initialOpened ?? false);
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  const cancelHide = () => {
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = undefined;
  };
  const currentOpen = () => {
    const index = open();
    return index >= 0 && index < sources().length ? index : -1;
  };
  const setOpen = (index: number) => {
    if (open() === index) return;
    open.set(index);
    untracked(() => props.onOpenChange?.(index));
  };
  const scheduleHide = () => {
    cancelHide();
    hideTimer = setTimeout(() => setOpen(-1), props.hideDelayMs ?? 160);
  };

  effect(() => () => cancelHide());

  effect(() => {
    if (!opened()) return;
    const id = setTimeout(() => opened.set(false), props.openedResetMs ?? 1400);
    return () => clearTimeout(id);
  });

  const cite = (n: number) => {
    const i = n - 1;
    return (
      <View
        role="button"
        focusable
        accessibilityLabel={`Source ${n}: ${sources()[i]?.title ?? ""}`}
        onPress={() => { cancelHide(); setOpen(currentOpen() === i ? -1 : i); }}
        onMouseEnter={() => { cancelHide(); setOpen(i); }}
        onMouseLeave={scheduleHide}
        onFocus={() => { cancelHide(); setOpen(i); }}
        onBlur={scheduleHide}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(-1); }}
        style={{
          minWidth: 18,
          height: 18,
          paddingHorizontal: 5,
          marginHorizontal: 2,
          borderRadius: ui().r.xs,
          backgroundColor: currentOpen() === i ? ui().c.accentBg : ui().c.chip,
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transitionProperty: "background-color",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        }}
        hoverStyle={{ backgroundColor: ui().c.accentBg }}
      >
        <T size={10.5} weight={500} color={currentOpen() === i ? ui().c.accentFg : ui().c.fg2} style={{ lineHeight: 18 }}>{n}</T>
      </View>
    );
  };

  const segment = (text: string) => <T size={13} style={{ lineHeight: 20 }}>{text}</T>;
  const source = () => sources()[Math.max(0, currentOpen())];

  return (
    <View style={{ width: "100%", maxWidth: 410, position: "relative", minHeight: 280 }}>
      <Col gap={2}>
        {paragraphs.map((paragraph) => (
          <Row gap={0} wrap>
            {paragraph.map((part) => (part.cite === undefined ? segment(part.text ?? "") : cite(part.cite)))}
          </Row>
        ))}
      </Col>

      <View
        onMouseEnter={cancelHide}
        onMouseLeave={scheduleHide}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(-1); }}
        style={{ position: "absolute", left: 0, right: 0, top: 74, zIndex: 30 }}
      >
        {currentOpen() >= 0 ? (
          <Each of={[currentOpen()]} key={(i) => i}>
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
                        onPress={() => {
                          if (!opened()) opened.set(true);
                          const index = currentOpen();
                          if (index >= 0) untracked(() => props.onOpenSource?.(sources()[index], index));
                        }}
                        style={{
                          cursor: "pointer",
                          transitionProperty: "opacity",
                          transitionDuration: ui().motion.fast,
                          transitionTimingFunction: ui().motion.ease,
                        }}
                        hoverStyle={{ opacity: 0.75 }}
                      >
                        {opened() ? (
                          <T size={11.5} weight={500} tone="accentFg">Opened</T>
                        ) : (
                          <T size={11.5} weight={500} tone="accentFg">Open source</T>
                        )}
                        {opened() ? <Icon name="check" size={11} tone="accentFg" /> : <Icon name="ext" size={11} tone="accentFg" />}
                      </Row>
                    </Row>
                  </Panel>
                </View>
              </Reveal>
            )}
          </Each>
        ) : (
          <View style={{ height: 52, borderRadius: ui().r.card, backgroundColor: ui().c.wash, boxShadow: `inset 0 0 0 1px ${ui().c.line}`, alignItems: "center", justifyContent: "center" }}>
            <T size={11.5} tone="muted">{props.emptyHint ?? "Hover or focus a citation to see its source."}</T>
          </View>
        )}
      </View>
    </View>
  );
}

/* ================================================================ Source stack */

export interface StackSource { kind: string; title: string; host: string; relevance: number; mark: string; color: string; ink: string }
export interface StackFilter { value: string; label: string }
export interface SourceStackProps {
  summary?: string;
  sources?: StackSource[];
  filters?: StackFilter[];
  initialSelected?: number;
  initialFilter?: string;
  initialOpened?: boolean;
  autoOpen?: boolean;
  autoOpenDelayMs?: number;
  onSelect?: (source: StackSource, index: number) => void;
  onFilterChange?: (filter: string) => void;
  onOpenChange?: (opened: boolean) => void;
}

const STACK: StackSource[] = [
  { kind: "web", title: "Baymard: pricing page UX", host: "baymard.com", relevance: 0.92, mark: "B", color: "#126fe6", ink: "#ffffff" },
  { kind: "web", title: "Annual vs monthly anchoring study", host: "cxl.com", relevance: 0.88, mark: "C", color: "#ce1141", ink: "#ffffff" },
  { kind: "file", title: "Q3 conversion export.csv", host: "Drive", relevance: 0.84, mark: "CSV", color: "#0c7a38", ink: "#ffffff" },
  { kind: "figma", title: "Pricing v4, frame 2", host: "Figma", relevance: 0.8, mark: "F", color: "#7314fa", ink: "#ffffff" },
  { kind: "web", title: "Stripe billing docs", host: "stripe.com", relevance: 0.66, mark: "S", color: "#c6107e", ink: "#ffffff" },
];

const FILTERS: StackFilter[] = [
  { value: "all", label: "All" },
  { value: "web", label: "Web" },
  { value: "file", label: "Files" },
  { value: "figma", label: "Figma" },
];

/** Everything the agent read as a small stack of source cards; hover fans them out, a card opens the list. */
export function SourceStack(props: SourceStackProps) {
  const sources = () => props.sources ?? STACK;
  const filters = () => props.filters ?? FILTERS;
  const hovered = signal(false);
  const selected = signal(
    Math.min(Math.max(props.initialSelected ?? 0, 0), Math.max(0, (props.sources ?? STACK).length - 1)),
  );
  const opened = signal(props.initialOpened ?? false);
  const filter = signal(props.initialFilter ?? "all");
  const interacted = signal(false);

  const setOpened = (value: boolean) => {
    if (opened() === value) return;
    opened.set(value);
    untracked(() => props.onOpenChange?.(value));
  };

  const setFilter = (value: string) => {
    if (filter() === value) return;
    filter.set(value);
    untracked(() => props.onFilterChange?.(value));
  };

  effect(() => {
    if (interacted()) return;
    if (props.autoOpen === false) return;
    if (reduceMotion()) {
      setOpened(true);
      return;
    }
    const id = setTimeout(() => setOpened(true), props.autoOpenDelayMs ?? 900);
    return () => clearTimeout(id);
  });

  const fanned = () => hovered() || opened();
  const items = () => sources().filter((s) => filter() === "all" || s.kind === filter());

  const select = (i: number) => {
    if (!Number.isInteger(i) || i < 0 || i >= sources().length) return;
    selected.set(i);
    untracked(() => props.onSelect?.(sources()[i], i));
  };

  const pick = (i: number) => {
    if (!Number.isInteger(i) || i < 0 || i >= sources().length) return;
    interacted.set(true);
    if (selected() === i) setOpened(!opened());
    else {
      selected.set(i);
      setOpened(true);
      untracked(() => props.onSelect?.(sources()[i], i));
    }
  };

  return (
    <View
      style={{ width: "100%", maxWidth: 410 }}
      onMouseEnter={() => hovered.set(true)}
      onMouseLeave={() => hovered.set(false)}
    >
      <T size={12.5} tone="fg2" style={{ lineHeight: 19, marginBottom: 10 }}>
        {props.summary ?? "Annual plans convert about 18% better when the monthly price is shown crossed out next to them."}
      </T>

      <View style={{ height: 88, position: "relative" }}>
        <Each of={sources().slice(0, 3)} key={(s) => s.title}>
          {(source, i) => {
            const s = source();
            const on = () => selected() === i();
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
                  boxShadow: on() && fanned() ? `inset 0 0 0 1.5px ${ui().c.accentMark}, ${ui().shadow.card}` : ui().shadow.card,
                  zIndex: on() ? 6 : 4 - i(),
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
          onPress={() => { interacted.set(true); setOpened(!opened()); }}
          accessibilityState={{ expanded: opened() }}
          style={{
            height: 28,
            paddingHorizontal: 9,
            borderRadius: ui().r.pill,
            backgroundColor: ui().c.chip,
            cursor: "pointer",
            transitionProperty: "background-color",
            transitionDuration: ui().motion.fast,
            transitionTimingFunction: ui().motion.ease,
          }}
          hoverStyle={{ backgroundColor: ui().c.hover }}
        >
          <Row gap={-5} style={{ paddingLeft: 5 }}>
            {sources().slice(0, 3).map((s) => (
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
          <T size={11.5} tone="fg2">{`${sources().length} sources`}</T>
          <Icon name="chev-d" size={10} tone="muted" style={{ transform: opened() ? "rotate(180deg)" : undefined, transitionProperty: "transform", transitionDuration: ui().motion.base, transitionTimingFunction: ui().motion.ease }} />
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
                <Each of={filters()} key={(f) => f.value}>
                  {(option) => {
                    const f = option();
                    return (
                      <Chip size="sm" active={filter() === f.value} onPress={() => setFilter(f.value)}>
                        {f.label}
                      </Chip>
                    );
                  }}
                </Each>
              </Row>
              <Each of={items()} key={(s) => s.title}>
                {(source, index) => {
                  const s = source();
                  const i = sources().findIndex((x) => x.title === s.title);
                  return (
                    <Reveal delay={staggerDelay(index())}>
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
                        icon="ext"
                        size={22}
                        label={`Open ${s.title}`}
                        onPress={() => select(i)}
                      />
                    </Row>
                    </Reveal>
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
