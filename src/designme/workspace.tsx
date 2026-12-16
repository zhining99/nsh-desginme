import { Easing, Scroll, Text, View, createAnimatedValue, createMotion, effect, reduceMotion, signal, untracked, type JSX, type TextStyle } from "nsh";
import { Input } from "nsh/base";
import {
  Badge,
  Chip,
  Col,
  Divider,
  Dot,
  Field,
  Fold,
  GlideSurface,
  Icon,
  IconButton,
  Kbd,
  LiveDot,
  Panel,
  Pill,
  Popover,
  ProgressBar,
  Reveal,
  Row,
  SectionLabel,
  Spinner,
  Switch,
  T,
  Tag,
  staggerDelay,
  type IconName,
} from "../primitives";
import { inkOn, ui } from "../theme";

/* ================================================================ Shared bits */

function HeadMark(props: { icon: IconName }) {
  return (
    <View
      style={{
        width: 28,
        height: 28,
        borderRadius: ui().square ? 0 : 8,
        backgroundColor: ui().c.chip,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Icon name={props.icon} size={14} tone="fg2" />
    </View>
  );
}

function typeStyle(size: number, weight: TextStyle["fontWeight"], color: string, mono = false): TextStyle {
  return {
    fontFamily: mono ? ui().mono : ui().sans,
    fontSize: size,
    fontWeight: weight,
    lineHeight: Math.round(size * 1.45),
    color,
  };
}

function BrandTile(props: { label: string; bg: string; fg: string; size?: number }) {
  const size = props.size ?? 28;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: ui().square ? 0 : 8,
        backgroundColor: props.bg,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <T size={Math.round(size * 0.46)} weight={600} color={props.fg}>{props.label}</T>
    </View>
  );
}

function FileTypeChip(props: { label: string; fg: string; bg: string }) {
  return (
    <View
      style={{
        height: 18,
        paddingHorizontal: 5,
        borderRadius: ui().square ? 0 : 4,
        backgroundColor: props.bg,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <T size={9.5} weight={600} mono color={props.fg} caps>{props.label}</T>
    </View>
  );
}

function MiniProgress(props: { value: number; width?: number }) {
  return (
    <View
      style={{
        width: props.width ?? 62,
        height: 4,
        borderRadius: 999,
        backgroundColor: ui().c.rail,
        overflow: "hidden",
        flexShrink: 0,
        position: "relative",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          height: 4,
          width: "100%",
          borderRadius: 999,
          backgroundColor: ui().c.accentMark,
          transformOrigin: "left",
          transform: [{ scaleX: Math.max(0, Math.min(1, props.value / 100)) }],
          transitionProperty: "transform",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        }}
      />
    </View>
  );
}

/* ================================================================ 1. Tool rail */

export interface ToolRailTool {
  id: string;
  name: string;
  shortcut: string;
  icon: IconName;
  badge?: number;
}

export const TOOL_RAIL_TOOLS: ToolRailTool[] = [
  { id: "select", name: "Select", shortcut: "V", icon: "cursor" },
  { id: "hand", name: "Pan", shortcut: "H", icon: "hand" },
  { id: "sticky", name: "Sticky note", shortcut: "S", icon: "sticky" },
  { id: "pen", name: "Pen", shortcut: "P", icon: "pen" },
  { id: "eraser", name: "Eraser", shortcut: "E", icon: "eraser" },
  { id: "shape", name: "Shape", shortcut: "R", icon: "shape" },
  { id: "arrow", name: "Connector", shortcut: "A", icon: "connector" },
  { id: "text", name: "Text", shortcut: "T", icon: "text" },
  { id: "comment", name: "Comment", shortcut: "C", icon: "comment", badge: 3 },
];

export interface ToolRailProps {
  tools?: ToolRailTool[];
  defaultActive?: number;
  onChange?: (tool: ToolRailTool) => void;
  onHover?: (tool: ToolRailTool | null) => void;
}

export function ToolRail(props: ToolRailProps) {
  const tools = props.tools ?? TOOL_RAIL_TOOLS;
  const active = signal(props.defaultActive ?? 0);
  const hovered = signal(-1);
  const pick = (id: string) => {
    const index = tools.findIndex((tool) => tool.id === id);
    if (index < 0) return;
    active.set(index);
    props.onChange?.(tools[index]);
  };
  return (
    <View
      style={{
        position: "relative",
        padding: 4,
        borderRadius: ui().r.pill,
        backgroundColor: ui().c.raised,
        boxShadow: ui().shadow.pop,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 4,
          top: 4,
          width: 32,
          height: 32,
          borderRadius: ui().r.pill,
          backgroundColor: ui().c.accentBg,
          pointerEvents: "none",
          translate: [0, active() * 36],
          transitionProperty: "transform",
          transitionDuration: ui().motion.base,
          transitionTimingFunction: ui().motion.ease,
        }}
      />
      <Col gap={4} style={{ position: "relative" }}>
        <Each of={tools}>
          {(tool, i) => (
            <Reveal delay={staggerDelay(i())}>
              <View
                style={{ position: "relative", width: 32, height: 32 }}
                onMouseEnter={() => {
                  hovered.set(i());
                  props.onHover?.(tool());
                }}
                onMouseLeave={() => {
                  hovered.set(-1);
                  props.onHover?.(null);
                }}
              >
                <GlideSurface
                  role="button"
                  focusable
                  accessibilityLabel={`${tool().name}, ${tool().shortcut}`}
                  accessibilityState={{ selected: active() === i() }}
                  onPress={() => pick(tool().id)}
                  captureKeys="all"
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown" || event.key === "ArrowRight") pick(tools[(i() + 1) % tools.length].id);
                    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") pick(tools[(i() - 1 + tools.length) % tools.length].id);
                    else {
                      const match = tools.find((entry) => entry.shortcut.toLowerCase() === event.key.toLowerCase());
                      if (match) pick(match.id);
                    }
                  }}
                  glideColor={active() === i() ? ui().c.accentBg : ui().c.row}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: ui().r.pill,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "transparent",
                    cursor: "pointer",
                  }}
                  activeStyle={{ opacity: 0.82 }}
                  focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
                >
                  <Each of={[active() === i() ? "on" : "off"]} key={(state) => state}>
                    {(state) => (
                      <Icon
                        name={tool().icon}
                        size={15}
                        color={state() === "on" ? ui().c.accentFg : ui().c.fg2}
                      />
                    )}
                  </Each>
                </GlideSurface>
              <If when={!!tool().badge}>
                <View style={{ position: "absolute", top: -3, right: -3 }}>
                  <Badge>{String(tool().badge)}</Badge>
                </View>
              </If>
                <If when={hovered() === i()}>
                  <Reveal
                    delay={0}
                    style={{
                      position: "absolute",
                      top: 5,
                      left: 40,
                      zIndex: 40,
                      pointerEvents: "none",
                    }}
                  >
                    <Row
                      gap={6}
                      style={{
                        height: 22,
                        paddingHorizontal: 8,
                        borderRadius: ui().r.sm,
                        backgroundColor: ui().c.tipBg,
                        boxShadow: ui().shadow.pop,
                      }}
                    >
                      <T size={11} color={ui().c.tipFg}>{tool().name}</T>
                      <View
                        style={{
                          height: 14,
                          minWidth: 14,
                          paddingHorizontal: 3,
                          borderRadius: 3,
                          backgroundColor: "rgba(255,255,255,0.16)",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <T size={9.5} mono color={ui().c.tipFg}>{tool().shortcut}</T>
                      </View>
                    </Row>
                  </Reveal>
                </If>
              </View>
            </Reveal>
          )}
        </Each>
      </Col>
    </View>
  );
}

export function ToolRailDemo() {
  const picked = signal(TOOL_RAIL_TOOLS[0]);
  return (
    <Row gap={22} align="flex-start" justify="center" style={{ width: "100%", maxWidth: 440 }}>
      <ToolRail onChange={(tool) => picked.set(tool)} />
      <Col gap={5} style={{ paddingTop: 6, minWidth: 0 }}>
        <T size={10.5} weight={500} tone="muted" caps>Active tool</T>
        <Each of={[picked()]} key={(tool) => tool.id}>
          {(tool) => (
            <Row gap={8}>
              <T size={16} weight={500}>{tool().name}</T>
              <Kbd>{tool().shortcut}</Kbd>
            </Row>
          )}
        </Each>
        <T size={12} tone="muted" style={{ maxWidth: 230 }}>
          Pick a tool. Hover the rail to see each name and its key.
        </T>
      </Col>
    </Row>
  );
}

/* ================================================================ 2. Zoom bar */

export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2, 3, 4];
const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 1.5, 2];

export interface ZoomBarProps {
  defaultZoom?: number;
  steps?: number[];
  presets?: number[];
  fitZoom?: number;
  onChange?: (zoom: number) => void;
  onFit?: () => void;
}

export function ZoomBar(props: ZoomBarProps) {
  const steps = props.steps?.length ? props.steps : ZOOM_STEPS;
  const presetZooms = props.presets?.length ? props.presets : ZOOM_PRESETS;
  const fitZoom = props.fitZoom ?? 0.75;
  const zoom = signal(props.defaultZoom ?? 1);
  const shown = signal(Math.round((props.defaultZoom ?? 1) * 100));
  const presets = signal(false);
  const boardScale = createAnimatedValue(props.defaultZoom ?? 1);

  const setZoom = (value: number) => {
    zoom.set(value);
    props.onChange?.(value);
  };

  const fit = () => {
    setZoom(fitZoom);
    props.onFit?.();
  };

  effect(() => {
    const target = zoom();
    const targetPct = Math.round(target * 100);
    if (reduceMotion()) {
      shown.set(targetPct);
      boardScale.set(target);
      return;
    }
    boardScale.timing(target, { duration: ui().motion.base, easing: Easing.out(Easing.cubic) });
    const from = untracked(() => shown());
    let frame = 0;
    const total = 11;
    const id = setInterval(() => {
      frame += 1;
      const t = Math.min(1, frame / total);
      const eased = 1 - Math.pow(1 - t, 3);
      shown.set(Math.round(from + (targetPct - from) * eased));
      if (t >= 1) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  });

  const canOut = () => zoom() > steps[0] + 0.001;
  const canIn = () => zoom() < steps[steps.length - 1] - 0.001;
  const step = (direction: 1 | -1) => {
    const current = zoom();
    const next = direction > 0
      ? steps.find((value) => value > current + 0.001)
      : [...steps].reverse().find((value) => value < current - 0.001);
    if (next !== undefined) setZoom(next);
  };

  return (
    <Col align="center" gap={18} style={{ width: "100%", maxWidth: 440 }}>
      <View
        style={{
          width: "100%",
          maxWidth: 400,
          height: 148,
          borderRadius: ui().r.card,
          backgroundColor: ui().c.stage,
          boxShadow: `inset 0 0 0 1px ${ui().c.line}`,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 226,
            height: 112,
            borderRadius: ui().r.inner,
            backgroundColor: ui().c.surface,
            boxShadow: ui().shadow.lift,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 7,
            scale: boardScale,
          }}
        >
          <Row gap={5}>
            <Dot color={ui().c.c5} size={6} />
            <Dot color={ui().c.c4} size={6} />
            <Dot color={ui().c.c3} size={6} />
            <View style={{ flex: 1 }} />
            <T size={8.5} mono tone="faint">board / lumen</T>
          </Row>
          <Row gap={7} style={{ flex: 1 }}>
            <View style={{ width: 76, height: 58, borderRadius: ui().square ? 0 : 6, backgroundColor: ui().c.accentBg, boxShadow: `inset 0 0 0 1px ${ui().c.accentMark}` }} />
            <Col gap={6} style={{ flex: 1 }}>
              <View style={{ height: 9, width: "78%", borderRadius: 3, backgroundColor: ui().c.soft }} />
              <View style={{ height: 9, width: "55%", borderRadius: 3, backgroundColor: ui().c.soft }} />
              <View style={{ height: 9, width: "66%", borderRadius: 3, backgroundColor: ui().c.chip }} />
            </Col>
          </Row>
          <Row gap={6}>
            <View style={{ width: 14, height: 14, borderRadius: 999, backgroundColor: ui().c.chip }} />
            <View style={{ width: 48, height: 6, borderRadius: 999, backgroundColor: ui().c.soft }} />
            <View style={{ flex: 1 }} />
            <View style={{ width: 34, height: 6, borderRadius: 999, backgroundColor: ui().c.soft }} />
          </Row>
        </View>
      </View>

      <View style={{ position: "relative" }}>
        <Panel
          pad={4}
          elevation="pop"
          style={{ display: "flex", flexDirection: "row", alignItems: "center", borderRadius: ui().r.pill }}
        >
          <View
            role="button"
            focusable
            accessibilityLabel="Undo"
            onPress={() => {}}
            style={{ width: 30, height: 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            hoverStyle={{ backgroundColor: ui().c.row }}
            activeStyle={{ opacity: 0.7 }}
          >
            <Icon name="undo" size={14} tone="fg2" />
          </View>
          <View
            role="button"
            focusable
            accessibilityLabel="Redo"
            onPress={() => {}}
            style={{ width: 30, height: 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            hoverStyle={{ backgroundColor: ui().c.row }}
            activeStyle={{ opacity: 0.7 }}
          >
            <Icon name="redo" size={14} tone="fg2" />
          </View>
          <View style={{ width: 1, height: 16, marginHorizontal: 4, backgroundColor: ui().c.line, flexShrink: 0 }} />
          <View
            role="button"
            focusable
            accessibilityLabel="Zoom out"
            onPress={() => step(-1)}
            style={{ width: 30, height: 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: canOut() ? "pointer" : "not-allowed" }}
            hoverStyle={canOut() ? { backgroundColor: ui().c.row } : undefined}
            activeStyle={{ opacity: 0.7 }}
          >
            <If when={canOut()} else={<Icon name="minus" size={14} tone="dis" />}>
              <Icon name="minus" size={14} tone="fg2" />
            </If>
          </View>
          <View
            role="button"
            focusable
            accessibilityLabel={`Zoom ${shown()} percent, choose a preset`}
            onPress={() => presets.set(!presets())}
            style={{
              minWidth: 52,
              height: 30,
              paddingHorizontal: 5,
              borderRadius: ui().r.pill,
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "row",
              gap: 4,
              cursor: "pointer",
              backgroundColor: presets() ? ui().c.row : "transparent",
            }}
            hoverStyle={{ backgroundColor: ui().c.row }}
            activeStyle={{ opacity: 0.8 }}
          >
            <Each of={[shown()]} key={(value) => value}>
              {(value) => (
                <T size={12.5} mono weight={500} style={{ fontVariant: ["tabular-nums"] }}>{value()}%</T>
              )}
            </Each>
            <Icon
              name="chev-d"
              size={10}
              tone="muted"
              style={{
                transform: [{ rotate: presets() ? 180 : 0 }],
                transitionProperty: "transform",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
            />
          </View>
          <View
            role="button"
            focusable
            accessibilityLabel="Zoom in"
            onPress={() => step(1)}
            style={{ width: 30, height: 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: canIn() ? "pointer" : "not-allowed" }}
            hoverStyle={canIn() ? { backgroundColor: ui().c.row } : undefined}
            activeStyle={{ opacity: 0.7 }}
          >
            <If when={canIn()} else={<Icon name="plus" size={14} tone="dis" />}>
              <Icon name="plus" size={14} tone="fg2" />
            </If>
          </View>
          <View style={{ width: 1, height: 16, marginHorizontal: 4, backgroundColor: ui().c.line, flexShrink: 0 }} />
          <View
            role="button"
            focusable
            accessibilityLabel="Fit to screen"
            onPress={fit}
            style={{ width: 30, height: 30, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
            hoverStyle={{ backgroundColor: ui().c.row }}
            activeStyle={{ opacity: 0.7 }}
          >
            <Icon name="fit" size={14} tone="fg2" />
          </View>
        </Panel>
        <If when={presets()}>
          <Reveal>
          <Popover bottom={40} left={26} width={152} title="Zoom">
            <Each of={presetZooms}>
              {(value) => (
                <View
                  role="menuitemradio"
                  accessibilityState={{ checked: Math.round(zoom() * 100) === Math.round(value() * 100) }}
                  focusable
                  onPress={() => {
                    setZoom(value());
                    presets.set(false);
                  }}
                  style={{
                    height: 28,
                    paddingHorizontal: 8,
                    borderRadius: ui().r.sm,
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    cursor: "pointer",
                    backgroundColor: Math.round(zoom() * 100) === Math.round(value() * 100) ? ui().c.row : "transparent",
                    transitionProperty: "background-color",
                    transitionDuration: ui().motion.fast,
                    transitionTimingFunction: ui().motion.ease,
                  }}
                  hoverStyle={{ backgroundColor: ui().c.row }}
                >
                  <T size={12} mono style={{ flex: 1 }}>{Math.round(value() * 100)}%</T>
                  <If when={Math.round(zoom() * 100) === Math.round(value() * 100)}>
                    <Icon name="check" size={11} tone="accentFg" />
                  </If>
                </View>
              )}
            </Each>
          </Popover>
          </Reveal>
        </If>
      </View>
      <T size={11.5} tone="muted">{`− and + step zoom · Fit sets the board to ${Math.round(fitZoom * 100)}%`}</T>
    </Col>
  );
}

export function ZoomBarDemo() {
  return <ZoomBar />;
}

/* ================================================================ 3. Run drawer */

export type RunTab = "log" | "steps" | "artifacts";
export type RunState = "running" | "passed" | "stopped";
export type RunLevel = "info" | "warn" | "error";

export interface RunLogLine { at: string; level: RunLevel; text: string }
export interface RunStepLine { title: string; detail: string; ms: string; icon: IconName }
export interface RunArtifact { name: string; kind: string; size: string }

const RUN_LOG: RunLogLine[] = [
  { at: "00.12", level: "info", text: "Run started by Mia" },
  { at: "00.48", level: "info", text: "Trigger: design review requested" },
  { at: "01.20", level: "info", text: "Reading src/components/ToolRail.tsx" },
  { at: "02.60", level: "warn", text: "Two images are missing alt text" },
  { at: "03.90", level: "info", text: "Drafting the review summary" },
  { at: "05.10", level: "info", text: "Run finished · 4 files read" },
];

const RUN_STEPS: RunStepLine[] = [
  { title: "Trigger", detail: "Design review requested", ms: "0.4s", icon: "bolt" },
  { title: "Read files", detail: "4 files", ms: "2.1s", icon: "file-text" },
  { title: "Draft summary", detail: "Model call", ms: "2.6s", icon: "spark" },
];

const RUN_ARTIFACTS: RunArtifact[] = [
  { name: "review-summary.md", kind: "MD", size: "4.2 KB" },
  { name: "findings.json", kind: "JSON", size: "1.8 KB" },
  { name: "screens-review.png", kind: "PNG", size: "312 KB" },
];

function levelColors(level: RunLevel) {
  const c = ui().c;
  if (level === "warn") return { fg: c.warn, bg: c.warnBg };
  if (level === "error") return { fg: c.bad, bg: c.badBg };
  return { fg: c.pb, bg: c.pbBg };
}

function RunLogRow(props: { line: RunLogLine }) {
  const colors = levelColors(props.line.level);
  const motion = createMotion({
    enter: {
      keyframes: { opacity: [0, 1], translateY: [4, 0] },
      duration: ui().motion.enter,
      easing: Easing.out(Easing.cubic),
    },
  });
  return (
    <GlideSurface
      glideColor={ui().c.row}
      style={[{ minHeight: 25, paddingHorizontal: 10, borderRadius: ui().r.sm }, motion.style]}
    >
      <Row gap={8} style={{ flex: 1 }}>
        <T size={10} mono tone="faint" style={{ width: 34, fontVariant: ["tabular-nums"] }}>{props.line.at}</T>
        <View
          style={{
            height: 15,
            minWidth: 30,
            paddingHorizontal: 4,
            borderRadius: ui().square ? 0 : 3,
            backgroundColor: colors.bg,
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <T size={8.5} weight={600} color={colors.fg} caps>{props.line.level}</T>
        </View>
        <T size={11.5} tone={props.line.level === "warn" ? "warn" : "fg2"} style={{ flex: 1 }} numberOfLines={1}>{props.line.text}</T>
      </Row>
    </GlideSurface>
  );
}

export interface RunDrawerState {
  open: boolean;
  tab: RunTab;
  status: RunState;
}

export interface RunDrawerProps {
  title?: string;
  meta?: string;
  defaultOpen?: boolean;
  defaultTab?: RunTab;
  defaultStatus?: RunState;
  log?: RunLogLine[];
  steps?: RunStepLine[];
  artifacts?: RunArtifact[];
  onChange?: (state: RunDrawerState) => void;
  onStop?: () => void;
  onRestart?: () => void;
}

export function RunDrawer(props: RunDrawerProps) {
  const log = props.log ?? RUN_LOG;
  const steps = props.steps ?? RUN_STEPS;
  const artifacts = props.artifacts ?? RUN_ARTIFACTS;
  const title = props.title ?? "Test run #2088";
  const meta = props.meta ?? "5.1s · 8.1k";
  const initialStatus = props.defaultStatus ?? "running";
  const open = signal(props.defaultOpen ?? true);
  const tab = signal<RunTab>(props.defaultTab ?? "log");
  const status = signal<RunState>(initialStatus);
  const follow = signal(true);
  const shown = signal(reduceMotion() || initialStatus === "passed" ? log.length : 1);

  const report = () => props.onChange?.({ open: open(), tab: tab(), status: status() });

  const setOpen = (value: boolean) => {
    open.set(value);
    report();
  };

  const setTab = (value: RunTab) => {
    tab.set(value);
    report();
  };

  const setStatus = (value: RunState) => {
    status.set(value);
    report();
  };

  const restart = () => {
    shown.set(reduceMotion() ? log.length : 1);
    setStatus("running");
    props.onRestart?.();
  };

  const stop = () => {
    setStatus("stopped");
    props.onStop?.();
  };

  effect(() => {
    if (status() !== "running" || reduceMotion()) return;
    const id = setInterval(() => {
      const count = untracked(() => shown());
      if (count >= log.length) {
        setStatus("passed");
        return;
      }
      shown.set(count + 1);
    }, 1050);
    return () => clearInterval(id);
  });

  const stepState = (index: number) => {
    const state = status();
    if (state === "running") return index < shown() / 2 ? "done" : index === Math.min(steps.length - 1, Math.floor(shown() / 2)) ? "run" : "wait";
    if (state === "passed") return "done";
    return index === 0 ? "done" : "stop";
  };

  const visibleLog = () => {
    const end = Math.min(shown(), log.length);
    return log.slice(Math.max(0, end - 5), end);
  };

  return (
    <Panel
      pad={0}
      elevation="card"
      style={{ width: "100%", maxWidth: 440, height: 332, overflow: "hidden", display: "flex", flexDirection: "column", alignSelf: "center" }}
    >
      <View
        style={{
          flex: 1,
          minHeight: 0,
          backgroundColor: ui().c.stage,
          alignItems: "center",
          justifyContent: "center",
          padding: 12,
        }}
      >
        <Row gap={4} align="center">
          <Each of={steps}>
            {(step, i) => (
              <Row gap={4} align="center">
                <If when={i() > 0}>
                  <View style={{ width: 12, height: 1.5, backgroundColor: i() <= shown() / 2 ? ui().c.lineStrong : ui().c.faint }} />
                </If>
                <Row
                  gap={6}
                  style={{
                    height: 30,
                    paddingHorizontal: 8,
                    borderRadius: ui().square ? 0 : 7,
                    backgroundColor: ui().c.surface,
                    boxShadow: stepState(i()) === "run"
                      ? `inset 0 0 0 1.5px ${ui().c.accentMark}`
                      : `inset 0 0 0 1px ${ui().c.line}`,
                  }}
                >
                  <Each of={[stepState(i())]} key={(state) => state}>
                    {(state) => (
                      <Icon
                        name={step().icon}
                        size={12}
                        color={state() === "run" ? ui().c.accentFg : state() === "done" ? ui().c.okMark : ui().c.muted}
                      />
                    )}
                  </Each>
                  <T size={11.5} weight={500} numberOfLines={1}>{step().title}</T>
                </Row>
              </Row>
            )}
          </Each>
        </Row>
      </View>

      <View
        style={{
          flexShrink: 0,
          backgroundColor: ui().c.surface,
          borderTopWidth: 1,
          borderTopColor: ui().c.line,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        <Row gap={8} style={{ height: 44, paddingHorizontal: 14, flexShrink: 0 }}>
          <GlideSurface
            role="button"
            focusable
            accessibilityLabel={open() ? "Collapse the run" : "Expand the run"}
            onPress={() => setOpen(!open())}
            glideColor={ui().c.row}
            style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 7, cursor: "pointer", minWidth: 0, height: 30 }}
            activeStyle={{ opacity: 0.65 }}
          >
            <Row gap={7} style={{ flex: 1 }}>
              <Icon
                name="chev-u"
                size={12}
                tone="muted"
                style={{
                  transform: [{ rotate: open() ? 180 : 0 }],
                  transitionProperty: "transform",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
              />
              <T size={13} weight={500} numberOfLines={1}>{title}</T>
            </Row>
          </GlideSurface>
          <If
            when={status() === "running"}
            else={
              <If
                when={status() === "passed"}
                else={
                  <Reveal>
                    <Row gap={4} style={{ height: 20, paddingHorizontal: 7, borderRadius: ui().r.tag, backgroundColor: ui().c.chip }}>
                      <Dot color={ui().c.muted} size={5} />
                      <T size={10.5} weight={500} tone="muted">Stopped</T>
                    </Row>
                  </Reveal>
                }
              >
                <Reveal>
                  <Row gap={4} style={{ height: 20, paddingHorizontal: 7, borderRadius: ui().r.tag, backgroundColor: ui().c.okBg }}>
                    <Icon name="check" size={10} color={ui().c.ok} />
                    <T size={10.5} weight={500} color={ui().c.ok}>Passed</T>
                  </Row>
                </Reveal>
              </If>
            }
          >
            <Reveal>
              <Row gap={5} style={{ height: 20, paddingHorizontal: 7, borderRadius: ui().r.tag, backgroundColor: ui().c.accentBg }}>
                <Spinner size={9} color={ui().c.accentFg} duration={900} />
                <T size={10.5} weight={500} color={ui().c.accentFg}>Running</T>
              </Row>
            </Reveal>
          </If>
          <T size={11.5} tone="muted" numberOfLines={1} style={{ fontVariant: ["tabular-nums"] }}>{meta}</T>
          <View style={{ flex: 1 }} />
          <If
            when={status() === "running"}
            else={<Pill size="sm" variant="ghost" icon="refresh" onPress={restart}>Run again</Pill>}
          >
            <Pill size="sm" variant="ghost" icon="stop" onPress={stop}>Stop</Pill>
          </If>
          <IconButton
            icon="target"
            size={28}
            variant={follow() ? "on" : "ghost"}
            label="Follow the run"
            accessibilityState={{ pressed: follow() }}
            onPress={() => follow.set(!follow())}
          />
        </Row>

        <Fold open={open()} style={{ flexShrink: 0 }}>
        <Row gap={2} style={{ paddingHorizontal: 10, boxShadow: `inset 0 -1px 0 ${ui().c.line}`, flexShrink: 0 }}>
          <Each of={["log", "steps", "artifacts"] as RunTab[]}>
            {(option) => (
              <GlideSurface
                role="tab"
                focusable
                accessibilityState={{ selected: tab() === option() }}
                onPress={() => setTab(option())}
                glideColor={ui().c.row}
                style={{
                  height: 32,
                  paddingHorizontal: 10,
                  justifyContent: "center",
                  cursor: "pointer",
                  boxShadow: tab() === option() ? `inset 0 -1.5px 0 ${ui().c.fg}` : undefined,
                  transitionProperty: "box-shadow",
                  transitionDuration: ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
              >
                <Each of={[tab() === option() ? "on" : "off"]} key={(state) => state}>
                  {(state) => (
                    <T size={12} weight={state() === "on" ? 500 : 400} tone={state() === "on" ? "fg" : "muted"}>
                      {option()}
                    </T>
                  )}
                </Each>
              </GlideSurface>
            )}
          </Each>
        </Row>

        <View style={{ height: 160, minHeight: 0, overflow: "hidden", position: "relative" }}>
          <Fold open={tab() === "log"} duration={ui().motion.fast} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
            <Col gap={0} style={{ paddingVertical: 5 }}>
              <If
                when={visibleLog().length === 0}
                else={
                  <Each of={visibleLog()} key={(line) => `${line.at}:${line.text}`}>
                    {(line) => <RunLogRow line={line()} />}
                  </Each>
                }
              >
                <T size={11.5} tone="muted" style={{ paddingHorizontal: 10, paddingVertical: 12 }}>No lines in this run yet.</T>
              </If>
            </Col>
          </Fold>

          <Fold open={tab() === "steps"} duration={ui().motion.fast} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
            <Col gap={2} style={{ padding: 8 }}>
              <Each of={steps}>
                {(step, i) => (
                  <Reveal delay={staggerDelay(i())}>
                    <GlideSurface
                      glideColor={ui().c.row}
                      style={{
                        height: 38,
                        paddingHorizontal: 8,
                        borderRadius: ui().r.sm,
                        backgroundColor: stepState(i()) === "run" ? ui().c.accentBg : "transparent",
                      }}
                    >
                      <Row gap={9} style={{ flex: 1 }}>
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: ui().square ? 0 : 6,
                            backgroundColor: ui().c.chip,
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon name={step().icon} size={12} tone="fg2" />
                        </View>
                        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
                          <T size={12.5} weight={500}>{step().title}</T>
                          <T size={10.5} tone="muted">{step().detail}</T>
                        </Col>
                        <If
                          when={stepState(i()) === "done"}
                          else={
                            <If when={stepState(i()) === "run"} else={<T size={10.5} tone="faint">Waiting</T>}>
                              <Spinner size={11} />
                            </If>
                          }
                        >
                          <Row gap={5}>
                            <Icon name="check" size={11} tone="ok" />
                            <T size={11} mono tone="muted">{step().ms}</T>
                          </Row>
                        </If>
                      </Row>
                    </GlideSurface>
                  </Reveal>
                )}
              </Each>
            </Col>
          </Fold>

          <Fold open={tab() === "artifacts"} duration={ui().motion.fast} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
            <Col gap={2} style={{ padding: 8 }}>
              <Each of={artifacts}>
                {(artifact, i) => (
                  <Reveal delay={staggerDelay(i())}>
                    <GlideSurface glideColor={ui().c.row} style={{ height: 38, paddingHorizontal: 8, borderRadius: ui().r.sm }}>
                      <Row gap={9} style={{ flex: 1 }}>
                        <View
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: ui().square ? 0 : 6,
                            backgroundColor: ui().c.chip,
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          <Icon name="file" size={12} tone="fg2" />
                        </View>
                        <T size={12.5} style={{ flex: 1 }} numberOfLines={1}>{artifact().name}</T>
                        <FileTypeChip label={artifact().kind} fg={ui().c.pb} bg={ui().c.pbBg} />
                        <T size={10.5} mono tone="muted" style={{ width: 46, textAlign: "right" }}>{artifact().size}</T>
                      </Row>
                    </GlideSurface>
                  </Reveal>
                )}
              </Each>
            </Col>
          </Fold>
        </View>
        </Fold>
      </View>
    </Panel>
  );
}

export function RunDrawerDemo() {
  return <RunDrawer />;
}

/* ================================================================ 4. Command palette */

export type CommandTone = "b" | "l" | "m" | "p" | "y";

export interface PaletteCommand {
  group: string;
  label: string;
  hint?: string;
  keys?: string[];
  icon: IconName;
  tone?: CommandTone;
}

const GROUP_ORDER = ["Go to", "Create", "Agent"];

const PALETTE_COMMANDS: PaletteCommand[] = [
  { group: "Go to", label: "Inbox", hint: "3 unread", keys: ["G", "I"], icon: "mail", tone: "b" },
  { group: "Go to", label: "Design files", hint: "src/components", keys: ["G", "F"], icon: "folder", tone: "b" },
  { group: "Go to", label: "Settings", hint: "Workspace", keys: ["G", "S"], icon: "gear", tone: "b" },
  { group: "Create", label: "New page", hint: "From a template", keys: ["C", "P"], icon: "plus", tone: "l" },
  { group: "Create", label: "New task", hint: "Assign to the agent", keys: ["C", "T"], icon: "ok", tone: "l" },
  { group: "Create", label: "Invite teammate", hint: "By email", icon: "users", tone: "l" },
  { group: "Agent", label: "Run a workflow", hint: "Weekly design QA", keys: ["R", "W"], icon: "spark", tone: "m" },
  { group: "Agent", label: "Open the terminal", hint: "Local sandbox", icon: "term", tone: "m" },
];

function toneColors(tone?: CommandTone) {
  const c = ui().c;
  switch (tone) {
    case "l": return { fg: c.pl, bg: c.plBg };
    case "m": return { fg: c.pm, bg: c.pmBg };
    case "p": return { fg: c.pp, bg: c.ppBg };
    case "y": return { fg: c.py, bg: c.pyBg };
    default: return { fg: c.pb, bg: c.pbBg };
  }
}

const matchesLetters = (label: string, query: string) => {
  const text = label.toLowerCase();
  let at = 0;
  for (const char of query.toLowerCase()) {
    at = text.indexOf(char, at);
    if (at < 0) return false;
    at += 1;
  }
  return true;
};

interface PaletteView {
  key: string;
  kind: "group" | "item" | "ask";
  label: string;
  command?: PaletteCommand;
}

function paletteLayout(query: string, commands: PaletteCommand[], groups: string[]): PaletteView[] {
  const text = query.trim();
  const rows: PaletteView[] = [];
  for (const group of groups) {
    const items = commands.filter((command) => command.group === group && matchesLetters(command.label, text));
    if (!items.length) continue;
    rows.push({ key: `group:${group}`, kind: "group", label: group });
    for (const command of items) rows.push({ key: `item:${command.label}`, kind: "item", label: command.label, command });
  }
  if (text) rows.push({ key: "ask", kind: "ask", label: `Ask the agent “${text}”` });
  return rows;
}

function firstItemIndex(rows: PaletteView[]) {
  const index = rows.findIndex((row) => row.kind !== "group");
  return index < 0 ? 0 : index;
}

function paletteTop(rows: PaletteView[], index: number) {
  let top = 6;
  for (let i = 0; i < index && i < rows.length; i += 1) top += rows[i].kind === "group" ? 28 : 36;
  return top;
}

function palettePanelHeight(rows: PaletteView[]) {
  const listHeight = rows.reduce((height, row) => height + (row.kind === "group" ? 28 : 36), 12);
  return Math.min(396, 94 + listHeight);
}

export interface PaletteAction {
  kind: "command" | "ask";
  label: string;
  query: string;
  command?: PaletteCommand;
}

export interface CommandPaletteProps {
  commands?: PaletteCommand[];
  groups?: string[];
  placeholder?: string;
  defaultQuery?: string;
  autoFocus?: boolean;
  onAction?: (action: PaletteAction) => void;
  onQueryChange?: (query: string) => void;
}

export function CommandPalette(props: CommandPaletteProps) {
  const commands = props.commands ?? PALETTE_COMMANDS;
  const groups = props.groups ?? (props.commands ? [...new Set(props.commands.map((command) => command.group))] : GROUP_ORDER);
  const layout = (text: string) => paletteLayout(text, commands, groups);
  const initialQuery = props.defaultQuery ?? "";
  const query = signal(initialQuery);
  const hi = signal(firstItemIndex(layout(initialQuery)));
  const status = signal("");
  const busy = signal<string | null>(null);
  const resetNonce = signal(0);
  const placeholder = props.placeholder ?? "Search or ask the agent";

  const onQuery = (value: string) => {
    query.set(value);
    hi.set(firstItemIndex(layout(value)));
    props.onQueryChange?.(value);
  };

  const clearQuery = () => {
    onQuery("");
    resetNonce.update((nonce) => nonce + 1);
  };

  const move = (direction: number) => {
    const rows = layout(query());
    if (!rows.length) return;
    let index = hi();
    for (let count = 0; count < rows.length; count += 1) {
      index = (index + direction + rows.length) % rows.length;
      if (rows[index].kind !== "group") {
        hi.set(index);
        return;
      }
    }
  };

  const runAt = (index: number) => {
    const rows = layout(query());
    const chosen = rows[index];
    const target = !chosen || chosen.kind === "group" ? rows.find((row) => row.kind !== "group") : chosen;
    if (!target) return;
    const label = target.kind === "ask" ? "Sent to the agent" : `Ran: ${target.command?.label ?? ""}`;
    const key = target.key;
    status.set(label);
    busy.set(key);
    props.onAction?.({
      kind: target.kind === "ask" ? "ask" : "command",
      label: target.command?.label ?? target.label,
      query: query().trim(),
      command: target.command,
    });
    setTimeout(() => busy.update((current) => (current === key ? null : current)), reduceMotion() ? 0 : 650);
  };

  return (
    <Panel
      pad={0}
      elevation="pop"
      style={{
        width: "100%",
        maxWidth: 440,
        height: palettePanelHeight(layout(query())),
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignSelf: "center",
      }}
    >
      <Row gap={8} style={{ paddingHorizontal: 14, height: 52, borderBottomWidth: 1, borderBottomColor: ui().c.line, flexShrink: 0 }}>
        <Icon name="search" size={15} tone="muted" />
        <View style={{ flex: 1, minWidth: 0, display: "flex" }}>
          <Each of={[resetNonce()]} key={(nonce) => nonce}>
            {() => (
              <Input
                value={query()}
                onChange={(event) => onQuery(event.value)}
                onSubmit={() => runAt(hi())}
                placeholder={placeholder}
                accessibilityLabel="Command"
                autoFocus={props.autoFocus}
                style={{ flex: 1, fontFamily: ui().sans, fontSize: 14, color: ui().c.fg, padding: 0, backgroundColor: "transparent" }}
              />
            )}
          </Each>
        </View>
        <View role="button" focusable accessibilityLabel="Clear search" onPress={clearQuery} style={{ cursor: "pointer" }}>
          <Kbd>esc</Kbd>
        </View>
      </Row>

      <Fold open={layout(query()).length > 0} style={{ flex: 1, minHeight: 0 }}>
        <Scroll style={{ position: "relative", height: "100%", paddingVertical: 6 }}>
          <If when={layout(query())[hi()]?.kind !== "group"}>
          <View
            style={{
              position: "absolute",
              left: 6,
              right: 6,
              top: 6,
              translate: [0, paletteTop(layout(query()), hi()) - 6],
              height: 36,
              borderRadius: ui().square ? 0 : 10,
              backgroundColor: ui().c.row,
              transitionProperty: "transform",
              transitionDuration: ui().motion.glide,
              transitionTimingFunction: ui().motion.ease,
              zIndex: 0,
            }}
          />
        </If>
        <Each of={layout(query())} key={(row) => row.key}>
          {(row, i) => (
            <Reveal delay={staggerDelay(i())}>
              <If
                when={row().kind === "group"}
                else={
                  <GlideSurface
                    role="option"
                    accessibilityLabel={row().label}
                    accessibilityState={{ selected: hi() === i() }}
                    focusable
                    onMouseEnter={() => hi.set(i())}
                    onPress={() => {
                      hi.set(i());
                      runAt(i());
                    }}
                    glideColor={ui().c.row}
                    style={{
                      zIndex: 1,
                      marginHorizontal: 6,
                      height: 36,
                      paddingHorizontal: 8,
                      borderRadius: ui().square ? 0 : 10,
                      cursor: "pointer",
                    }}
                  >
                    <View style={{ flex: 1, display: "flex", flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: ui().square ? 0 : 7,
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      backgroundColor: row().kind === "ask"
                        ? ui().c.accent
                        : hi() === i()
                          ? ui().c.surface
                          : toneColors(row().command?.tone).bg,
                      transitionProperty: "background-color",
                      transitionDuration: ui().motion.fast,
                    }}
                  >
                    <If
                      when={row().kind === "item" && busy() === row().key}
                      else={
                        <Icon
                          name={row().kind === "ask" ? "spark" : row().command?.icon ?? "spark"}
                          size={12}
                          color={row().kind === "ask" ? ui().c.onAccent : toneColors(row().command?.tone).fg}
                        />
                      }
                    >
                      <Spinner size={10} />
                    </If>
                  </View>
                  <Text
                    style={[typeStyle(13, hi() === i() ? 500 : 400, ui().c.fg), { flexShrink: 1, numberOfLines: 1 }]}
                  >
                    {row().label}
                  </Text>
                  <If when={row().kind === "item" && !!row().command?.hint}>
                    <T size={11.5} tone="muted" numberOfLines={1} style={{ flex: 1 }}>{row().command?.hint ?? ""}</T>
                  </If>
                  <If when={row().kind === "item" && !!row().command?.keys}>
                    <Row gap={3} style={{ marginLeft: "auto", flexShrink: 0 }}>
                      <Each of={row().command?.keys ?? []}>
                        {(key) => <Kbd>{key()}</Kbd>}
                      </Each>
                    </Row>
                  </If>
                    <If when={row().kind === "ask" && hi() === i()}>
                      <View style={{ marginLeft: "auto" }}>
                        <Kbd>↵</Kbd>
                      </View>
                    </If>
                    </View>
                  </GlideSurface>
                }
              >
                <View style={{ height: 28, paddingHorizontal: 8, justifyContent: "center", position: "relative", zIndex: 1 }}>
                  <T size={10.5} weight={500} tone="muted" caps>{row().label}</T>
                </View>
              </If>
            </Reveal>
          )}
        </Each>
        </Scroll>
      </Fold>

      <Row gap={10} style={{ height: 42, paddingHorizontal: 14, borderTopWidth: 1, borderTopColor: ui().c.line, flexShrink: 0 }}>
        <Row gap={5} style={{ flex: 1, minWidth: 0 }}>
          <If when={!!status()}>
            <Reveal>
              <Row gap={5}>
                <Dot color={ui().c.okMark} size={5} />
                <Text style={[typeStyle(11, 400, ui().c.fg2), { numberOfLines: 1 }]}>{status()}</Text>
              </Row>
            </Reveal>
          </If>
          <If when={!status()}>
            <T size={11} tone="muted" numberOfLines={1}>{`${commands.length} command${commands.length === 1 ? "" : "s"}`}</T>
          </If>
        </Row>
        <Row gap={3}>
          <IconButton icon="chev-u" size={22} label="Previous command" onPress={() => move(-1)} />
          <IconButton icon="chev-d" size={22} label="Next command" onPress={() => move(1)} />
          <T size={11} tone="muted">move</T>
          <View style={{ width: 3 }} />
          <Kbd>↵</Kbd>
          <T size={11} tone="muted">run</T>
        </Row>
      </Row>
    </Panel>
  );
}

export function CommandPaletteDemo() {
  return <CommandPalette />;
}

/* ================================================================ 5. Team memory */

export type SourceTone = "b" | "l" | "m" | "p" | "y";

export interface MemoryNote {
  id: number;
  text: string;
  source: string;
  tone: SourceTone;
  pinned: boolean;
}

export interface TeamMemoryProps {
  title?: string;
  notes?: MemoryNote[];
  emptyTitle?: string;
  emptyHint?: string;
  placeholder?: string;
  onChange?: (notes: MemoryNote[]) => void;
}

const MEMORY_NOTES: MemoryNote[] = [
  { id: 1, text: "Headlines stay under eight words, and never end in a period.", source: "Brand guide", tone: "p", pinned: true },
  { id: 2, text: "Design reviews happen on Thursday afternoons, not Fridays.", source: "Slack", tone: "b", pinned: false },
  { id: 3, text: "The pricing page always ships with a yearly toggle.", source: "Notion", tone: "l", pinned: false },
  { id: 4, text: "Use “customer” in marketing copy and “user” in product copy.", source: "Figma", tone: "m", pinned: false },
];

export function TeamMemory(props: TeamMemoryProps) {
  const initialNotes = props.notes ?? MEMORY_NOTES;
  const notes = signal<MemoryNote[]>(initialNotes);
  const draft = signal("");
  const resetNonce = signal(0);
  const editing = signal<number | null>(null);
  const editDraft = signal("");
  let nextId = initialNotes.reduce((max, note) => Math.max(max, note.id), 0) + 1;

  const commit = (list: MemoryNote[]) => {
    notes.set(list);
    props.onChange?.(list);
  };

  const add = () => {
    const text = draft().trim();
    if (!text) return;
    commit([...notes(), { id: nextId, text, source: "You", tone: "y", pinned: false }]);
    nextId += 1;
    draft.set("");
    resetNonce.update((nonce) => nonce + 1);
  };

  const togglePin = (id: number) => {
    commit(notes().map((note) => (note.id === id ? { ...note, pinned: !note.pinned } : note)));
  };

  const forget = (id: number) => {
    commit(notes().filter((note) => note.id !== id));
    if (editing() === id) editing.set(null);
  };

  const startEdit = (note: MemoryNote) => {
    editing.set(note.id);
    editDraft.set(note.text);
  };

  const saveEdit = () => {
    const id = editing();
    const text = editDraft().trim();
    if (id === null || !text) return;
    commit(notes().map((note) => (note.id === id ? { ...note, text, source: "Edited by you", tone: "y" } : note)));
    editing.set(null);
  };

  const ordered = () => {
    const list = notes();
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  };

  return (
    <Panel pad={14} elevation="card" style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", alignSelf: "center" }}>
      <Row gap={12} style={{ paddingBottom: 8 }}>
        <HeadMark icon="book" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{props.title ?? "Team memory"}</T>
          <Text style={[typeStyle(12, 400, ui().c.muted), { numberOfLines: 1 }]}>
            {`${notes().length} notes · ${notes().filter((note) => note.pinned).length} pinned`}
          </Text>
        </Col>
      </Row>
      <Divider style={{ marginBottom: 6 }} />
      <Scroll style={{ maxHeight: 220, marginHorizontal: -6 }}>
        <If
          when={notes().length > 0}
          else={
            <Col align="center" gap={4} style={{ paddingVertical: 22 }}>
              <T size={13} weight={500}>{props.emptyTitle ?? "No memories yet"}</T>
              <T size={12} tone="muted">{props.emptyHint ?? "Add one below and the agent will keep it in mind."}</T>
            </Col>
          }
        >
          <Col gap={1}>
            <Each of={ordered()} key={(note) => note.id}>
              {(note, i) => (
                <Reveal delay={staggerDelay(i())}>
                <Row
                  gap={8}
                  align="flex-start"
                  style={{
                    paddingHorizontal: 6,
                    paddingVertical: 8,
                    borderRadius: ui().r.sm,
                    backgroundColor: note().pinned ? ui().c.sel : "transparent",
                    transitionProperty: "background-color",
                    transitionDuration: ui().motion.fast,
                  }}
                  hoverStyle={{ backgroundColor: note().pinned ? ui().c.sel : ui().c.row }}
                >
                  <IconButton
                    icon="pin"
                    size={24}
                    variant={note().pinned ? "on" : "ghost"}
                    label={note().pinned ? "Unpin memory" : "Pin memory"}
                    onPress={() => togglePin(note().id)}
                    style={{ marginTop: 1 }}
                  />
                  <Col gap={3} style={{ flex: 1, minWidth: 0 }}>
                    <If
                      when={editing() === note().id}
                      else={<T size={12.5} style={{ lineHeight: 18 }}>{note().text}</T>}
                    >
                      <Field
                        value={editDraft()}
                        onChange={(value) => editDraft.set(value)}
                        onSubmit={saveEdit}
                        placeholder="What should the agent remember?"
                        accessibilityLabel="Edit memory"
                        style={{ minHeight: 32 }}
                      />
                    </If>
                    <Row gap={6}>
                      <Tag tone={note().tone}>{note().source}</Tag>
                      <If when={note().pinned}>
                        <T size={10.5} tone="muted">Pinned</T>
                      </If>
                    </Row>
                  </Col>
                  <If
                    when={editing() === note().id}
                    else={
                      <IconButton
                        icon="edit"
                        size={24}
                        label="Edit memory"
                        onPress={() => startEdit(note())}
                        style={{ marginTop: 1 }}
                      />
                    }
                  >
                    <Row gap={1}>
                      <IconButton icon="check" size={24} label="Save memory" onPress={saveEdit} style={{ marginTop: 1 }} />
                      <IconButton icon="x" size={24} label="Cancel edit" onPress={() => editing.set(null)} style={{ marginTop: 1 }} />
                    </Row>
                  </If>
                  <IconButton
                    icon="trash"
                    size={24}
                    label="Forget memory"
                    onPress={() => forget(note().id)}
                    style={{ marginTop: 1 }}
                  />
                </Row>
                </Reveal>
              )}
            </Each>
          </Col>
        </If>
      </Scroll>
      <Row gap={8} style={{ paddingTop: 10, marginTop: 4, borderTopWidth: 1, borderTopColor: ui().c.line }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Each of={[resetNonce()]} key={(nonce) => nonce}>
            {() => (
              <Field
                value={draft()}
                onChange={(value) => draft.set(value)}
                onSubmit={add}
                placeholder={props.placeholder ?? "Add something the team should remember"}
                accessibilityLabel="New memory"
                style={{ minHeight: 36 }}
              />
            )}
          </Each>
        </View>
        <Each of={[draft().trim() ? "on" : "off"]} key={(state) => state}>
          {(state) => (
            <Pill size="sm" variant="primary" icon="plus" disabled={state() === "off"} onPress={add}>Add</Pill>
          )}
        </Each>
      </Row>
    </Panel>
  );
}

export function TeamMemoryDemo() {
  return <TeamMemory />;
}

/* ================================================================ 6. Tools and connections */

export interface ToolLink {
  id: string;
  name: string;
  detail: string;
  label?: string;
  bg?: string;
  fg?: string;
  on: boolean;
}

export interface ToolsAndConnectionsProps {
  title?: string;
  tools?: ToolLink[];
  onChange?: (tools: ToolLink[]) => void;
  onToggle?: (tool: ToolLink, on: boolean) => void;
}

function toolLinks(): ToolLink[] {
  const c = ui().c;
  return [
    { id: "github", name: "GitHub", detail: "Repos, issues and pull requests", label: "G", bg: c.ink, fg: c.onInk, on: true },
    { id: "linear", name: "Linear", detail: "Projects, cycles and issues", label: "L", bg: c.pl, fg: "#ffffff", on: true },
    { id: "slack", name: "Slack", detail: "Channels, threads and files", label: "S", bg: c.pm, fg: inkOn(c.pm), on: false },
  ];
}

export function ToolsAndConnections(props: ToolsAndConnectionsProps) {
  const tools = signal<ToolLink[]>(props.tools ?? toolLinks());
  const toggle = (id: string) => {
    const next = tools().map((tool) => (tool.id === id ? { ...tool, on: !tool.on } : tool));
    tools.set(next);
    props.onChange?.(next);
    const changed = next.find((tool) => tool.id === id);
    if (changed) props.onToggle?.(changed, changed.on);
  };
  const connected = () => tools().filter((tool) => tool.on).length;
  return (
    <Panel pad={14} elevation="card" style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", alignSelf: "center" }}>
      <Row gap={12} style={{ paddingBottom: 8 }}>
        <HeadMark icon="link" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{props.title ?? "Tools and connections"}</T>
          <Text style={[typeStyle(12, 400, ui().c.muted), { numberOfLines: 1 }]}>
            {`${connected()} of ${tools().length} connected`}
          </Text>
        </Col>
      </Row>
      <Divider />
      <Col gap={0} style={{ paddingVertical: 4 }}>
        <Each of={tools()} key={(tool) => tool.id}>
          {(tool, i) => (
            <Reveal delay={staggerDelay(i())}>
            <Row gap={12} style={{ paddingVertical: 9 }}>
              <View style={{ opacity: tool().on ? 1 : 0.5, transitionProperty: "opacity", transitionDuration: ui().motion.fast }}>
                <BrandTile
                  label={tool().label ?? tool().name.slice(0, 1).toUpperCase()}
                  bg={tool().bg ?? ui().c.chip}
                  fg={tool().fg ?? ui().c.fg2}
                />
              </View>
              <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
                <Row gap={6}>
                  <T size={13} weight={500} tone={tool().on ? "fg" : "muted"} numberOfLines={1}>{tool().name}</T>
                  <Dot color={tool().on ? ui().c.okMark : ui().c.faint} size={5} />
                </Row>
                <T size={11.5} tone={tool().on ? "muted" : "faint"} numberOfLines={1}>
                  {tool().on ? tool().detail : "Off · the agent cannot reach it"}
                </T>
              </Col>
              <Switch checked={tool().on} onChange={() => toggle(tool().id)} label={`Use ${tool().name}`} />
            </Row>
            </Reveal>
          )}
        </Each>
      </Col>
      <Row gap={6} style={{ paddingTop: 10, borderTopWidth: 1, borderTopColor: ui().c.line }}>
        <If when={connected() > 0} else={<Dot color={ui().c.faint} size={5} />}>
          <LiveDot color={ui().c.okMark} size={5} />
        </If>
        <Text style={typeStyle(11, 400, ui().c.muted)}>
          {connected() === tools().length ? "Every tool is connected" : `${tools().length - connected()} tool${tools().length - connected() === 1 ? "" : "s"} off`}
        </Text>
        <View style={{ flex: 1 }} />
        <T size={11} tone="faint">Agent access</T>
      </Row>
    </Panel>
  );
}

export function ToolsAndConnectionsDemo() {
  return <ToolsAndConnections />;
}

/* ================================================================ 7. Knowledge sources */

export type SourceKind = "web" | "folder" | "pdf" | "md";
export type SourceState = "ready" | "indexing";

export interface KnowledgeItem {
  id: string;
  name: string;
  kind: SourceKind;
  count: number;
  unit: "pages" | "files";
  done: number;
  state: SourceState;
  synced?: string;
  chunks: number;
}

export interface KnowledgeSourcesProps {
  title?: string;
  sources?: KnowledgeItem[];
  autoIndex?: boolean;
  onChange?: (sources: KnowledgeItem[]) => void;
  onReindex?: (source: KnowledgeItem) => void;
}

const KNOWLEDGE_SOURCES: KnowledgeItem[] = [
  { id: "product", name: "Product docs", kind: "web", count: 142, unit: "pages", done: 142, state: "ready", synced: "2m ago", chunks: 1204 },
  { id: "design", name: "Design system", kind: "folder", count: 86, unit: "files", done: 62, state: "indexing", chunks: 964 },
  { id: "brand", name: "Brand guide.pdf", kind: "pdf", count: 24, unit: "pages", done: 24, state: "ready", synced: "1h ago", chunks: 188 },
  { id: "api", name: "API reference", kind: "web", count: 38, unit: "pages", done: 38, state: "ready", synced: "Yesterday", chunks: 310 },
];

function sourceMeta(kind: SourceKind) {
  const c = ui().c;
  switch (kind) {
    case "folder": return { icon: "folder" as IconName, label: "FOLDER", fg: c.pm, bg: c.pmBg };
    case "pdf": return { icon: "file-text" as IconName, label: "PDF", fg: c.pr, bg: c.prBg };
    case "md": return { icon: "file-text" as IconName, label: "MD", fg: c.pl, bg: c.plBg };
    default: return { icon: "globe" as IconName, label: "WEB", fg: c.pb, bg: c.pbBg };
  }
}

const fmt = (value: number) => value.toLocaleString("en-US");

export function KnowledgeSources(props: KnowledgeSourcesProps) {
  const sources = signal<KnowledgeItem[]>(props.sources ?? KNOWLEDGE_SOURCES);

  const commit = (list: KnowledgeItem[]) => {
    sources.set(list);
    props.onChange?.(list);
  };

  effect(() => {
    if (props.autoIndex === false || !sources().some((source) => source.state === "indexing") || reduceMotion()) return;
    const id = setInterval(() => {
      let changed = false;
      const next = sources().map((source) => {
        if (source.state !== "indexing") return source;
        changed = true;
        const progressed = Math.min(source.count, source.done + Math.max(1, Math.round(source.count / 26)));
        if (progressed >= source.count) return { ...source, done: source.count, state: "ready" as SourceState, synced: "just now" };
        return { ...source, done: progressed };
      });
      if (changed) commit(next);
    }, 420);
    return () => clearInterval(id);
  });

  const reindex = (id: string) => {
    const instant = reduceMotion();
    const current = sources().find((source) => source.id === id);
    commit(sources().map((source) => {
      if (source.id !== id) return source;
      return instant
        ? { ...source, done: source.count, state: "ready" as SourceState, synced: "just now" }
        : { ...source, done: 0, state: "indexing" as SourceState };
    }));
    if (current) props.onReindex?.(current);
  };

  const indexing = () => sources().filter((source) => source.state === "indexing").length;
  const chunks = () => sources().reduce((total, source) => total + source.chunks, 0);

  return (
    <Panel pad={14} elevation="card" style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", alignSelf: "center" }}>
      <Row gap={12} style={{ paddingBottom: 8 }}>
        <HeadMark icon="book" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{props.title ?? "Knowledge sources"}</T>
          <Text style={[typeStyle(12, 400, ui().c.muted), { numberOfLines: 1 }]}>
            {`${sources().length} sources · ${fmt(chunks())} chunks${indexing() ? ` · ${indexing()} indexing` : ""}`}
          </Text>
        </Col>
      </Row>
      <Divider />
      <Col gap={0} style={{ paddingVertical: 3 }}>
        <Each of={sources()} key={(source) => source.id}>
          {(source, i) => {
            const meta = sourceMeta(source().kind);
            const percent = Math.round((source().done / Math.max(1, source().count)) * 100);
            return (
              <Reveal delay={staggerDelay(i())}>
              <Row gap={12} style={{ paddingVertical: 8 }}>
                <View
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: ui().square ? 0 : 8,
                    backgroundColor: meta.bg,
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon name={meta.icon} size={13} color={meta.fg} />
                </View>
                <Col gap={2} style={{ flex: 1, minWidth: 0 }}>
                  <Row gap={7}>
                    <T size={12.5} weight={500} numberOfLines={1} style={{ flexShrink: 1 }}>{source().name}</T>
                    <FileTypeChip label={meta.label} fg={meta.fg} bg={meta.bg} />
                  </Row>
                  <If
                    when={source().state === "indexing"}
                    else={
                      <Reveal>
                        <Row gap={5}>
                          <Icon name="ok" size={10} tone="ok" />
                          <T size={11} tone="muted" numberOfLines={1}>
                            {source().count} {source().unit} · Synced {source().synced ?? "just now"}
                          </T>
                        </Row>
                      </Reveal>
                    }
                  >
                    <Reveal>
                      <Row gap={7}>
                        <MiniProgress value={percent} />
                        <T size={11} tone="muted" style={{ fontVariant: ["tabular-nums"] }} numberOfLines={1}>
                          {fmt(source().done)} of {source().count} {source().unit}
                        </T>
                      </Row>
                    </Reveal>
                  </If>
                </Col>
                <Row gap={2}>
                  <IconButton
                    icon="refresh"
                    size={26}
                    variant={source().state === "indexing" ? "on" : "ghost"}
                    label={`Reindex ${source().name}`}
                    disabled={source().state === "indexing"}
                    onPress={() => reindex(source().id)}
                  />
                  <IconButton
                    icon="trash"
                    size={26}
                    label={`Remove ${source().name}`}
                    onPress={() => commit(sources().filter((entry) => entry.id !== source().id))}
                  />
                </Row>
              </Row>
              </Reveal>
            );
          }}
        </Each>
      </Col>
      <Divider style={{ marginTop: 4 }} />
      <Row gap={6} style={{ paddingTop: 9 }}>
        <Icon name="ok" size={11} tone="ok" />
        <Text style={typeStyle(11, 400, ui().c.muted)}>{`${fmt(chunks())} chunks indexed across ${sources().length} sources`}</Text>
      </Row>
    </Panel>
  );
}

export function KnowledgeSourcesDemo() {
  return <KnowledgeSources />;
}

/* ================================================================ 8. Recurring jobs */

export type JobResult = "passed" | "running" | "never";

export interface RecurringJob {
  id: string;
  name: string;
  schedule: string;
  next: string;
  enabled: boolean;
  result: JobResult;
  ago?: string;
  icon: IconName;
}

export interface RecurringJobsProps {
  title?: string;
  jobs?: RecurringJob[];
  nextRunLabel?: string;
  timezoneLabel?: string;
  onChange?: (jobs: RecurringJob[]) => void;
  onRun?: (job: RecurringJob) => void;
  onToggle?: (job: RecurringJob, enabled: boolean) => void;
}

const RECURRING_JOBS: RecurringJob[] = [
  { id: "qa", name: "Weekly design QA", schedule: "Every Monday · 9:00", next: "Next in 2 days", enabled: true, result: "passed", ago: "5 days ago", icon: "palette" },
  { id: "digest", name: "Competitor digest", schedule: "Every day · 8:00", next: "Next in 17h", enabled: true, result: "passed", ago: "Today 8:00", icon: "chart" },
  { id: "retro", name: "Sprint retro notes", schedule: "Every Friday · 16:00", next: "Paused", enabled: false, result: "passed", ago: "Fri 16:00", icon: "refresh" },
];

export function RecurringJobs(props: RecurringJobsProps) {
  const jobs = signal<RecurringJob[]>(props.jobs ?? RECURRING_JOBS);

  const commit = (list: RecurringJob[]) => {
    jobs.set(list);
    props.onChange?.(list);
  };

  const toggle = (id: string) => {
    const next = jobs().map((job) => (job.id === id ? { ...job, enabled: !job.enabled, next: job.enabled ? "Paused" : "Next run scheduled" } : job));
    commit(next);
    const changed = next.find((job) => job.id === id);
    if (changed) props.onToggle?.(changed, changed.enabled);
  };

  const runNow = (id: string) => {
    const running = jobs().find((job) => job.id === id);
    commit(jobs().map((job) => (job.id === id ? { ...job, result: "running" } : job)));
    if (running) props.onRun?.(running);
    setTimeout(() => {
      commit(jobs().map((job) => (job.id === id && job.result === "running" ? { ...job, result: "passed", ago: "just now" } : job)));
    }, reduceMotion() ? 0 : 1300);
  };

  const active = () => jobs().filter((job) => job.enabled).length;

  return (
    <Panel pad={14} elevation="card" style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", alignSelf: "center" }}>
      <Row gap={12} style={{ paddingBottom: 8 }}>
        <HeadMark icon="clock" />
        <Col gap={0} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{props.title ?? "Recurring jobs"}</T>
          <Text style={[typeStyle(12, 400, ui().c.muted), { numberOfLines: 1 }]}>
            {`${jobs().length} schedules · ${active()} active`}
          </Text>
        </Col>
      </Row>
      <Divider />
      <Col gap={0} style={{ paddingVertical: 2 }}>
        <Each of={jobs()} key={(job) => job.id}>
          {(job, i) => (
            <Reveal delay={staggerDelay(i())}>
            <Row gap={12} style={{ paddingVertical: 9, opacity: job().enabled ? 1 : 0.6, transitionProperty: "opacity", transitionDuration: ui().motion.fast }}>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: ui().square ? 0 : 8,
                  backgroundColor: job().enabled ? ui().c.chip : ui().c.ghost,
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon name={job().icon} size={13} tone={job().enabled ? "fg2" : "muted"} />
              </View>
              <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
                <T size={12.5} weight={500} tone={job().enabled ? "fg" : "muted"} numberOfLines={1}>{job().name}</T>
                <Row gap={5}>
                  <T size={11} tone="muted" numberOfLines={1}>{job().schedule}</T>
                  <Dot color={ui().c.faint} size={3} />
                  <T size={11} tone={job().enabled ? "fg2" : "muted"} numberOfLines={1}>{job().enabled ? job().next : "Paused"}</T>
                </Row>
                <Row gap={5}>
                  <If
                    when={job().result === "running"}
                    else={
                      <Reveal>
                        <Row gap={5}>
                          <Icon name="ok" size={10} tone="ok" />
                          <T size={10.5} tone="muted" numberOfLines={1}>Passed {job().ago ?? "recently"}</T>
                        </Row>
                      </Reveal>
                    }
                  >
                    <Reveal>
                      <Row gap={5}>
                        <Spinner size={9} />
                        <T size={10.5} tone="accentFg">Running now</T>
                      </Row>
                    </Reveal>
                  </If>
                </Row>
              </Col>
              <Row gap={8}>
                <Pill
                  size="sm"
                  variant="ghost"
                  disabled={!job().enabled || job().result === "running"}
                  onPress={() => runNow(job().id)}
                >
                  Run now
                </Pill>
                <Switch checked={job().enabled} onChange={() => toggle(job().id)} label={job().name} />
              </Row>
            </Row>
            </Reveal>
          )}
        </Each>
      </Col>
      <Row gap={6} style={{ paddingTop: 9, borderTopWidth: 1, borderTopColor: ui().c.line }}>
        <LiveDot color={ui().c.okMark} size={5} />
        <T size={11} tone="muted">{props.nextRunLabel ?? "Next run in 17 hours"}</T>
        <View style={{ flex: 1 }} />
        <T size={11} tone="faint">{props.timezoneLabel ?? "All times local"}</T>
      </Row>
    </Panel>
  );
}

export function RecurringJobsDemo() {
  return <RecurringJobs />;
}

/* ================================================================ 9. File explorer */

export type FileStatus = "M" | "A" | "D";

export interface FileNode {
  name: string;
  status?: FileStatus;
  children?: FileNode[];
}

export interface FileExplorerState {
  open: string[];
  selected: string;
  query: string;
  onlyChanged: boolean;
}

export interface FileSelection {
  path: string;
  name: string;
  status?: FileStatus;
}

export interface FileExplorerProps {
  files?: FileNode[];
  defaultOpen?: string[];
  defaultSelected?: string;
  defaultOnlyChanged?: boolean;
  placeholder?: string;
  onChange?: (state: FileExplorerState) => void;
  onSelect?: (file: FileSelection) => void;
  onToggleFolder?: (path: string, open: boolean) => void;
}

const FILE_TREE: FileNode[] = [
  {
    name: "src",
    children: [
      {
        name: "components",
        children: [
          { name: "Button.tsx", status: "M" },
          { name: "CommandPalette.tsx", status: "A" },
          { name: "ToolRail.tsx", status: "M" },
          { name: "FileTree.tsx" },
        ],
      },
      {
        name: "styles",
        children: [
          { name: "tokens.css", status: "M" },
          { name: "globals.css" },
        ],
      },
      { name: "App.tsx", status: "M" },
      { name: "main.tsx" },
    ],
  },
  {
    name: "public",
    children: [
      { name: "logo.svg", status: "A" },
      { name: "og.png" },
    ],
  },
  { name: "package.json", status: "M" },
  { name: "README.md" },
];

interface FlatFile {
  path: string;
  name: string;
  depth: number;
  folder: boolean;
  open: boolean;
  status?: FileStatus;
  changedInside: boolean;
}

const hasMatch = (node: FileNode, query: string): boolean =>
  !query || node.name.toLowerCase().includes(query) || !!node.children?.some((child) => hasMatch(child, query));

const containsChange = (node: FileNode): boolean =>
  !!node.status || !!node.children?.some((child) => containsChange(child));

const countChanges = (nodes: FileNode[]): number =>
  nodes.reduce((total, node) => total + (node.children ? countChanges(node.children) : node.status ? 1 : 0), 0);

function flattenFiles(nodes: FileNode[], open: string[], query: string, onlyChanged: boolean, prefix = "", depth = 0): FlatFile[] {
  const rows: FlatFile[] = [];
  for (const node of nodes) {
    if (!hasMatch(node, query) || (onlyChanged && !containsChange(node))) continue;
    const path = prefix ? `${prefix}/${node.name}` : node.name;
    const folder = !!node.children;
    const isOpen = folder && (!!query || onlyChanged || open.includes(path));
    rows.push({ path, name: node.name, depth, folder, open: isOpen, status: node.status, changedInside: folder && containsChange(node) });
    if (folder && isOpen) {
      const children = node.children!.filter((child) => hasMatch(child, query) && (!onlyChanged || containsChange(child)));
      rows.push(...flattenFiles(children, open, query, onlyChanged, path, depth + 1));
    }
  }
  return rows;
}

function fileIcon(name: string): IconName {
  if (/\.tsx?$/.test(name)) return "code";
  if (/\.css$/.test(name)) return "palette";
  if (/\.svg$|\.png$/.test(name)) return "image";
  return "file-text";
}

const STATUS_COLOR = (status: FileStatus) => (status === "A" ? ui().c.ok : status === "D" ? ui().c.bad : ui().c.warn);

export function FileExplorer(props: FileExplorerProps) {
  const tree = props.files ?? FILE_TREE;
  const open = signal<string[]>(props.defaultOpen ?? (props.files ? [] : ["src", "src/components"]));
  const selected = signal(props.defaultSelected ?? (props.files ? "" : "src/components/CommandPalette.tsx"));
  const query = signal("");
  const onlyChanged = signal(props.defaultOnlyChanged ?? false);
  const resetNonce = signal(0);

  const report = () => props.onChange?.({
    open: open(),
    selected: selected(),
    query: query(),
    onlyChanged: onlyChanged(),
  });

  const toggleFolder = (path: string) => {
    const wasOpen = open().includes(path);
    open.set(wasOpen ? open().filter((item) => item !== path) : [...open(), path]);
    props.onToggleFolder?.(path, !wasOpen);
    report();
  };

  const select = (file: FlatFile) => {
    selected.set(file.path);
    props.onSelect?.({ path: file.path, name: file.name, status: file.status });
    report();
  };

  const clearFilter = () => {
    query.set("");
    resetNonce.update((nonce) => nonce + 1);
    report();
  };

  const rows = () => flattenFiles(tree, open(), query().trim().toLowerCase(), onlyChanged());

  const renderNode = (node: FileNode, path: string, depth: number, index: number): JSX.Element => {
    const folder = !!node.children;
    const changedInside = folder && containsChange(node);
    const expanded = () => folder && (!!query().trim() || onlyChanged() || open().includes(path));
    const children = () => (node.children ?? []).filter((child) => {
      const text = query().trim().toLowerCase();
      return hasMatch(child, text) && (!onlyChanged() || containsChange(child));
    });
    return (
      <Reveal delay={staggerDelay(index)}>
        <Col gap={0}>
          <GlideSurface
            role="treeitem"
            focusable
            accessibilityLabel={folder ? `${node.name} folder` : node.name}
            accessibilityState={{ selected: !folder && selected() === path, expanded: folder ? expanded() : undefined }}
            onPress={() => {
              if (folder) toggleFolder(path);
              else select({ path, name: node.name, depth, folder, open: expanded(), status: node.status, changedInside });
            }}
            glideColor={!folder && selected() === path ? ui().c.accentBg : ui().c.row}
            style={{
              height: 28,
              paddingLeft: 7 + depth * 14,
              paddingRight: 8,
              borderRadius: ui().r.sm,
              cursor: "pointer",
              backgroundColor: !folder && selected() === path ? ui().c.accentBg : "transparent",
              transitionProperty: "background-color",
              transitionDuration: ui().motion.fast,
              transitionTimingFunction: ui().motion.ease,
            }}
            activeStyle={{ opacity: 0.85 }}
          >
            <View style={{ flex: 1, display: "flex", flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={{ width: 13, alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <If when={folder}>
                  <Icon
                    name="chev-r"
                    size={10}
                    tone="muted"
                    style={{
                      transform: [{ rotate: expanded() ? 90 : 0 }],
                      transitionProperty: "transform",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                  />
                </If>
              </View>
              <Icon name={folder ? "folder" : fileIcon(node.name)} size={12} tone={folder ? "fg2" : "muted"} />
              <Text
                style={[
                  typeStyle(12.5, 400, node.status === "D" ? ui().c.muted : selected() === path ? ui().c.fg : ui().c.fg2),
                  { flex: 1, numberOfLines: 1, textDecorationLine: node.status === "D" ? "line-through" : undefined },
                ]}
              >
                {node.name}
              </Text>
              <If
                when={!!node.status}
                else={
                  <If when={folder && changedInside}>
                    <View style={{ width: 14, alignItems: "flex-end", justifyContent: "center" }}>
                      <Dot color={ui().c.accentMark} size={5} />
                    </View>
                  </If>
                }
              >
                <T size={10.5} weight={600} color={STATUS_COLOR(node.status ?? "M")} style={{ width: 14, textAlign: "right" }}>
                  {node.status ?? ""}
                </T>
              </If>
            </View>
          </GlideSurface>
          <If when={folder}>
            <Fold open={expanded()}>
              <Col gap={0}>
                <Each of={children()} key={(child) => child.name}>
                  {(child, i) => renderNode(child(), `${path}/${child().name}`, depth + 1, i())}
                </Each>
              </Col>
            </Fold>
          </If>
        </Col>
      </Reveal>
    );
  };

  return (
    <Panel pad={14} elevation="card" style={{ width: "100%", maxWidth: 440, display: "flex", flexDirection: "column", alignSelf: "center" }}>
      <Row gap={8} style={{ paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: ui().c.line }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Each of={[resetNonce()]} key={(nonce) => nonce}>
            {() => (
              <Field
                value={query()}
                onChange={(value) => {
                  query.set(value);
                  report();
                }}
                placeholder={props.placeholder ?? "Filter files"}
                icon="search"
                accessibilityLabel="Filter files"
                style={{ minHeight: 34 }}
              />
            )}
          </Each>
        </View>
        <View
          style={{
            height: 28,
            paddingHorizontal: 8,
            borderRadius: ui().r.pill,
            backgroundColor: ui().c.chip,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <T size={10.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>{countChanges(tree)} changed</T>
        </View>
        <Each of={[onlyChanged() ? "on" : "off"]} key={(state) => state}>
          {(state) => (
            <IconButton
              icon="filter"
              size={28}
              variant={state() === "on" ? "on" : "ghost"}
              label="Only changed files"
              onPress={() => {
                onlyChanged.set(state() !== "on");
                report();
              }}
            />
          )}
        </Each>
      </Row>

      <Scroll style={{ maxHeight: 246, paddingVertical: 4 }}>
        <If
          when={rows().length > 0}
          else={
            <Col align="center" gap={4} style={{ paddingVertical: 22 }}>
              <If
                when={onlyChanged()}
                else={
                  <Col align="center" gap={4}>
                    <T size={13} weight={500}>No matching files</T>
                    <Text style={typeStyle(12, 400, ui().c.muted)}>{`Nothing in the project is called “${query().trim()}”.`}</Text>
                    <Pill size="sm" variant="line" onPress={clearFilter}>Clear filter</Pill>
                  </Col>
                }
              >
                <T size={13} weight={500}>No changed files</T>
                <T size={12} tone="muted">The agent has not touched anything in this view.</T>
                <Pill size="sm" variant="line" onPress={() => { onlyChanged.set(false); clearFilter(); }}>Show all files</Pill>
              </If>
            </Col>
          }
        >
          <Col gap={0}>
            <Each
              of={tree.filter((node) => hasMatch(node, query().trim().toLowerCase()) && (!onlyChanged() || containsChange(node)))}
              key={(node) => node.name}
            >
              {(node, i) => renderNode(node(), node().name, 0, i())}
            </Each>
          </Col>
        </If>
      </Scroll>

      <Row gap={6} style={{ paddingTop: 9, marginTop: 2, borderTopWidth: 1, borderTopColor: ui().c.line }}>
        <Text
          style={[typeStyle(10.5, 400, ui().c.muted, true), { flex: 1, numberOfLines: 1 }]}
        >
          {onlyChanged() ? `${countChanges(tree)} files changed by the agent` : selected() || `${countChanges(tree)} files changed by the agent`}
        </Text>
        <Text style={typeStyle(10, 400, ui().c.faint)}>{`${rows().length} rows`}</Text>
      </Row>
    </Panel>
  );
}

export function FileExplorerDemo() {
  return <FileExplorer />;
}
