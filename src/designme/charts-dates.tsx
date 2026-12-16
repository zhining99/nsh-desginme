import {
  Canvas,
  Clipboard,
  type TextStyle,
  Easing,
  computed,
  Text,
  View,
  createAnimatedValue,
  createMotion,
  effect,
  reduceMotion,
  signal,
  untracked,
} from "nsh";
import {
  AvatarStack,
  Chip,
  Col,
  Field,
  Fold,
  Icon,
  IconButton,
  MenuRow,
  Panel,
  Pill,
  Popover,
  Reveal,
  Row,
  SectionLabel,
  staggerDelay,
  T,
  Tag,
  toneColor,
  type IconName,
  type Tone,
} from "../primitives";
import { ui } from "../theme";

/* ------------------------------------------------------------------ helpers */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function textStyle(size: number, weight: TextStyle["fontWeight"] = 400, tone: Tone = "fg", extra?: TextStyle): TextStyle {
  return {
    fontFamily: ui().sans,
    fontSize: size,
    fontWeight: weight,
    lineHeight: Math.round(size * 1.45),
    color: toneColor(tone),
    ...extra,
  };
}

function withAlpha(color: string, alpha: number): string {
  const hex = color.trim();
  if (!hex.startsWith("#")) return color;
  let body = hex.slice(1);
  if (body.length === 3) body = body.split("").map((c) => c + c).join("");
  if (body.length === 8) body = body.slice(0, 6);
  if (body.length !== 6) return color;
  const r = parseInt(body.slice(0, 2), 16);
  const g = parseInt(body.slice(2, 4), 16);
  const b = parseInt(body.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return color;
  return `rgba(${r},${g},${b},${alpha})`;
}

function shortNumber(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

/** A number that eases to its new value whenever `target` changes. */
function useTween(target: () => number, duration = 700) {
  const value = signal(0);
  effect(() => {
    const to = target();
    if (reduceMotion()) {
      value.set(to);
      return;
    }
    const from = untracked(() => value());
    if (Math.abs(to - from) < 0.01) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      value.set(from + (to - from) * eased);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
  return value;
}

/** A 0 to 1 draw-in progress for a canvas or a bar. */
function useReveal(duration = 650, delay = 0, trigger?: () => unknown) {
  const progress = signal(0);
  effect(() => {
    trigger?.();
    if (reduceMotion()) {
      progress.set(1);
      return;
    }
    const start = performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      progress.set(p);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
  return progress;
}

/* ================================================================ Line chart */

type DefaultRangeKey = "7d" | "30d" | "90d";

interface ChartSeriesDef {
  key: "current" | "previous";
  label: string;
  color: () => string;
}

interface ChartData {
  labels: string[];
  current: number[];
  previous: number[];
}

/** One selectable period of the chart: its switch label, axis labels and both series. */
export interface LineChartRange {
  key: string;
  label: string;
  labels: string[];
  current: number[];
  previous: number[];
}

const RANGE_DEFS: { key: DefaultRangeKey; label: string }[] = [
  { key: "7d", label: "7d" },
  { key: "30d", label: "30d" },
  { key: "90d", label: "90d" },
];

function wave(count: number, base: number, amplitude: number, phase: number): number[] {
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0 : i / (count - 1);
    const v = base
      + Math.sin(i * 0.62 + phase) * amplitude
      + Math.sin(i * 0.23 + phase * 1.7) * amplitude * 0.55
      + t * base * 0.16;
    out.push(Math.max(120, Math.round(v / 10) * 10));
  }
  return out;
}

function buildChartData(key: DefaultRangeKey): ChartData {
  const count = key === "7d" ? 7 : 30;
  const step = key === "90d" ? 3 : 1;
  const labels: string[] = [];
  const end = new Date(2026, 11, 14);
  for (let i = 0; i < count; i++) {
    const d = new Date(end.getFullYear(), end.getMonth(), end.getDate() - (count - 1 - i) * step);
    labels.push(key === "7d" ? WEEKDAYS[d.getDay()] : `${MONTHS[d.getMonth()]} ${d.getDate()}`);
  }
  const scale = key === "7d" ? 0.94 : key === "30d" ? 1 : 1.08;
  return {
    labels,
    current: wave(count, 1380 * scale, 240 * scale, 0.4),
    previous: wave(count, 1180 * scale, 190 * scale, 1.9),
  };
}

const CHART_DATA: Record<DefaultRangeKey, ChartData> = {
  "7d": buildChartData("7d"),
  "30d": buildChartData("30d"),
  "90d": buildChartData("90d"),
};

const DEFAULT_RANGES: LineChartRange[] = RANGE_DEFS.map((r) => ({ ...r, ...CHART_DATA[r.key] }));

interface ChartProject {
  name: string;
  mark: string;
  color: () => string;
  ink: string;
  scale: number;
}

const CHART_PROJECTS: ChartProject[] = [
  { name: "Website", mark: "W", color: () => ui().c.pb, ink: "#ffffff", scale: 1 },
  { name: "Mobile app", mark: "M", color: () => ui().c.pl, ink: "#ffffff", scale: 0.58 },
  { name: "Docs", mark: "D", color: () => ui().c.pm, ink: "#ffffff", scale: 0.27 },
];

function niceTop(max: number): number {
  const rough = Math.max(10, max * 1.08);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
  const normalized = rough / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

function chartSeries(labels: { current: string; previous: string }): ChartSeriesDef[] {
  return [
    { key: "current", label: labels.current, color: () => ui().c.c1 },
    { key: "previous", label: labels.previous, color: () => ui().c.c2 },
  ];
}

export interface LineChartProps {
  title?: string;
  subtitle?: string;
  height?: number;
  ranges?: LineChartRange[];
  initialRange?: string;
  currentLabel?: string;
  previousLabel?: string;
  onRangeChange?: (range: LineChartRange) => void;
}

/** One metric over a period against the one before: a filled line, a dotted comparison, a range
    switch, a legend that turns each line on and off, and a readout that follows the pointer. */
export function LineChart(props: LineChartProps) {
  const title = props.title ?? "Active editors";
  const chartHeight = props.height ?? 170;
  const ranges = props.ranges ?? DEFAULT_RANGES;
  const range = signal(props.initialRange ?? "30d");
  const project = signal(0);
  const projectMenu = signal(false);
  const visible = signal<("current" | "previous")[]>(["current", "previous"]);
  const hover = signal<number | null>(null);
  const pinned = signal(false);
  const boxWidth = signal(0);
  const activeProject = () => CHART_PROJECTS[project()] ?? CHART_PROJECTS[0];

  const reveal = signal(0);
  effect(() => {
    range();
    project();
    if (reduceMotion()) {
      reveal.set(1);
      return;
    }
    reveal.set(0);
    const start = performance.now() + 40;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / 620));
      reveal.set(p);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });

  const activeRange = () => ranges.find((r) => r.key === range()) ?? ranges[0] ?? DEFAULT_RANGES[1];
  const data = () => {
    const chart = activeRange();
    const scale = props.ranges == null ? activeProject().scale : 1;
    if (scale === 1) return chart;
    return {
      ...chart,
      current: chart.current.map((value) => Math.round(value * scale)),
      previous: chart.previous.map((value) => Math.round(value * scale)),
    };
  };
  const series = () => chartSeries({ current: props.currentLabel ?? "This period", previous: props.previousLabel ?? "Previous" });
  const subtitle = computed(() => {
    if (props.subtitle != null) return props.subtitle;
    const chart = data();
    const last = chart.current[chart.current.length - 1] ?? 0;
    const span = chart.key === "7d" ? "Last 7 days" : chart.key === "30d" ? "Last 30 days" : chart.key === "90d" ? "Last 90 days" : `Last ${chart.label}`;
    return `${span} · ${last.toLocaleString("en-US")} today`;
  });
  const on = (key: "current" | "previous") => () => visible().includes(key);
  const toggle = (key: "current" | "previous") => {
    if (visible().includes(key) && visible().length === 1) return;
    visible.update((list) => (list.includes(key) ? list.filter((x) => x !== key) : [...list, key]));
  };

  const padL = 32;
  const padR = 8;
  const padT = 10;
  const padB = 22;

  const valuesFor = (series: ChartSeriesDef, d = data()) => (series.key === "current" ? d.current : d.previous);
  const topScale = () => {
    const d = data();
    const shown = series().filter((s) => visible().includes(s.key));
    const values = shown.flatMap((s) => valuesFor(s, d));
    const max = values.length ? Math.max(...values) : 0;
    return niceTop(max);
  };

  const indexAt = (x: number) => {
    const d = data();
    const n = d.labels.length;
    const width = boxWidth();
    const plotW = Math.max(1, width - padL - padR);
    const t = (x - padL) / plotW;
    return Math.max(0, Math.min(n - 1, Math.round(t * (n - 1))));
  };

  const tooltip = () => {
    const at = hover();
    const width = boxWidth();
    if (at == null || width <= 0) return { left: 0, top: 0 };
    const d = data();
    const n = d.labels.length;
    const plotW = width - padL - padR;
    const plotH = chartHeight - padT - padB;
    const top = topScale();
    const x = padL + (at / (n - 1)) * plotW;
    const shown = series().filter((s) => visible().includes(s.key));
    const tallest = shown.reduce((m, s) => Math.max(m, valuesFor(s, d)[at] ?? 0), 0);
    const y = padT + plotH * (1 - tallest / top);
    const tipW = 148;
    const tipH = 78;
    const gap = 12;
    const side = x + gap + tipW <= width ? x + gap : x - gap - tipW >= 0 ? x - gap - tipW : null;
    return {
      left: side ?? Math.max(4, Math.min(width - tipW - 4, x - tipW / 2)),
      top: side != null
        ? Math.max(2, Math.min(chartHeight - tipH - 2, y - tipH / 2))
        : y - gap - tipH >= 2 ? y - gap - tipH : Math.min(chartHeight - tipH - 2, y + gap),
    };
  };

  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 400 }}>
      <Row justify="space-between" align="flex-start" gap={8}>
        <Col gap={2} style={{ flex: 1, minWidth: 0 }}>
          <Row gap={6} align="center" style={{ minWidth: 0 }}>
            <T size={14} weight={500} numberOfLines={1}>{title}</T>
            {props.ranges == null ? (
              <View style={{ position: "relative" }}>
                <Row
                  role="button"
                  focusable
                  accessibilityLabel={`Project: ${activeProject().name}`}
                  onPress={() => projectMenu.update((open) => !open)}
                  gap={5}
                  style={{
                    height: 26,
                    paddingLeft: 4,
                    paddingRight: 5,
                    borderRadius: ui().r.sm,
                    alignItems: "center",
                    cursor: "pointer",
                    backgroundColor: projectMenu() ? ui().c.row : "transparent",
                    transitionProperty: "background-color",
                    transitionDuration: ui().motion.fast,
                    transitionTimingFunction: ui().motion.ease,
                  }}
                  hoverStyle={{ backgroundColor: ui().c.row }}
                >
                  <View
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: ui().r.xs,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: activeProject().color(),
                    }}
                  >
                    <T size={10.5} weight={500} color={activeProject().ink} style={{ lineHeight: 18 }}>{activeProject().mark}</T>
                  </View>
                  <T size={13} weight={500} numberOfLines={1}>{activeProject().name}</T>
                  <Icon name="chev-d" size={12} tone="muted" />
                </Row>
                <If when={projectMenu()}>
                  <Popover top={30} left={0} width={188} style={{ padding: 4 }}>
                    <Col gap={0}>
                      {CHART_PROJECTS.map((item, index) => (
                        <Row
                          role="menuitemradio"
                          focusable
                          accessibilityLabel={item.name}
                          accessibilityState={{ checked: project() === index }}
                          onPress={() => {
                            project.set(index);
                            projectMenu.set(false);
                          }}
                          gap={8}
                          style={{
                            height: 30,
                            paddingHorizontal: 8,
                            borderRadius: ui().r.sm,
                            alignItems: "center",
                            cursor: "pointer",
                          }}
                          hoverStyle={{ backgroundColor: ui().c.row }}
                        >
                          <View
                            style={{
                              width: 18,
                              height: 18,
                              borderRadius: ui().r.xs,
                              alignItems: "center",
                              justifyContent: "center",
                              backgroundColor: item.color(),
                            }}
                          >
                            <T size={10.5} weight={500} color={item.ink} style={{ lineHeight: 18 }}>{item.mark}</T>
                          </View>
                          <T size={12.5} style={{ flex: 1 }}>{item.name}</T>
                          {project() === index ? <Icon name="check" size={12} tone="accentFg" /> : null}
                        </Row>
                      ))}
                    </Col>
                  </Popover>
                </If>
              </View>
            ) : null}
          </Row>
          <Text style={textStyle(11.5, 400, "muted")}>{subtitle()}</Text>
        </Col>
        <Row gap={2}>
          {ranges.map((r) => (
            <Chip size="sm" active={range() === r.key} onPress={() => { range.set(r.key); props.onRangeChange?.(r); }}>{r.label}</Chip>
          ))}
        </Row>
      </Row>

      <View
        style={{ position: "relative", marginTop: 10 }}
        onLayout={(e) => boxWidth.set(e.bounds.size.width)}
        onMouseMove={(e) => hover.set(indexAt(e.position.x))}
        onMouseLeave={() => {
          if (!pinned()) hover.set(null);
        }}
        onPress={(e) => {
          const at = indexAt(e.position.x);
          if (pinned() && hover() === at) {
            pinned.set(false);
            hover.set(null);
          } else {
            pinned.set(true);
            hover.set(at);
          }
        }}
      >
        <Canvas
          style={{ width: "100%", height: chartHeight }}
          draw={(cx, size) => {
            const c = ui().c;
            const d = data();
            const n = d.labels.length;
            const W = size.width;
            const H = size.height;
            if (W <= 0 || H <= 0) return;
            const plotW = Math.max(1, W - padL - padR);
            const plotH = Math.max(1, H - padT - padB);
            const shown = series().filter((s) => visible().includes(s.key));
            const top = topScale();
            const xAt = (index: number) => padL + (index / Math.max(1, n - 1)) * plotW;
            const yAt = (value: number) => padT + plotH * (1 - value / top);
            const progress = reveal();

            cx.clearRect(0, 0, W, H);

            cx.strokeStyle = c.line;
            cx.lineWidth = 1;
            cx.setLineDash([3, 4]);
            for (let g = 0; g <= 3; g++) {
              const x = Math.round(padL + (plotW * g) / 3) + 0.5;
              cx.beginPath();
              cx.moveTo(x, padT);
              cx.lineTo(x, padT + plotH);
              cx.stroke();
            }
            cx.setLineDash([]);

            cx.fillStyle = c.muted;
            cx.font = `10px ${ui().sans}`;
            cx.textAlign = "right";
            cx.textBaseline = "middle";
            for (let g = 0; g <= 2; g++) {
              const value = (top * (2 - g)) / 2;
              const y = padT + (plotH * g) / 2;
              cx.fillText(shortNumber(value), padL - 8, y);
            }

            const upto = progress * (n - 1);
            const last = Math.floor(upto);
            const pointsFor = (values: number[]) => {
              const out: { x: number; y: number }[] = [];
              for (let i = 0; i <= Math.min(last, n - 1); i++) out.push({ x: xAt(i), y: yAt(values[i]) });
              if (last < n - 1) {
                const f = upto - last;
                out.push({
                  x: padL + (upto / Math.max(1, n - 1)) * plotW,
                  y: yAt(values[last] + (values[last + 1] - values[last]) * f),
                });
              }
              return out;
            };
            const trace = (points: { x: number; y: number }[]) => {
              cx.beginPath();
              cx.moveTo(points[0].x, points[0].y);
              for (let i = 1; i < points.length; i++) cx.lineTo(points[i].x, points[i].y);
            };

            const current = shown.find((s) => s.key === "current");
            if (current) {
              const pts = pointsFor(d.current);
              if (pts.length > 1) {
                const gradient = cx.createLinearGradient(0, padT, 0, padT + plotH);
                gradient.addColorStop(0, withAlpha(current.color(), 0.22));
                gradient.addColorStop(1, withAlpha(current.color(), 0));
                cx.beginPath();
                cx.moveTo(pts[0].x, padT + plotH);
                pts.forEach((p) => cx.lineTo(p.x, p.y));
                cx.lineTo(pts[pts.length - 1].x, padT + plotH);
                cx.closePath();
                cx.fillStyle = gradient;
                cx.fill();
              }
            }

            const previous = shown.find((s) => s.key === "previous");
            if (previous) {
              const pts = pointsFor(d.previous);
              if (pts.length > 1) {
                trace(pts);
                cx.strokeStyle = previous.color();
                cx.lineWidth = 1.5;
                cx.lineJoin = "round";
                cx.lineCap = "round";
                cx.setLineDash([4, 4]);
                cx.stroke();
                cx.setLineDash([]);
              }
            }

            if (current) {
              const pts = pointsFor(d.current);
              if (pts.length > 1) {
                trace(pts);
                cx.strokeStyle = current.color();
                cx.lineWidth = 2;
                cx.lineJoin = "round";
                cx.lineCap = "round";
                cx.stroke();
              }
            }

            const at = hover();
            if (at != null && at < n) {
              const x = xAt(at);
              cx.beginPath();
              cx.strokeStyle = c.faint;
              cx.lineWidth = 1;
              cx.setLineDash([2, 3]);
              cx.moveTo(x, padT);
              cx.lineTo(x, padT + plotH);
              cx.stroke();
              cx.setLineDash([]);
              for (const s of shown) {
                const value = valuesFor(s, d)[at];
                const y = yAt(value);
                cx.beginPath();
                cx.arc(x, y, 3.5, 0, Math.PI * 2);
                cx.fillStyle = c.surface;
                cx.fill();
                cx.strokeStyle = s.color();
                cx.lineWidth = 2;
                cx.stroke();
              }
            }

            cx.fillStyle = c.muted;
            cx.font = `10px ${ui().sans}`;
            cx.textBaseline = "top";
            const ticks = [0, Math.floor((n - 1) / 2), n - 1];
            const activeX = at != null ? xAt(at) : null;
            ticks.forEach((index, i) => {
              cx.textAlign = i === 0 ? "left" : i === ticks.length - 1 ? "right" : "center";
              const x = i === 0 ? padL : i === ticks.length - 1 ? padL + plotW : padL + plotW / 2;
              if (activeX != null && i !== ticks.length - 1 && Math.abs(x - activeX) < 42) return;
              cx.fillText(d.labels[index], x, padT + plotH + 7);
            });
            if (at != null) {
              const label = d.labels[at];
              cx.textAlign = "center";
              const labelW = Math.min(plotW, cx.measureText(label).width + 12);
              const labelX = Math.max(padL + labelW / 2, Math.min(padL + plotW - labelW / 2, activeX ?? padL));
              cx.fillStyle = c.chip;
              cx.beginPath();
              cx.roundRect(labelX - labelW / 2, padT + plotH + 2, labelW, 15, 3);
              cx.fill();
              cx.fillStyle = c.fg2;
              cx.fillText(label, labelX, padT + plotH + 5);
            }
          }}
        />

        <If when={hover() !== null}>
          {() => {
            const at = Math.min(hover() ?? 0, data().labels.length - 1);
            const d = data();
            const cfg = tooltip();
            const shown = series().filter((s) => visible().includes(s.key));
            return (
              <View
                style={{
                  position: "absolute",
                  left: cfg.left,
                  top: cfg.top,
                  width: 148,
                  padding: 8,
                  borderRadius: ui().r.sm,
                  backgroundColor: ui().c.raised,
                  boxShadow: ui().shadow.pop,
                  pointerEvents: "none",
                }}
              >
                <Text style={textStyle(10.5, 400, "muted")}>{d.labels[Math.min(hover() ?? 0, d.labels.length - 1)]}</Text>
                {shown.map((s) => (
                  <Row gap={6} style={{ marginTop: 4 }}>
                    <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: s.color() }} />
                    <View style={{ flex: 1 }}>
                      <Text style={textStyle(11, 400, "fg2")}>{s.label}</Text>
                    </View>
                    <Text style={textStyle(11.5, 500, "fg", { fontVariant: ["tabular-nums"] })}>
                      {valuesFor(s, d)[Math.min(hover() ?? 0, d.labels.length - 1)].toLocaleString("en-US")}
                    </Text>
                  </Row>
                ))}
              </View>
            );
          }}
        </If>
      </View>

      <Row gap={14} style={{ marginTop: 8 }} wrap>
        {series().map((s) => (
          <Row
            gap={5}
            role="button"
            focusable
            onPress={() => toggle(s.key)}
            style={{
              opacity: on(s.key)() ? 1 : 0.42,
              cursor: "pointer",
              transitionProperty: "opacity",
              transitionDuration: ui().motion.fast,
              transitionTimingFunction: ui().motion.ease,
            }}
          >
            <View
              style={{
                width: 14,
                height: 2,
                borderRadius: 1,
                backgroundColor: on(s.key)() ? s.color() : ui().c.faint,
                transitionProperty: "background-color",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
            />
            <T size={11.5} tone="fg2">{s.label}</T>
          </Row>
        ))}
        <View style={{ flex: 1 }} />
        <T size={10.5} tone="faint">{hover() !== null ? "Point readout" : "Hover or tap a point"}</T>
      </Row>
    </Panel>
  );
}

/* ================================================================ Health score */

export type HealthStatus = "ok" | "warn" | "bad";

export interface HealthFactor {
  key: string;
  label: string;
  status: HealthStatus;
  value: string;
  unit?: string;
  summary: string;
  points: number;
  max: number;
  detail: string[];
}

export interface HealthScoreProps {
  name?: string;
  segment?: string;
  period?: string;
  score?: number;
  previousScore?: number;
  factors?: HealthFactor[];
  initialOpen?: string | null;
  updatedLabel?: string;
  nudgeLabel?: string;
  nudgeScore?: number;
  onNudge?: () => void;
  onOpenChange?: (key: string | null) => void;
}

const HEALTH_FACTORS: HealthFactor[] = [
  {
    key: "contact",
    label: "Contact",
    status: "ok",
    value: "11d",
    unit: "ago",
    summary: "quiet for 11 days",
    points: 30,
    max: 30,
    detail: ["Sam replied to the last thread on Dec 3.", "The next check-in is not booked yet."],
  },
  {
    key: "usage",
    label: "Usage",
    status: "ok",
    value: "61%",
    summary: "61 percent of seats active",
    points: 26,
    max: 30,
    detail: ["Daily active seats held at 61%.", "Up 2 points since last month."],
  },
  {
    key: "billing",
    label: "Billing",
    status: "warn",
    value: "1",
    unit: "late",
    summary: "one invoice late",
    points: 18,
    max: 30,
    detail: ["Invoice #2041 is 14 days late.", "The card on file expires in March."],
  },
];

function statusColor(status: HealthStatus): string {
  const c = ui().c;
  if (status === "bad") return c.badMark;
  if (status === "warn") return c.warnMark;
  return c.okMark;
}

function HealthRing(props: { value: () => number; color: () => string; size?: number }) {
  const size = props.size ?? 78;
  return (
    <Canvas
      style={{ width: size, height: size }}
      draw={(cx) => {
        const c = ui().c;
        const stroke = 7;
        const radius = (size - stroke) / 2;
        const center = size / 2;
        const p = Math.max(0, Math.min(1, props.value() / 100));
        cx.clearRect(0, 0, size, size);
        cx.lineWidth = stroke;
        cx.lineCap = "round";
        cx.strokeStyle = c.line;
        cx.beginPath();
        cx.arc(center, center, radius, 0, Math.PI * 2);
        cx.stroke();
        if (p > 0.001) {
          cx.strokeStyle = props.color();
          cx.beginPath();
          cx.arc(center, center, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
          cx.stroke();
        }
      }}
    />
  );
}

/** An account's health: the score in a ring, the factors behind it that open, and the agent's next move. */
export function HealthScore(props: HealthScoreProps) {
  const name = props.name ?? "Northwind";
  const segment = props.segment ?? "Mid-market, Asia Pacific";
  const period = props.period ?? "30 days";
  const baseScore = props.score ?? 74;
  const score = signal(baseScore);
  const previous = signal(props.previousScore ?? 79);
  const factors = signal<HealthFactor[]>((props.factors ?? HEALTH_FACTORS).map((f) => ({ ...f, detail: [...f.detail] })));
  const opened = signal<string | null>(props.initialOpen === undefined ? "billing" : props.initialOpen);
  const busy = signal(false);
  const done = signal(false);
  const gauge = useTween(() => score(), 900);
  const shownScore = () => (reduceMotion() ? score() : Math.round(gauge()));
  const nudgeScore = props.nudgeScore ?? Math.min(100, baseScore + 8);
  const band = () => (score() >= 70 ? "Healthy" : score() >= 50 ? "Watch" : "At risk");
  const bandStatus = (): HealthStatus => (score() >= 70 ? "ok" : score() >= 50 ? "warn" : "bad");
  const onTrack = () => factors().filter((f) => f.status === "ok").length;
  const delta = () => score() - previous();
  const verdictText = computed(() => band());
  const deltaText = computed(() => `${delta() >= 0 ? "+" : "−"}${Math.abs(delta())} in ${period}`);
  const trackText = computed(() => `Account health, ${onTrack()} of ${factors().length} on track`);
  const weakest = () => factors().filter((f) => f.status !== "ok").reduce<HealthFactor | null>((w, f) => (!w || f.points / f.max < w.points / w.max ? f : w), null);

  effect(() => {
    if (!busy()) return;
    const id = setTimeout(() => {
      busy.set(false);
      done.set(true);
      score.set(nudgeScore);
      previous.set(props.previousScore ?? 79);
      if (props.factors == null) {
        factors.update((list) => list.map((f) => (f.key === "billing" ? { ...f, status: "ok", value: "0", unit: "late", summary: "no invoices late", points: 26, detail: ["Invoice #2041 was nudged and paid.", "Nothing else is outstanding."] } : f)));
      }
    }, 900);
    return () => clearTimeout(id);
  });

  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 400 }}>
      <Col gap={10}>
        <Col gap={1} style={{ paddingBottom: 10, borderBottomWidth: 1, borderColor: ui().c.line }}>
          <T size={14} weight={500}>{name}</T>
          <T size={11.5} tone="muted">{segment}</T>
        </Col>

        <Row gap={14} align="center">
          <View style={{ position: "relative", width: 78, height: 78, alignItems: "center", justifyContent: "center" }}>
            <View style={{ position: "absolute", left: 0, top: 0 }}>
              <HealthRing value={() => gauge()} color={() => statusColor(bandStatus())} size={78} />
            </View>
            <Col gap={0} align="center">
              <Text style={{ fontFamily: ui().sans, fontSize: 20, fontWeight: 600, lineHeight: 22, letterSpacing: -0.5, color: ui().c.fg }}>{String(shownScore())}</Text>
              <T size={8.5} tone="muted">of 100</T>
            </Col>
          </View>
          <Col gap={3} style={{ flex: 1 }}>
            <Row justify="space-between" align="center">
              <Text style={textStyle(15, 500, "fg", { color: statusColor(bandStatus()) })}>{verdictText()}</Text>
              <Row gap={3}>
                <Icon name={delta() >= 0 ? "up" : "down"} size={11} tone={delta() >= 0 ? "ok" : "bad"} />
                <Text style={textStyle(11.5, 400, "fg", { color: delta() >= 0 ? ui().c.ok : ui().c.muted, fontVariant: ["tabular-nums"] })}>
                  {deltaText()}
                </Text>
              </Row>
            </Row>
            <Text style={textStyle(11.5, 400, "muted")}>{trackText()}</Text>
            <T size={11} tone="faint">{props.updatedLabel ?? "Updated this morning"}</T>
          </Col>
        </Row>

        <Col gap={0}>
          <Each of={factors()} key={(f) => f.key}>
            {(f, index) => {
              return (
                <Col gap={0}>
                  <Row
                    role="button"
                    focusable
                    onPress={() => {
                      const next = opened() === f().key ? null : f().key;
                      opened.set(next);
                      props.onOpenChange?.(next);
                    }}
                    gap={8}
                    style={{
                      minHeight: 44,
                      paddingVertical: 9,
                      paddingHorizontal: 4,
                      marginHorizontal: -4,
                      borderRadius: ui().r.sm,
                      borderTopWidth: index() === 0 ? 0 : 1,
                      borderColor: ui().c.line,
                      alignItems: "center",
                      cursor: "pointer",
                    }}
                    hoverStyle={{ backgroundColor: ui().c.wash }}
                  >
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 999,
                        backgroundColor: statusColor(f().status),
                        transitionProperty: "background-color",
                        transitionDuration: ui().motion.fast,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                    />
                    <T size={12.5} tone={opened() === f().key ? "fg" : "fg2"} style={{ flex: 1 }}>{f().label}</T>
                    {weakest()?.key === f().key ? <Tag>Weakest</Tag> : null}
                    <Row gap={4} align="baseline">
                      <Text style={textStyle(13.5, 500, "fg", { fontVariant: ["tabular-nums"] })}>{f().value}</Text>
                      {f().unit ? <Text style={textStyle(11, 400, "muted")}>{f().unit}</Text> : null}
                    </Row>
                    <View
                      style={{
                        transform: [{ rotate: opened() === f().key ? "180deg" : "0deg" }],
                        transitionProperty: "transform",
                        transitionDuration: ui().motion.fast,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                    >
                      <Icon name="chev-d" size={12} tone="muted" />
                    </View>
                  </Row>
                  <Fold open={opened() === f().key}>
                    <Col gap={4} style={{ paddingLeft: 16, paddingBottom: 10, paddingRight: 4 }}>
                      <Each of={f().detail}>
                        {(line) => <Text style={textStyle(11.5, 400, "fg2", { lineHeight: 17 })}>{line()}</Text>}
                      </Each>
                      <Row gap={6} style={{ marginTop: 2 }}>
                        <Text style={textStyle(10.5, 400, "muted", { fontVariant: ["tabular-nums"] })}>{`${f().points} of ${f().max} points`}</Text>
                        <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: ui().c.faint }} />
                        <Text style={textStyle(10.5, 400, "muted")}>{f().status === "ok" ? "On track" : f().status === "warn" ? "Watch" : "At risk"}</Text>
                      </Row>
                    </Col>
                  </Fold>
                </Col>
              );
            }}
          </Each>
        </Col>

        <Row gap={10} style={{ paddingTop: 10, borderTopWidth: 1, borderColor: ui().c.line, alignItems: "center" }}>
          <Icon name="spark" size={14} tone="accentFg" style={{ marginTop: 2 }} />
          <View style={{ flex: 1 }}>
            <Text style={textStyle(11.5, 400, "fg2", { lineHeight: 17 })}>
              {done()
                ? "Nudge sent. Billing is back on track and the account is healthy."
                : "Billing is the one soft spot: a nudge on invoice #2041 should clear it this week."}
            </Text>
          </View>
          <If when={done()} else={
            <Pill size="sm" variant="primary" disabled={busy()} onPress={() => { busy.set(true); props.onNudge?.(); }} icon="mail">
              {busy() ? "Sending…" : props.nudgeLabel ?? "Send nudge"}
            </Pill>
          }>
            <Row gap={4} style={{ height: 24, paddingHorizontal: 8, borderRadius: ui().r.tag, backgroundColor: ui().c.okBg, alignItems: "center" }}>
              <Icon name="check" size={12} tone="ok" />
              <T size={10.5} weight={500} tone="ok">Nudged</T>
            </Row>
          </If>
        </Row>
      </Col>
    </Panel>
  );
}

/* ================================================================ Stat cards */

export interface StatMetric {
  label: string;
  value: number;
  delta: number;
  points: number[];
  suffix?: string;
  color?: () => string;
  icon?: IconName;
}

export interface StatCardsProps {
  title?: string;
  period?: string;
  stats?: StatMetric[];
  initialSelected?: number;
  onSelect?: (index: number, stat: StatMetric) => void;
}

const STAT_ICONS: IconName[] = ["spark", "clock", "ok"];

function statColor(stat: StatMetric, index: number): string {
  return stat.color ? stat.color() : [ui().c.c1, ui().c.c2, ui().c.c3][index % 3];
}

function statDefs(): StatMetric[] {
  return [
    { label: "Agent runs", value: 1284, delta: 12.4, points: [42, 48, 44, 55, 52, 63, 59, 68, 72, 70, 81, 88], color: () => ui().c.c1, icon: "spark" },
    { label: "Hours saved", value: 342, delta: 8.1, points: [24, 28, 26, 31, 30, 34, 32, 37, 39, 38, 42, 46], color: () => ui().c.c2, icon: "clock" },
    { label: "Success rate", value: 97, suffix: "%", delta: 0.6, points: [88, 90, 89, 92, 91, 93, 92, 94, 95, 94, 96, 97], color: () => ui().c.c3, icon: "ok" },
  ];
}

function Sparkline(props: { points: number[]; color: () => string; progress: () => number }) {
  return (
    <Canvas
      style={{ width: "100%", height: 30 }}
      draw={(cx, size) => {
        const c = ui().c;
        const width = size.width;
        const height = size.height;
        if (width <= 0) return;
        const values = props.points;
        const n = values.length;
        const lo = Math.min(...values);
        const hi = Math.max(...values);
        const xAt = (i: number) => 1 + (i / Math.max(1, n - 1)) * (width - 2);
        const yAt = (v: number) => 2 + (1 - (v - lo) / Math.max(1, hi - lo)) * (height - 5);
        const upto = Math.max(0, Math.min(1, props.progress())) * (n - 1);
        const last = Math.floor(upto);
        const points: { x: number; y: number }[] = [];
        for (let i = 0; i <= last; i++) points.push({ x: xAt(i), y: yAt(values[i]) });
        if (last < n - 1) {
          const f = upto - last;
          points.push({ x: 1 + (upto / Math.max(1, n - 1)) * (width - 2), y: yAt(values[last] + (values[last + 1] - values[last]) * f) });
        }
        if (points.length < 2) return;
        cx.clearRect(0, 0, width, height);
        const color = props.color();
        const gradient = cx.createLinearGradient(0, 0, 0, height);
        gradient.addColorStop(0, withAlpha(color, 0.2));
        gradient.addColorStop(1, withAlpha(color, 0));

        cx.beginPath();
        cx.moveTo(points[0].x, height);
        points.forEach((p) => cx.lineTo(p.x, p.y));
        cx.lineTo(points[points.length - 1].x, height);
        cx.closePath();
        cx.fillStyle = gradient;
        cx.fill();

        cx.beginPath();
        cx.strokeStyle = color;
        cx.lineWidth = 1.75;
        cx.lineJoin = "round";
        cx.lineCap = "round";
        cx.moveTo(points[0].x, points[0].y);
        for (let i = 1; i < points.length; i++) cx.lineTo(points[i].x, points[i].y);
        cx.stroke();

        const end = points[points.length - 1];
        cx.beginPath();
        cx.arc(end.x, end.y, 2, 0, Math.PI * 2);
        cx.fillStyle = c.surface;
        cx.fill();
        cx.strokeStyle = color;
        cx.lineWidth = 1.5;
        cx.stroke();
      }}
    />
  );
}

function StatTile(props: { stat: StatMetric; index: number; selected: () => boolean; onPress: () => void }) {
  const selectionKey = computed(() => (props.selected() ? props.index : -1));
  const reveal = useReveal(700, staggerDelay(props.index), selectionKey);
  const good = props.stat.delta >= 0;
  const icon = props.stat.icon ?? STAT_ICONS[props.index % STAT_ICONS.length];
  const display = props.stat.suffix ? `${props.stat.value}${props.stat.suffix}` : props.stat.value.toLocaleString("en-US");
  return (
    <View
      role="button"
      focusable
      accessibilityLabel={`${props.stat.label}, ${props.stat.value}${props.stat.suffix ?? ""}`}
      onPress={props.onPress}
      style={{
        flex: 1,
        minWidth: 0,
        padding: 12,
        borderRadius: ui().r.card,
        backgroundColor: props.selected() ? ui().c.wash : ui().c.surface,
        boxShadow: props.selected()
          ? `0 0 0 1px ${ui().c.accentMark} inset, ${ui().shadow.softRing}`
          : ui().shadow.card,
        cursor: "pointer",
        transitionProperty: "background-color, box-shadow",
        transitionDuration: ui().motion.fast,
        transitionTimingFunction: ui().motion.ease,
      }}
      hoverStyle={{ backgroundColor: ui().c.wash }}
    >
      <Row gap={5} align="center">
        <Icon name={icon} size={12} tone="muted" />
        <T size={10.5} tone="muted" numberOfLines={1}>{props.stat.label}</T>
      </Row>
      <Row gap={5} align="baseline" style={{ marginTop: 5 }}>
        <T size={18} weight={600} style={{ letterSpacing: -0.5, fontVariant: ["tabular-nums"] }}>{display}</T>
      </Row>
      <Row gap={4} align="center" style={{ marginTop: 2 }}>
        <Icon name={good ? "up" : "down"} size={10} tone={good ? "ok" : "bad"} />
        <T size={10.5} weight={500} tone={good ? "ok" : "bad"} style={{ fontVariant: ["tabular-nums"] }}>
          {`${good ? "+" : "−"}${Math.abs(props.stat.delta)}%`}
        </T>
      </Row>
      <View style={{ marginTop: 6, marginHorizontal: -2 }}>
        <Sparkline points={props.stat.points} color={() => statColor(props.stat, props.index)} progress={() => reveal()} />
      </View>
    </View>
  );
}

/** Headline numbers with their change and a sparkline; pick a card for its detail. */
export function StatCards(props: StatCardsProps = {}) {
  const stats = props.stats ?? statDefs();
  const selected = signal(Math.max(0, Math.min(stats.length - 1, props.initialSelected ?? 0)));
  return (
    <Col gap={10} style={{ width: "100%", maxWidth: 400 }}>
      <Row justify="space-between" align="center">
        <T size={14} weight={500}>{props.title ?? "Workspace"}</T>
        <T size={11} tone="muted">{props.period ?? "Last 30 days"}</T>
      </Row>
      <Row gap={8} align="stretch">
        {stats.map((stat, i) => (
          <Reveal delay={staggerDelay(i)} style={{ flex: 1, minWidth: 0 }}>
            <StatTile
              stat={stat}
              index={i}
              selected={() => selected() === i}
              onPress={() => { selected.set(i); props.onSelect?.(i, stat); }}
            />
          </Reveal>
        ))}
      </Row>
      {stats.length > 0 ? (
        <Each of={[selected()]}>
          {() => (
            <Reveal>
              <Row gap={7} align="center" style={{ paddingHorizontal: 2 }}>
                <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: statColor(stats[selected()], selected()) }} />
                <Text style={textStyle(11, 400, "muted")}>
                  {`${stats[selected()].label} · ${stats[selected()].value.toLocaleString("en-US")}${stats[selected()].suffix ?? ""} · ${stats[selected()].delta >= 0 ? "up" : "down"} ${Math.abs(stats[selected()].delta)}% against the period before`}
                </Text>
              </Row>
            </Reveal>
          )}
        </Each>
      ) : null}
    </Col>
  );
}

/* ================================================================ Date picker */

const TODAY_Y = 2026;
const TODAY_M = 11;
const TODAY_D = 14;

const dayKey = (y: number, m: number, d: number) => y * 10000 + m * 100 + d;

function partsOf(key: number) {
  return { y: Math.floor(key / 10000), m: Math.floor(key / 100) % 100, d: key % 100 };
}

interface DayCell {
  key: number;
  day: number;
  inMonth: boolean;
  month: number;
  year: number;
}

function monthCells(y: number, m: number): DayCell[] {
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const out: DayCell[] = [];
  for (let i = 0; i < 42; i++) {
    const date = new Date(y, m, 1 - lead + i);
    out.push({
      key: dayKey(date.getFullYear(), date.getMonth(), date.getDate()),
      day: date.getDate(),
      inMonth: date.getMonth() === m,
      month: date.getMonth(),
      year: date.getFullYear(),
    });
  }
  return out;
}

function rangeText(start: number | null, end: number | null): string {
  if (start == null) return "Pick a date";
  const lo = end != null && end < start ? end : start;
  const hi = end != null && end < start ? start : end;
  const a = partsOf(lo);
  const tail = hi == null ? "…" : `${partsOf(hi).d}`;
  if (hi != null && partsOf(hi).m === a.m && partsOf(hi).y === a.y) {
    return `${MONTHS[a.m]} ${a.d} – ${tail}, ${a.y}`;
  }
  if (hi != null) {
    const b = partsOf(hi);
    return `${MONTHS[a.m]} ${a.d} – ${MONTHS[b.m]} ${b.d}, ${b.y}`;
  }
  return `${MONTHS[a.m]} ${a.d} – …`;
}

function daysBetween(start: number, end: number): number {
  const a = partsOf(start);
  const b = partsOf(end);
  return Math.abs(Math.round((new Date(b.y, b.m, b.d).getTime() - new Date(a.y, a.m, a.d).getTime()) / 86400000)) + 1;
}

export interface DatePickerValue {
  y: number;
  m: number;
  d: number;
}

export interface DatePickerRange {
  start: DatePickerValue | null;
  end: DatePickerValue | null;
  time: string;
}

export interface DatePickerProps {
  initialMonth?: { y: number; m: number };
  initialStart?: DatePickerValue | null;
  initialEnd?: DatePickerValue | null;
  initialTime?: string;
  initialOpen?: boolean;
  onChange?: (range: DatePickerRange) => void;
  onApply?: (range: DatePickerRange) => void;
}

/** A date field that opens a month grid; pick the start and the end, set a time, and apply. */
export function DatePicker(props: DatePickerProps = {}) {
  const defaultStart = { y: TODAY_Y, m: TODAY_M, d: 7 };
  const startSeed = props.initialStart === undefined ? defaultStart : props.initialStart;
  const endSeed = props.initialEnd === undefined
    ? props.initialStart === undefined ? { y: TODAY_Y, m: TODAY_M, d: 11 } : null
    : props.initialEnd;
  const initial = props.initialMonth ?? (startSeed ? { y: startSeed.y, m: startSeed.m } : { y: TODAY_Y, m: TODAY_M });
  const view = signal({ y: initial.y, m: initial.m });
  const dir = signal(1);
  const start = signal<number | null>(startSeed ? dayKey(startSeed.y, startSeed.m, startSeed.d) : null);
  const end = signal<number | null>(endSeed ? dayKey(endSeed.y, endSeed.m, endSeed.d) : null);
  const hovered = signal<number | null>(null);
  const open = signal(props.initialOpen ?? true);
  const time = signal(props.initialTime ?? "10:00 AM");
  const applied = signal(false);

  const cells = () => monthCells(view().y, view().m);
  const rangeLabel = computed(() => rangeText(start(), end()));
  const selectionText = computed(() => {
    const a = start();
    const b = end();
    if (a != null && b != null) return `${daysBetween(a, b)} days selected`;
    return a != null ? "Pick an end date" : "Pick a start date";
  });
  const monthLabel = computed(() => `${MONTHS_LONG[view().m]} ${view().y}`);
  const monthShort = computed(() => `${MONTHS[view().m]} ${view().y}`);
  const rangeValue = (): DatePickerRange => ({
    start: start() == null ? null : partsOf(start()!),
    end: end() == null ? null : partsOf(end()!),
    time: time(),
  });
  const bounds = () => {
    const a = start();
    if (a == null) return null;
    const b = end() ?? (hovered() != null ? hovered() : null);
    if (b == null) return null;
    return a <= b ? { lo: a, hi: b } : { lo: b, hi: a };
  };
  const go = (delta: number) => {
    dir.set(delta);
    const v = view();
    const d = new Date(v.y, v.m + delta, 1);
    view.set({ y: d.getFullYear(), m: d.getMonth() });
  };
  const pick = (cell: DayCell) => {
    if (!cell.inMonth) {
      const v = view();
      dir.set(cell.year * 12 + cell.month > v.y * 12 + v.m ? 1 : -1);
      view.set({ y: cell.year, m: cell.month });
    }
    const key = cell.key;
    const a = start();
    const b = end();
    if (a == null || b != null) {
      start.set(key);
      end.set(null);
    } else if (key < a) {
      start.set(key);
      end.set(a);
    } else {
      end.set(key);
    }
    props.onChange?.(rangeValue());
  };

  const gridMotion = createMotion({ initial: { opacity: 0 } });
  effect(() => {
    view();
    const d = dir();
    gridMotion.play({
      keyframes: { opacity: [0, 1], translateX: [d * 14, 0] },
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  });

  effect(() => {
    if (!applied()) return;
    const id = setTimeout(() => applied.set(false), 1600);
    return () => clearTimeout(id);
  });

  return (
    <Col gap={8} style={{ width: "100%", maxWidth: 384 }}>
      <View style={{ position: "relative" }}>
      <Row
        role="button"
        focusable
        onPress={() => open.update((v) => !v)}
        gap={9}
        style={{
          height: 40,
          paddingHorizontal: 12,
          borderRadius: ui().r.field,
          backgroundColor: ui().c.surface,
          boxShadow: open() ? `inset 0 0 0 1px ${ui().c.fieldLineStrong}` : `inset 0 0 0 1px ${withAlpha(ui().c.fieldLine, 0.75)}`,
          cursor: "pointer",
          transitionProperty: "box-shadow",
          transitionDuration: ui().motion.fast,
          transitionTimingFunction: ui().motion.ease,
        }}
      >
        <Icon name="cal" size={14} tone="muted" />
        <View style={{ flex: 1 }}>
          <Text style={textStyle(12.5, 400, start() != null ? "fg" : "muted")}>{rangeLabel()}</Text>
        </View>
        <Icon name={open() ? "chev-u" : "chev-d"} size={12} tone="muted" />
      </Row>

      <Fold open={open()} style={{ position: "absolute", top: 48, left: 0, right: 0, zIndex: 40, borderRadius: ui().r.card, boxShadow: ui().shadow.pop }}>
        <Panel pad={0} elevation="none" radius={ui().r.card} style={{ zIndex: 40 }}>
          <View style={{ padding: 14 }}>
            <Row justify="space-between" align="center" style={{ marginBottom: 6 }}>
              <IconButton icon="chev-l" size={26} label="Previous month" onPress={() => go(-1)} />
              <Text style={textStyle(13, 500)}>{monthLabel()}</Text>
              <IconButton icon="chev-r" size={26} label="Next month" onPress={() => go(1)} />
            </Row>

            <View style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", marginBottom: 2 }}>
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
                <T size={10} tone="muted" align="center" style={{ lineHeight: 20 }}>{w}</T>
              ))}
            </View>

            <View style={[gridMotion.style, { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: 2 }]}>
              <Each of={cells()}>
                {(cell) => {
                  const endpoint = computed(() => {
                    const band = bounds();
                    return band != null && (cell().key === band.lo || cell().key === band.hi);
                  });
                  const inside = computed(() => {
                    const band = bounds();
                    return band != null && cell().key > band.lo && cell().key < band.hi;
                  });
                  const today = computed(() => cell().key === dayKey(TODAY_Y, TODAY_M, TODAY_D));
                  return (
                    <View
                      role="button"
                      focusable
                      accessibilityLabel={`${MONTHS_LONG[cell().month]} ${cell().day}, ${cell().year}`}
                      accessibilityState={{ selected: endpoint() }}
                      onPress={() => pick(cell())}
                      onMouseEnter={() => hovered.set(cell().key)}
                      onMouseLeave={() => hovered.set(null)}
                      style={{
                        height: 34,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: inside() || endpoint() ? ui().c.sel : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      <View
                        style={{
                          width: 30,
                          height: 30,
                          borderRadius: ui().r.pill,
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: endpoint() ? ui().c.accent : hovered() === cell().key ? ui().c.row : "transparent",
                          boxShadow: today() && !endpoint() ? `inset 0 0 0 1px ${withAlpha(ui().c.lineStrong, 0.65)}` : undefined,
                          transitionProperty: "background-color, box-shadow",
                          transitionDuration: ui().motion.fast,
                          transitionTimingFunction: ui().motion.ease,
                        }}
                      >
                        <Text
                          style={textStyle(12.5, endpoint() ? 500 : 400, "fg", {
                            color: endpoint() ? ui().c.onAccent : cell().inMonth ? ui().c.fg : ui().c.muted,
                            fontVariant: ["tabular-nums"],
                            transitionProperty: "color",
                            transitionDuration: ui().motion.fast,
                            transitionTimingFunction: ui().motion.ease,
                          })}
                        >
                          {cell().day}
                        </Text>
                      </View>
                    </View>
                  );
                }}
              </Each>
            </View>

            <Row gap={6} align="center" style={{ marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: ui().c.line }}>
              <Icon name="clock" size={11} tone="muted" />
              <View style={{ flex: 1 }}>
                <Text style={textStyle(11, 400, "muted")}>{selectionText()}</Text>
              </View>
              <Text style={textStyle(10.5, 400, "faint", { fontVariant: ["tabular-nums"] })}>{monthShort()}</Text>
            </Row>

            <Row gap={8} align="center" style={{ marginTop: 10 }}>
              <T size={11} tone="muted">Time</T>
              <View style={{ flex: 1 }}>
                <Field
                  value={time()}
                  onChange={(value) => { time.set(value); props.onChange?.(rangeValue()); }}
                  icon="clock"
                  placeholder="10:00 AM"
                  accessibilityLabel="Start time"
                  style={{ minHeight: 34, height: 34, paddingHorizontal: 10, borderRadius: ui().r.field }}
                  inputStyle={{ fontSize: 12.5 }}
                />
              </View>
              <If when={applied()} else={
                <Pill size="sm" variant="primary" onPress={() => { applied.set(true); props.onApply?.(rangeValue()); }}>Apply</Pill>
              }>
                <Pill size="sm" variant="soft" icon="check">Applied</Pill>
              </If>
            </Row>
          </View>
        </Panel>
      </Fold>
      </View>
    </Col>
  );
}

/* ================================================================ Segmented control */

export interface SegmentOption {
  label?: string;
  icon?: IconName;
  accessibilityLabel?: string;
  count?: number;
}

export interface SegmentedControlProps {
  options?: SegmentOption[];
  initial?: number;
  label?: string;
  onChange?: (index: number) => void;
}

const DEFAULT_SEGMENTS: SegmentOption[] = [{ label: "Day" }, { label: "Week" }, { label: "Month" }];

/** One choice from a few views, with a knob that slides to the picked one. */
export function SegmentedControl(props: SegmentedControlProps) {
  const options = props.options ?? DEFAULT_SEGMENTS;
  const current = signal(props.initial ?? 0);
  const widths = signal<number[]>([]);
  const placed = signal(false);
  const knobX = createAnimatedValue(0);
  const label = props.label ?? "View";
  let first = true;

  effect(() => {
    const list = widths();
    const index = current();
    if (list.length !== options.length || list.some((w) => !w)) return;
    const target = list.slice(0, index).reduce((sum, w) => sum + w, 0);
    if (first) {
      first = false;
      knobX.set(target);
      placed.set(true);
      return;
    }
    if (reduceMotion()) {
      knobX.set(target);
      return;
    }
    knobX.timing(target, { duration: ui().motion.base, easing: Easing.out(Easing.cubic) });
  });

  return (
    <Row
      role="tablist"
      accessibilityLabel={label}
      style={{
        position: "relative",
        alignSelf: "flex-start",
        padding: 3,
        borderRadius: ui().r.pill,
        backgroundColor: ui().c.chip,
      }}
    >
      <If when={placed()}>
        <View
          style={{
            position: "absolute",
            top: 3,
            bottom: 3,
            left: 3,
            width: widths()[current()] ?? 0,
            translate: [knobX, 0],
            borderRadius: ui().r.pill,
            backgroundColor: ui().c.raised,
            boxShadow: ui().shadow.card,
          }}
        />
      </If>
      {options.map((option, i) => (
        <View
          role="tab"
          focusable
          accessibilityLabel={option.accessibilityLabel ?? option.label}
          accessibilityState={{ selected: current() === i }}
          onPress={() => {
            current.set(i);
            props.onChange?.(i);
          }}
          onLayout={(e) => {
            widths.update((list) => {
              const next = [...list];
              next[i] = e.bounds.size.width;
              return next;
            });
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              const next = (i + 1) % options.length;
              current.set(next);
              props.onChange?.(next);
            } else if (e.key === "ArrowLeft") {
              const next = (i - 1 + options.length) % options.length;
              current.set(next);
              props.onChange?.(next);
            }
          }}
          style={{
            position: "relative",
            zIndex: 1,
            height: 30,
            minWidth: option.icon != null && option.label == null ? 36 : undefined,
            paddingHorizontal: option.icon != null && option.label == null ? 0 : 14,
            borderRadius: ui().r.pill,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 6,
            cursor: "pointer",
          }}
          focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
        >
          {option.icon != null ? (
            <Icon name={option.icon} size={14} tone={current() === i ? "fg" : "fg2"} />
          ) : null}
          {option.label != null ? (
            <Text
              style={textStyle(13, current() === i ? 500 : 400, current() === i ? "fg" : "fg2", {
                transitionProperty: "color",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              })}
            >
              {option.label}
            </Text>
          ) : null}
          {option.count != null ? (
            <View
              style={{
                minWidth: 17,
                height: 17,
                paddingHorizontal: 4,
                borderRadius: 999,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: current() === i ? ui().c.chip : ui().c.surface,
                boxShadow: current() === i ? undefined : `inset 0 0 0 1px ${withAlpha(ui().c.line, 0.7)}`,
                transitionProperty: "background-color, box-shadow",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
            >
              <Text style={textStyle(9.5, 500, current() === i ? "fg2" : "muted", {
                lineHeight: 17,
                transitionProperty: "color",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              })}>{option.count}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </Row>
  );
}

const SEG_MONTH_EVENTS: { m: number; d: number; title: string; time: string; live?: boolean }[] = [
  { m: 11, d: 15, title: "Kickoff", time: "10:00" },
  { m: 11, d: 18, title: "Design sign-off", time: "16:00" },
  { m: 11, d: 22, title: "Pricing goes live", time: "10:00", live: true },
];

const SEG_WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

export function SegmentedControlDemo() {
  const view = signal(1);
  const month = signal({ y: 2026, m: 11 });
  const selected = signal(dayKey(2026, 11, 18));
  const monthEvents = computed(() => SEG_MONTH_EVENTS.filter((event) => event.m === month().m && month().y === 2026));
  const selectedEvent = computed(() => {
    const parts = partsOf(selected());
    return SEG_MONTH_EVENTS.find((event) => event.m === parts.m && event.d === parts.d);
  });
  const stepMonth = (delta: number) => {
    const next = new Date(month().y, month().m + delta, 1);
    const target = { y: next.getFullYear(), m: next.getMonth() };
    month.set(target);
    const first = SEG_MONTH_EVENTS.find((event) => event.m === target.m && target.y === 2026);
    selected.set(dayKey(target.y, target.m, first?.d ?? 1));
  };
  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 400 }}>
      <Col gap={12}>
        <Row justify="space-between" align="center" gap={8}>
          <Row gap={2} align="center" style={{ minWidth: 0 }}>
            <IconButton icon="chev-l" size={26} label="Previous month" onPress={() => stepMonth(-1)} />
            <T size={14} weight={500} numberOfLines={1}>{`${MONTHS_LONG[month().m]} ${month().y}`}</T>
            <IconButton icon="chev-r" size={26} label="Next month" onPress={() => stepMonth(1)} />
          </Row>
          <SegmentedControl
            options={[
              { icon: "list", accessibilityLabel: "List" },
              { icon: "cal", accessibilityLabel: "Calendar" },
            ]}
            initial={1}
            onChange={(i) => view.set(i)}
            label="View"
          />
        </Row>
        <Each of={[`${view()}-${month().y}-${month().m}`]}>
          {() => (
            <Reveal>
              {view() === 1 ? (
                <Col gap={6}>
                  <View style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
                    {SEG_WEEKDAYS.map((weekday) => (
                      <T size={10} tone="muted" align="center" style={{ lineHeight: 18 }}>{weekday}</T>
                    ))}
                  </View>
                  <View style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", rowGap: 2 }}>
                    <Each of={monthCells(month().y, month().m)} key={(cell) => cell.key}>
                      {(cell) => {
                        const hasEvent = computed(() => cell().inMonth && monthEvents().some((event) => event.d === cell().day));
                        const chosen = computed(() => cell().key === selected());
                        const today = computed(() => cell().key === dayKey(TODAY_Y, TODAY_M, TODAY_D));
                        return (
                          <View
                            role="button"
                            focusable
                            accessibilityLabel={`${MONTHS_LONG[cell().month]} ${cell().day}, ${cell().year}`}
                            accessibilityState={{ selected: chosen() }}
                            onPress={() => selected.set(cell().key)}
                            style={{ height: 24, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                          >
                            <View
                              style={{
                                width: 22,
                                height: 22,
                                borderRadius: 999,
                                alignItems: "center",
                                justifyContent: "center",
                                backgroundColor: chosen() ? ui().c.accent : hasEvent() ? ui().c.accentBg : "transparent",
                                boxShadow: today() && !chosen() ? `inset 0 0 0 1px ${withAlpha(ui().c.lineStrong, 0.65)}` : undefined,
                              }}
                            >
                              <Text
                                style={textStyle(10.5, chosen() ? 500 : 400, "fg", {
                                  color: chosen() ? ui().c.onAccent : cell().inMonth ? ui().c.fg : ui().c.muted,
                                  fontVariant: ["tabular-nums"],
                                })}
                              >
                                {cell().day}
                              </Text>
                            </View>
                          </View>
                        );
                      }}
                    </Each>
                  </View>
                  <Row gap={6} align="center" style={{ paddingTop: 6, borderTopWidth: 1, borderColor: ui().c.line }}>
                    <Text style={textStyle(11, 500, "fg", { fontVariant: ["tabular-nums"] })}>{`${MONTHS[partsOf(selected()).m]} ${partsOf(selected()).d}`}</Text>
                    {selectedEvent() ? (
                      <Text style={textStyle(11, 400, "muted")}>{`${selectedEvent()!.title} · ${selectedEvent()!.time}`}</Text>
                    ) : (
                      <Text style={textStyle(11, 400, "muted")}>Nothing planned</Text>
                    )}
                  </Row>
                </Col>
              ) : (
                <Col gap={2}>
                  {monthEvents().length ? (
                    <Each of={monthEvents()} key={(event) => `${event.m}-${event.d}`}>
                      {(event) => (
                        <Row
                          role="button"
                          focusable
                          onPress={() => {
                            selected.set(dayKey(month().y, month().m, event().d));
                            view.set(1);
                          }}
                          gap={8}
                          align="center"
                          style={{ height: 34, paddingHorizontal: 8, borderRadius: ui().r.sm, cursor: "pointer" }}
                          hoverStyle={{ backgroundColor: ui().c.row }}
                        >
                          <Text style={textStyle(11, 400, "muted", { width: 48, fontVariant: ["tabular-nums"] })}>{`${MONTHS[month().m]} ${event().d}`}</Text>
                          <Text style={textStyle(12.5, 500, "fg2", { flex: 1 })}>{event().title}</Text>
                          {event().live ? <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.accentMark }} /> : null}
                          <Text style={textStyle(10.5, 400, "muted", { fontVariant: ["tabular-nums"] })}>{event().time}</Text>
                        </Row>
                      )}
                    </Each>
                  ) : (
                    <Text style={textStyle(11.5, 400, "muted", { paddingVertical: 14 })}>Nothing planned this month</Text>
                  )}
                </Col>
              )}
            </Reveal>
          )}
        </Each>
      </Col>
    </Panel>
  );
}

export function SegmentedControlCountsDemo() {
  const inbox = signal(0);
  const copy = [
    { title: "All messages", meta: "12 in the inbox" },
    { title: "Mine", meta: "4 assigned to you" },
    { title: "Unread", meta: "2 waiting for a reply" },
  ];
  return (
    <Panel pad={16} style={{ width: "100%", maxWidth: 400 }}>
      <Col gap={12}>
        <Row justify="space-between" align="center" gap={10}>
          <T size={14} weight={500}>Inbox</T>
          <SegmentedControl
            options={[{ label: "All", count: 12 }, { label: "Mine", count: 4 }, { label: "Unread", count: 2 }]}
            onChange={(i) => inbox.set(i)}
            label="Inbox filter"
          />
        </Row>
        <Each of={[inbox()]}>
          {() => (
            <Reveal>
              <Row gap={8} align="center">
                <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: inbox() === 2 ? ui().c.badMark : ui().c.okMark }} />
                <Col gap={1} style={{ flex: 1 }}>
                  <Text style={textStyle(12.5, 500)}>{copy[inbox()].title}</Text>
                  <Text style={textStyle(11, 400, "muted")}>{copy[inbox()].meta}</Text>
                </Col>
                <Text style={textStyle(22, 600, "fg", { color: inbox() === 2 ? ui().c.bad : ui().c.fg, letterSpacing: -0.6, fontVariant: ["tabular-nums"] })}>
                  {[12, 4, 2][inbox()]}
                </Text>
              </Row>
            </Reveal>
          )}
        </Each>
      </Col>
    </Panel>
  );
}

/* ================================================================ Event calendar */

export type EventTone = "blue" | "purple" | "green" | "orange" | "pink" | "teal";
export type AvatarColor = "b" | "l" | "r" | "k" | "m" | "t" | "y" | "p";

export interface CalendarPerson {
  initials: string;
  name: string;
  color?: AvatarColor;
}

export interface CalendarDay {
  date: number;
  weekday?: string;
  today?: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  day: number;
  start: number;
  end: number;
  tone: EventTone;
  people: CalendarPerson[];
}

interface TonePair {
  fg: string;
  bg: string;
}

function tonePair(tone: EventTone): TonePair {
  const c = ui().c;
  switch (tone) {
    case "purple": return { fg: c.pl, bg: c.plBg };
    case "green": return { fg: c.pm, bg: c.pmBg };
    case "orange": return { fg: c.pp, bg: c.ppBg };
    case "pink": return { fg: c.pk, bg: c.pkBg };
    case "teal": return { fg: c.pt, bg: c.ptBg };
    default: return { fg: c.pb, bg: c.pbBg };
  }
}

const CAL_DAYS = [14, 15, 16, 17, 18];
const CAL_TODAY = 2;
const CAL_NOW = 11.33;
const CAL_START = 9;
const CAL_HOURS = [9, 10, 11, 12, 13, 14, 15, 16];
const CAL_ROW = 30;

const CAL_DAYS_DEF: CalendarDay[] = CAL_DAYS.map((date, d) => ({ date, weekday: WEEKDAYS[(d + 1) % 7], today: d === CAL_TODAY }));

const CAL_PEOPLE: CalendarPerson[] = [
  { initials: "MK", color: "l", name: "Maya Kim" },
  { initials: "SR", color: "m", name: "Sam Rivera" },
  { initials: "JT", color: "p", name: "Jon Tan" },
  { initials: "AL", color: "b", name: "Ada Lee" },
];

const CAL_EVENTS: CalendarEvent[] = [
  { id: "e1", title: "Standup", day: 0, start: 9.5, end: 10, tone: "blue", people: [CAL_PEOPLE[0], CAL_PEOPLE[1]] },
  { id: "e2", title: "Design crit", day: 0, start: 14, end: 15, tone: "purple", people: [CAL_PEOPLE[0], CAL_PEOPLE[2], CAL_PEOPLE[3]] },
  { id: "e3", title: "Pricing review", day: 1, start: 10, end: 11.25, tone: "green", people: [CAL_PEOPLE[1], CAL_PEOPLE[2]] },
  { id: "e4", title: "1:1 with Sam", day: 1, start: 15.5, end: 16, tone: "orange", people: [CAL_PEOPLE[1]] },
  { id: "e5", title: "Sprint planning", day: 2, start: 9, end: 10.5, tone: "blue", people: [CAL_PEOPLE[0], CAL_PEOPLE[1], CAL_PEOPLE[3]] },
  { id: "e6", title: "Deep work", day: 2, start: 11, end: 12.5, tone: "teal", people: [CAL_PEOPLE[0]] },
  { id: "e7", title: "Launch sync", day: 2, start: 13.5, end: 14.5, tone: "pink", people: [CAL_PEOPLE[1], CAL_PEOPLE[2], CAL_PEOPLE[3]] },
  { id: "e8", title: "Customer call", day: 3, start: 10.5, end: 11.25, tone: "orange", people: [CAL_PEOPLE[0], CAL_PEOPLE[2]] },
  { id: "e9", title: "Retro", day: 3, start: 14, end: 15, tone: "purple", people: [CAL_PEOPLE[0], CAL_PEOPLE[1], CAL_PEOPLE[2], CAL_PEOPLE[3]] },
  { id: "e10", title: "Weekly review", day: 4, start: 9.5, end: 10.5, tone: "green", people: [CAL_PEOPLE[1], CAL_PEOPLE[3]] },
  { id: "e11", title: "Team lunch", day: 4, start: 12, end: 13, tone: "pink", people: [CAL_PEOPLE[0], CAL_PEOPLE[1], CAL_PEOPLE[2], CAL_PEOPLE[3]] },
];

function clockHour(value: number): string {
  const hour = Math.floor(value);
  const minutes = Math.round((value - hour) * 60);
  const h = hour > 12 ? hour - 12 : hour;
  return `${h}:${String(minutes).padStart(2, "0")}`;
}

export interface EventCalendarProps {
  title?: string;
  days?: CalendarDay[];
  events?: CalendarEvent[];
  /** Index into `days`; defaults to the day marked today. */
  initialDay?: number;
  /** Hour of day for the now line (11.5 is 11:30); null hides it. */
  now?: number | null;
  onDayChange?: (index: number, day: CalendarDay) => void;
  onEventSelect?: (event: CalendarEvent | null) => void;
  onJoin?: (event: CalendarEvent) => void;
}

/** A work week of timed events: pick a day, press an event for its card, and watch the now line. */
export function EventCalendar(props: EventCalendarProps) {
  const days = props.days ?? CAL_DAYS_DEF;
  const title = props.title ?? "Dec 14 – 18, 2026";
  const selectedDay = signal(props.initialDay ?? Math.max(0, days.findIndex((d) => d.today)));
  const selectedEvent = signal<string | null>(null);
  const joining = signal<string | null>(null);
  const found = signal(false);
  const notes = signal<"idle" | "busy" | "done">("idle");
  const events = signal<CalendarEvent[]>(props.events ?? CAL_EVENTS);
  const now = props.now === undefined ? CAL_NOW : props.now;
  const todayIndex = days.findIndex((d) => d.today);

  effect(() => {
    if (joining() == null) return;
    const id = setTimeout(() => joining.set(null), 1300);
    return () => clearTimeout(id);
  });

  effect(() => {
    if (notes() !== "busy") return;
    const id = setTimeout(() => notes.set("done"), 900);
    return () => clearTimeout(id);
  });

  const detailEvent = computed(() => {
    const id = selectedEvent();
    return id == null ? null : events().find((e) => e.id === id) ?? null;
  });
  let lastDetail: CalendarEvent | null = null;
  const cardEvent = () => {
    const current = detailEvent();
    if (current != null) lastDetail = current;
    return lastDetail;
  };
  const gridHeight = CAL_HOURS.length * CAL_ROW;
  const nowTop = now == null ? 0 : Math.max(0, Math.min(gridHeight - 2, (now - CAL_START) * CAL_ROW));

  return (
    <Panel pad={0} style={{ width: "100%", maxWidth: 420, position: "relative", overflow: "hidden" }}>
      <Row justify="space-between" align="flex-start" gap={8} style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 }}>
        <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
          <T size={14} weight={500}>{title}</T>
          <T size={11} tone="muted">{days.length} days · {events().length} events</T>
        </Col>
        <Col gap={5} align="flex-end">
          {now == null ? null : (
            <Row gap={6} align="center">
              <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.badMark }} />
              <T size={10.5} tone="muted">Now {clockHour(now)}</T>
            </Row>
          )}
          <Pill size="sm" variant="soft" icon="spark" accessibilityLabel="Find 45 min for a design review" onPress={() => found.set(true)}>
            {found() ? "Everyone is free Wed 1:30" : "Find 45 min for a design review"}
          </Pill>
        </Col>
      </Row>

      <Row gap={0} style={{ paddingHorizontal: 16, borderBottomWidth: 1, borderColor: ui().c.line, paddingBottom: 8 }}>
        <View style={{ width: 34 }} />
        {days.map((day, d) => {
          const selected = selectedDay() === d;
          const today = !!day.today;
          const weekday = day.weekday ?? WEEKDAYS[(d + 1) % 7];
          return (
            <View
              role="button"
              focusable
              accessibilityLabel={`${weekday} ${day.date}`}
              accessibilityState={{ selected }}
              onPress={() => {
                selectedDay.set(d);
                selectedEvent.set(null);
                notes.set("idle");
                props.onDayChange?.(d, day);
                props.onEventSelect?.(null);
              }}
              style={{
                flex: 1,
                paddingVertical: 5,
                borderRadius: ui().r.sm,
                alignItems: "center",
                backgroundColor: selected ? ui().c.sel : "transparent",
                boxShadow: selected ? `inset 0 0 0 1px ${withAlpha(ui().c.accentMark, 0.28)}` : undefined,
                cursor: "pointer",
                transitionProperty: "background-color, box-shadow",
                transitionDuration: ui().motion.fast,
                transitionTimingFunction: ui().motion.ease,
              }}
              hoverStyle={{ backgroundColor: selected ? ui().c.sel : ui().c.wash }}
            >
              <T size={9.5} tone={selected ? "fg2" : "muted"} caps>{weekday}</T>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: today ? ui().c.accent : "transparent",
                  marginTop: 1,
                }}
              >
                <T
                  size={12}
                  weight={today || selected ? 500 : 400}
                  color={today ? ui().c.onAccent : selected ? ui().c.fg : ui().c.fg2}
                  style={{
                    lineHeight: 22,
                    transitionProperty: "color",
                    transitionDuration: ui().motion.fast,
                    transitionTimingFunction: ui().motion.ease,
                  }}
                >
                  {day.date}
                </T>
              </View>
            </View>
          );
        })}
      </Row>

      <Row gap={0} style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Col style={{ width: 34, height: gridHeight }}>
          {CAL_HOURS.map((hour) => (
            <View style={{ height: CAL_ROW, alignItems: "flex-end", paddingRight: 6 }}>
              <T size={9.5} tone="muted" style={{ lineHeight: 13, transform: [{ translateY: -6 }] }}>{hour > 12 ? hour - 12 : hour}{hour >= 12 ? "pm" : "am"}</T>
            </View>
          ))}
        </Col>
        {days.map((_, d) => (
          <View
            style={{
              flex: 1,
              position: "relative",
              height: gridHeight,
              borderLeftWidth: 1,
              borderColor: withAlpha(ui().c.line, 0.8),
              backgroundColor: selectedDay() === d ? ui().c.sel : "transparent",
              transitionProperty: "background-color",
              transitionDuration: ui().motion.fast,
            }}
          >
            {CAL_HOURS.map((_, i) => (
              <View style={{ position: "absolute", left: 0, right: 0, top: i * CAL_ROW, height: 1, backgroundColor: withAlpha(ui().c.line, 0.7) }} />
            ))}

            <Each of={events().filter((e) => e.day === d)} key={(e) => e.id}>
              {(event) => {
                const from = Math.max(CAL_START, event().start);
                const to = Math.min(CAL_START + CAL_HOURS.length, event().end);
                if (to <= from) return <View />;
                const pair = tonePair(event().tone);
                const top = (from - CAL_START) * CAL_ROW;
                const height = Math.max(22, (to - from) * CAL_ROW - 3);
                const isSelected = () => selectedEvent() === event().id;
                return (
                  <View
                    role="button"
                    focusable
                    accessibilityLabel={`${event().title}, ${clockHour(event().start)} to ${clockHour(event().end)}`}
                    onPress={() => {
                      const ev = event();
                      const next = isSelected() ? null : ev.id;
                      selectedEvent.set(next);
                      notes.set("idle");
                      props.onEventSelect?.(next == null ? null : ev);
                    }}
                    style={{
                      position: "absolute",
                      left: 3,
                      right: 3,
                      top,
                      height,
                      borderRadius: ui().r.sm,
                      paddingHorizontal: 5,
                      paddingVertical: 3,
                      backgroundColor: pair.bg,
                      boxShadow: isSelected() ? `inset 0 0 0 1px ${withAlpha(pair.fg, 0.55)}` : undefined,
                      cursor: "pointer",
                      overflow: "hidden",
                      zIndex: isSelected() ? 4 : 1,
                      transitionProperty: "box-shadow",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ boxShadow: `inset 0 0 0 1px ${withAlpha(pair.fg, 0.3)}` }}
                  >
                    <T size={9.5} weight={500} color={pair.fg} numberOfLines={height > 34 ? 2 : 1} style={{ lineHeight: 12 }}>{event().title}</T>
                    {height > 34 ? <T size={8.5} color={pair.fg} style={{ opacity: 0.75, lineHeight: 10 }} numberOfLines={1}>{clockHour(event().start)}</T> : null}
                  </View>
                );
              }}
            </Each>

            {now != null && d === todayIndex ? (
              <View style={{ position: "absolute", left: 0, right: 0, top: nowTop, height: 2, marginTop: -1, backgroundColor: ui().c.badMark, zIndex: 3 }}>
                <View style={{ position: "absolute", left: -3, top: -3, width: 8, height: 8, borderRadius: 999, backgroundColor: ui().c.badMark }} />
              </View>
            ) : null}
          </View>
        ))}
      </Row>

      <View style={{ height: 12 }} />

      <Fold
        open={detailEvent() !== null}
        style={{
          position: "absolute",
          left: 8,
          right: 8,
          bottom: 8,
          zIndex: 20,
          borderRadius: ui().r.card,
          backgroundColor: ui().c.raised,
          boxShadow: ui().shadow.pop,
        }}
      >
        <View style={{ padding: 12 }}>
          <Each of={[cardEvent()?.id ?? ""]}>
            {() => {
              const event = cardEvent();
              if (!event) return <View />;
              const pair = tonePair(event.tone);
              const eventDay = days[event.day];
              return (
                <Col gap={6}>
                  <Row gap={8} align="center">
                    <View style={{ width: 9, height: 9, borderRadius: ui().r.tiny, backgroundColor: pair.fg }} />
                    <T size={13} weight={500} style={{ flex: 1 }} numberOfLines={1}>{event.title}</T>
                    <IconButton icon="x" size={22} label="Close event" onPress={() => { selectedEvent.set(null); notes.set("idle"); props.onEventSelect?.(null); }} />
                  </Row>
                  <Row gap={6} align="center" style={{ paddingLeft: 17 }}>
                    <T size={11} tone="muted">{eventDay?.weekday ?? WEEKDAYS[(event.day + 1) % 7]} {eventDay?.date ?? CAL_DAYS[event.day]} · {clockHour(event.start)} – {clockHour(event.end)}</T>
                  </Row>
                  <Row gap={7} align="center" style={{ paddingLeft: 17 }}>
                    <AvatarStack people={event.people.map((p) => ({ initials: p.initials, color: p.color }))} size={20} />
                    <T size={10.5} tone="muted">{event.people.length} invited</T>
                  </Row>
                  {notes() === "done" ? (
                    <Row gap={6} align="center" style={{ paddingLeft: 17 }}>
                      <Icon name="spark" size={12} tone="accentFg" />
                      <T size={10.5} tone="fg2" style={{ flex: 1 }}>Last week's decisions and 3 open questions.</T>
                    </Row>
                  ) : null}
                  <Row gap={6} align="center" style={{ paddingLeft: 17 }}>
                    <Pill
                      size="sm"
                      variant="line"
                      icon={notes() === "done" ? "check" : "spark"}
                      disabled={notes() !== "idle"}
                      onPress={() => notes.set("busy")}
                    >
                      {notes() === "busy" ? "Writing…" : "Prep notes"}
                    </Pill>
                    <View style={{ flex: 1 }} />
                    <If when={joining() === event.id} else={
                      <Pill size="sm" variant="primary" icon="play" onPress={() => { joining.set(event.id); props.onJoin?.(event); }}>Join</Pill>
                    }>
                      <Pill size="sm" variant="primary" icon="play" disabled>Opening…</Pill>
                    </If>
                  </Row>
                </Col>
              );
            }}
          </Each>
        </View>
      </Fold>
    </Panel>
  );
}

/* ================================================================ Meeting card */

export interface MeetingPerson {
  initials: string;
  name: string;
  color?: AvatarColor;
}

export interface MeetingAgendaItem {
  time: string;
  title: string;
  who: string;
}

const MEETING_PEOPLE: MeetingPerson[] = [
  { initials: "MK", color: "l", name: "Maya Kim" },
  { initials: "SR", color: "m", name: "Sam Rivera" },
  { initials: "JT", color: "p", name: "Jon Tan" },
  { initials: "AL", color: "b", name: "Ada Lee" },
];

const AGENDA: MeetingAgendaItem[] = [
  { time: "10:30", title: "Pricing changes", who: "Maya" },
  { time: "10:45", title: "Launch checklist", who: "Sam" },
  { time: "11:00", title: "Next steps", who: "Everyone" },
];

export type Rsvp = "going" | "maybe" | "no";

const RSVP_OPTIONS: { key: Rsvp; label: string }[] = [
  { key: "going", label: "Going" },
  { key: "maybe", label: "Maybe" },
  { key: "no", label: "Can't go" },
];

function rsvpTone(key: Rsvp): TonePair {
  const c = ui().c;
  if (key === "maybe") return { fg: c.warn, bg: c.warnBg };
  if (key === "no") return { fg: c.bad, bg: c.badBg };
  return { fg: c.ok, bg: c.okBg };
}

export interface MeetingCardProps {
  title?: string;
  date?: string;
  start?: string;
  end?: string;
  meridiem?: string;
  statusLabel?: string;
  people?: MeetingPerson[];
  agenda?: MeetingAgendaItem[];
  initialRsvp?: Rsvp;
  /** Hour of day for the track marker (10.7 is 10:42). */
  now?: number;
  onRsvpChange?: (rsvp: Rsvp) => void;
  onJoin?: () => void;
  onCopyLink?: () => void;
  onMenuAction?: (action: "invite" | "calendar" | "copy") => void;
}

const MEET_URL = "https://meet.google.com/nax-wqkf-stu";

function parseClock(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return null;
  return Number(match[1]) + Number(match[2]) / 60;
}

/** The next meeting: its time on a track, who is coming, the agenda, your RSVP and Join. */
export function MeetingCard(props: MeetingCardProps) {
  const title = props.title ?? "Pricing review";
  const date = props.date ?? "Wed, Dec 16";
  const start = props.start ?? "10:30";
  const end = props.end ?? "11:15";
  const meridiem = props.meridiem ?? "AM";
  const people = props.people ?? MEETING_PEOPLE;
  const agenda = props.agenda ?? AGENDA;
  const rsvp = signal<Rsvp>(props.initialRsvp ?? "going");
  const joining = signal(false);
  const copied = signal(false);
  const menuOpen = signal(false);
  const menuDone = signal(false);

  effect(() => {
    if (!joining()) return;
    const id = setTimeout(() => joining.set(false), 1500);
    return () => clearTimeout(id);
  });

  effect(() => {
    if (!copied()) return;
    const id = setTimeout(() => copied.set(false), 1500);
    return () => clearTimeout(id);
  });

  effect(() => {
    if (!menuDone()) return;
    const id = setTimeout(() => menuDone.set(false), 1500);
    return () => clearTimeout(id);
  });

  const copyLink = () => {
    Clipboard.writeText(MEET_URL);
    copied.set(true);
    props.onCopyLink?.();
  };
  const runMenuAction = (action: "invite" | "calendar" | "copy") => {
    menuOpen.set(false);
    menuDone.set(true);
    if (action === "copy") Clipboard.writeText(`${props.title ?? "Pricing review"}, ${date} ${start} to ${end}\n${MEET_URL}`);
    props.onMenuAction?.(action);
  };

  const startHour = parseClock(start) ?? 10.5;
  const endHour = parseClock(end) ?? Math.max(startHour + 0.25, 11.25);
  const windowStart = startHour - 0.5;
  const windowSpan = Math.max(0.5, endHour + 0.5 - windowStart);
  const pct = (hour: number) => Math.max(0, Math.min(100, ((hour - windowStart) / windowSpan) * 100));
  const nowHour = props.now ?? startHour + 0.2;
  const blockLeft = pct(startHour);
  const blockWidth = pct(endHour) - pct(startHour);
  const past = Math.max(0, Math.min(100, ((nowHour - startHour) / (endHour - startHour)) * 100));
  const goingNames = people.map((p) => p.name.split(" ")[0]);
  const goingLabel = `${people.length} going · ${goingNames.slice(0, 2).join(", ")}${goingNames.length > 2 ? ` +${goingNames.length - 2}` : ""}`;

  return (
    <Reveal style={{ width: "100%", maxWidth: 400 }}>
      <Panel pad={16} style={{ width: "100%" }}>
        <Col gap={12}>
          <Row justify="space-between" align="flex-start" gap={8}>
            <Col gap={2} style={{ flex: 1, minWidth: 0 }}>
              <T size={14} weight={500} numberOfLines={1}>{title}</T>
              <T size={11.5} tone="muted">{date} · {start} – {end} {meridiem}</T>
            </Col>
            <Row gap={4} align="center" style={{ height: 20, paddingHorizontal: 7, borderRadius: ui().r.tag, backgroundColor: ui().c.okBg }}>
              <Icon name="clock" size={12} tone="ok" />
              <T size={10.5} weight={500} color={ui().c.ok}>{props.statusLabel ?? "Live · 33 min left"}</T>
            </Row>
          </Row>

          <View style={{ position: "relative", height: 40, borderRadius: ui().r.sm, backgroundColor: ui().c.row, boxShadow: `inset 0 0 0 1px ${withAlpha(ui().c.line, 0.6)}`, overflow: "hidden" }}>
            <View
              style={{
                position: "absolute",
                left: `${blockLeft}%`,
                width: `${blockWidth}%`,
                top: 5,
                bottom: 5,
                borderRadius: ui().r.xs,
                backgroundColor: ui().c.accentBg,
                boxShadow: `inset 0 0 0 1px ${withAlpha(ui().c.accentMark, 0.3)}`,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: `${past}%`,
                  backgroundImage: `repeating-linear-gradient(45deg, ${withAlpha(ui().c.accentMark, 0.45)} 0 1px, transparent 1px 5px)`,
                }}
              />
              <Row justify="space-between" align="center" style={{ height: "100%", paddingHorizontal: 4 }}>
                <T size={9} weight={500} tone="fg2" style={{ paddingHorizontal: 3, lineHeight: 14, borderRadius: ui().r.tiny, backgroundColor: ui().c.surface }}>{start}</T>
                <T size={9} weight={500} tone="fg2" style={{ paddingHorizontal: 3, lineHeight: 14, borderRadius: ui().r.tiny, backgroundColor: ui().c.surface }}>{end}</T>
              </Row>
            </View>
            <View style={{ position: "absolute", left: `${pct(nowHour)}%`, top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: ui().c.accentMark }}>
              <View style={{ position: "absolute", top: 3, left: -2, width: 6, height: 6, borderRadius: 999, backgroundColor: ui().c.accentMark }} />
            </View>
          </View>

          <Row gap={8} align="center">
            <AvatarStack people={people.map((p) => ({ initials: p.initials, color: p.color }))} size={24} />
            <T size={11.5} tone="muted">{goingLabel}</T>
            <View style={{ flex: 1 }} />
            <View
              role="button"
              focusable
              accessibilityLabel={copied() ? "Link copied" : "Copy Google Meet link"}
              onPress={copyLink}
              style={{ width: 28, height: 28, borderRadius: ui().r.pill, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
              hoverStyle={{ backgroundColor: ui().c.row }}
              activeStyle={{ opacity: 0.7 }}
              focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
            >
              <Icon name={copied() ? "check" : "link"} size={14} color={copied() ? ui().c.okMark : ui().c.fg2} />
            </View>
          </Row>

          <Col gap={0} style={{ paddingTop: 10, borderTopWidth: 1, borderColor: ui().c.line }}>
            <Row justify="space-between" align="center" style={{ marginBottom: 6 }}>
              <SectionLabel>Agenda</SectionLabel>
              <T size={10} tone="faint">{agenda.length} items</T>
            </Row>
            {agenda.map((item) => (
              <Row gap={8} align="center" style={{ minHeight: 22 }}>
                <T size={10} tone="muted" mono style={{ width: 34, fontVariant: ["tabular-nums"] }}>{item.time}</T>
                <T size={12} tone="fg2" style={{ flex: 1 }} numberOfLines={1}>{item.title}</T>
                <T size={10} tone="faint">{item.who}</T>
              </Row>
            ))}
          </Col>

          <Row gap={6} align="center" style={{ paddingTop: 10, borderTopWidth: 1, borderColor: ui().c.line }}>
            <Row gap={3}>
              {RSVP_OPTIONS.map((option) => {
                const selected = rsvp() === option.key;
                const pair = rsvpTone(option.key);
                return (
                  <View
                    role="button"
                    focusable
                    accessibilityLabel={`RSVP ${option.label}`}
                    accessibilityState={{ selected }}
                    onPress={() => { rsvp.set(option.key); props.onRsvpChange?.(option.key); }}
                    style={{
                      height: 26,
                      paddingHorizontal: 8,
                      borderRadius: ui().r.pill,
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: selected ? pair.bg : "transparent",
                      boxShadow: selected ? undefined : `inset 0 0 0 1px ${withAlpha(ui().c.line, 0.8)}`,
                      cursor: "pointer",
                      transitionProperty: "background-color, box-shadow",
                      transitionDuration: ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ backgroundColor: selected ? pair.bg : ui().c.wash }}
                  >
                    <T
                      size={10.5}
                      weight={selected ? 500 : 400}
                      color={selected ? pair.fg : ui().c.fg2}
                      style={{
                        transitionProperty: "color",
                        transitionDuration: ui().motion.fast,
                        transitionTimingFunction: ui().motion.ease,
                      }}
                    >
                      {option.label}
                    </T>
                  </View>
                );
              })}
            </Row>
            <View style={{ flex: 1 }} />
            <If when={joining()} else={
              <Pill size="sm" variant="primary" icon="play" onPress={() => { joining.set(true); props.onJoin?.(); }}>Join</Pill>
            }>
              <Pill size="sm" variant="primary" icon="play" disabled>Opening…</Pill>
            </If>
            <View style={{ position: "relative" }}>
              <IconButton icon={menuDone() ? "check" : "chev-d"} size={28} label="More for this meeting" onPress={() => menuOpen.update((open) => !open)} />
              <If when={menuOpen()}>
                <Popover bottom={34} right={0} width={190} style={{ padding: 4 }}>
                  <Col gap={0}>
                    <MenuRow icon="mail" label="Send invite" onPress={() => runMenuAction("invite")} />
                    <MenuRow icon="cal" label="Add to calendar" onPress={() => runMenuAction("calendar")} />
                    <MenuRow icon="copy" label="Copy invitation" onPress={() => runMenuAction("copy")} />
                  </Col>
                </Popover>
              </If>
            </View>
          </Row>
        </Col>
      </Panel>
    </Reveal>
  );
}

/* ================================================================ Demo pieces */

export function LineChartDemo() {
  return <LineChart />;
}

export function HealthScoreDemo() {
  return <HealthScore />;
}

export function StatCardsDemo() {
  return <StatCards />;
}

export function DatePickerDemo() {
  return <DatePicker />;
}

export function EventCalendarDemo() {
  return <EventCalendar />;
}

export function MeetingCardDemo() {
  return <MeetingCard />;
}
