import { View, effect, keymap, reduceMotion, signal, type InputRef, type JSX, type ViewRef, type ViewStyle } from "nsh";
import { Input } from "nsh/base";
import {
  Avatar,
  Badge,
  Checkbox,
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
  MenuRow,
  Panel,
  Pill,
  Popover,
  Reveal,
  Row,
  Shimmer,
  Slider,
  Spinner,
  staggerDelay,
  Switch,
  T,
  Tag,
  type IconName,
} from "../primitives";
import { inkOn, ui } from "../theme";

const hair = () => `inset 0 0 0 1px ${ui().c.line}`;
const fieldEdge = () => `inset 0 0 0 1px ${ui().c.fieldLine}`;

/** A short confirmation that springs in with a scale, a blur and the style's spring. */
function SwapFeedback(props: { label: string }) {
  const on = signal(reduceMotion());
  effect(() => {
    if (on()) return;
    const id = requestAnimationFrame(() => on.set(true));
    return () => cancelAnimationFrame(id);
  });
  return (
    <Row
      gap={4}
      style={{
        opacity: on() ? 1 : 0,
        scale: on() ? 1 : 0.9,
        filter: on() ? "blur(0px)" : "blur(2px)",
        transitionProperty: "opacity, transform, filter",
        transitionDuration: ui().motion.base,
        transitionTimingFunction: ui().motion.easeSpring,
      }}
    >
      <Icon name="check" size={11} color={ui().c.okMark} />
      <T size={11.5} tone="muted">{props.label}</T>
    </Row>
  );
}


/** A menu row whose hover highlight glides with the pointer. */
function GlideRow(props: { icon?: IconName; label: string; shortcut?: string; checked?: boolean; danger?: boolean; onPress?: () => void }) {
  return (
    <GlideSurface
      role="menuitem"
      focusable={!!props.onPress}
      onPress={props.onPress}
      style={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        gap: 9,
        height: 30,
        paddingHorizontal: 8,
        borderRadius: ui().r.sm,
        cursor: props.onPress ? "pointer" : undefined,
      }}
      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
    >
      {props.icon ? <Icon name={props.icon} size={14} tone={props.danger ? "bad" : "muted"} /> : null}
      <T size={12.5} tone={props.danger ? "bad" : "fg"} style={{ flex: 1 }}>{props.label}</T>
      {props.shortcut ? <Kbd>{props.shortcut}</Kbd> : null}
      {props.checked ? <Icon name="check" size={12} tone="accentFg" /> : null}
    </GlideSurface>
  );
}

/* ================================================================ Tooltip */

export type TipPlacement = "top" | "right" | "bottom" | "left";

const TIP_PLACEMENTS: TipPlacement[] = ["top", "right", "bottom", "left"];

export interface TooltipProps {
  label: string;
  kbd?: string;
  placement?: TipPlacement;
  open?: boolean;
  /** Space between the tip and its trigger. */
  offset?: number;
  /** The tip's widest line before it wraps. */
  maxWidth?: number;
  /** The small pointer back to the trigger. */
  arrow?: boolean;
  disabled?: boolean;
  children: JSX.Element;
}

/** A label over its trigger, on any of the four sides, with its shortcut in a chip and an arrow back to the trigger. */
export function Tooltip(props: TooltipProps) {
  const placement = props.placement ?? "top";
  const show = !!props.open && !props.disabled;
  const gap = props.offset ?? 8;
  const lightTip = () => ui().style === "studio" && !ui().dark;

  const place = (): ViewStyle => {
    if (placement === "top") return { bottom: "100%", left: "50%", marginBottom: gap };
    if (placement === "bottom") return { top: "100%", left: "50%", marginTop: gap };
    if (placement === "left") return { right: "100%", top: "50%", marginRight: gap };
    return { left: "100%", top: "50%", marginLeft: gap };
  };
  const shift = (): string => {
    if (placement === "top") return `translate(-50%, ${show ? 0 : 4}px)`;
    if (placement === "bottom") return `translate(-50%, ${show ? 0 : -4}px)`;
    if (placement === "left") return `translate(${show ? 0 : 4}px, -50%)`;
    return `translate(${show ? 0 : -4}px, -50%)`;
  };
  const arrow = (): ViewStyle => {
    if (placement === "top") return { bottom: -3, left: "50%", marginLeft: -3.5 };
    if (placement === "bottom") return { top: -3, left: "50%", marginLeft: -3.5 };
    if (placement === "left") return { right: -3, top: "50%", marginTop: -3.5 };
    return { left: -3, top: "50%", marginTop: -3.5 };
  };

  return (
    <View style={{ position: "relative", display: "flex" }}>
      {props.children}
      <View
        style={[
          {
            position: "absolute",
            ...place(),
            zIndex: 60,
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingVertical: 6,
            paddingHorizontal: 9,
            maxWidth: props.maxWidth ?? 240,
            borderRadius: ui().r.sm,
            backgroundColor: ui().c.tipBg,
            opacity: show ? 1 : 0,
            transform: shift(),
            pointerEvents: "none",
            transitionProperty: "opacity, transform",
            transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
            transitionTimingFunction: ui().motion.ease,
          },
          ui().style === "blueprint" ? undefined : { boxShadow: "0 2px 8px rgba(0,0,0,0.18)" },
        ]}
      >
            <T size={12} color={ui().c.tipFg} style={{ lineHeight: 16 }}>{props.label}</T>
        {props.kbd ? (
          <View style={{ height: 16, minWidth: 16, paddingHorizontal: 4, borderRadius: 3, justifyContent: "center", backgroundColor: lightTip() ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.16)" }}>
            <T size={10} mono color={ui().c.tipFg} style={{ lineHeight: 16 }}>{props.kbd}</T>
          </View>
        ) : null}
        {props.arrow === false ? null : (
          <View style={[{ position: "absolute", width: 7, height: 7, borderRadius: 1.5, backgroundColor: ui().c.tipBg, rotate: 45 }, arrow()]} />
        )}
      </View>
    </View>
  );
}

type ToolbarRow =
  | { kind: "tool"; key: string; icon: IconName; label: string; tip: string; kbd?: string }
  | { kind: "sep"; key: string };

const TOOLBAR: ToolbarRow[] = [
  { kind: "tool", key: "undo", icon: "undo", label: "Undo", tip: "Undo", kbd: "⌘Z" },
  { kind: "tool", key: "comment", icon: "edit", label: "Comment", tip: "Comment", kbd: "C" },
  { kind: "tool", key: "ask", icon: "spark", label: "Ask the agent", tip: "Ask the agent", kbd: "⌘J" },
  { kind: "sep", key: "sep" },
  { kind: "tool", key: "share", icon: "users", label: "Share", tip: "Share with your team" },
];

export function TooltipDemo() {
  const tip = signal<string | null>("ask");
  const placement = signal<TipPlacement>("top");
  let hoverTimer: number | undefined;
  let lastClosed = -Infinity;
  effect(() => () => clearTimeout(hoverTimer));
  const show = (key: string) => {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => tip.set(key), performance.now() - lastClosed < 150 ? 0 : 380);
  };
  const hide = () => {
    clearTimeout(hoverTimer);
    if (tip()) lastClosed = performance.now();
    tip.set(null);
  };
  return (
    <Col gap={16} style={{ width: "100%", maxWidth: 440 }}>
      <View style={{ paddingVertical: 36, alignItems: "center", justifyContent: "center" }}>
        <Panel
          pad={5}
          radius={ui().r.pill}
          style={{
            alignSelf: "center",
            boxShadow: ui().style === "studio"
              ? "0 0 0 1px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.05)"
              : ui().shadow.card,
          }}
        >
          <Row gap={2}>
            <Each of={TOOLBAR} key={(row) => row.key}>
              {(row) => {
                const item = row();
                if (item.kind === "sep") {
                  return <View style={{ width: 1, height: 18, marginHorizontal: 4, backgroundColor: ui().c.line }} />;
                }
                return (
                  <View
                    style={{ display: "flex" }}
                    onMouseEnter={() => show(item.key)}
                    onMouseLeave={hide}
                  >
                    <Tooltip label={item.tip} kbd={item.kbd} placement={placement()} open={tip() === item.key}>
                      <View
                        role="button"
                        accessibilityLabel={item.label}
                        focusable
                        onPress={() => { clearTimeout(hoverTimer); tip.set(item.key); }}
                        onFocus={() => { clearTimeout(hoverTimer); tip.set(item.key); }}
                        onBlur={hide}
                        onKeyDown={(event) => { if (event.key === "Escape") { hide(); } }}
                        style={{
                          width: 32, height: 32, borderRadius: ui().r.pill,
                          alignItems: "center", justifyContent: "center",
                          backgroundColor: tip() === item.key ? ui().c.rowOn : "transparent",
                          cursor: "pointer",
                          transitionProperty: "background-color",
                          transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                          transitionTimingFunction: ui().motion.ease,
                        }}
                        hoverStyle={{ backgroundColor: tip() === item.key ? ui().c.rowOn : ui().c.row }}
                      >
                        <Icon name={item.icon} size={15} tone={tip() === item.key ? "fg" : "muted"} />
                      </View>
                    </Tooltip>
                  </View>
                );
              }}
            </Each>
          </Row>
        </Panel>
      </View>
      <Row gap={6} justify="center" wrap>
        <Each of={TIP_PLACEMENTS}>
          {(side) => (
            <Chip size="sm" active={placement() === side()} onPress={() => placement.set(side())}>
              {side()[0].toUpperCase() + side().slice(1)}
            </Chip>
          )}
        </Each>
      </Row>
      <T size={11.5} tone="muted" align="center">Hover a tool, or press it, and the tip follows the chosen side.</T>
    </Col>
  );
}

/* ================================================================ Search input */

export interface SearchItem {
  label: string;
  source: string;
  icon: IconName;
}

export interface SearchInputProps {
  items?: SearchItem[];
  /** The source groups, in the order they show. Missing sources are appended. */
  sources?: string[];
  recent?: string[];
  placeholder?: string;
  shortcut?: string;
  /** The search text. When given, the box starts there. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onSelect?: (item: SearchItem) => void;
  /** Enter with no row highlighted asks the agent. */
  onSubmit?: (search: string) => void;
  /** The canned agent answer. */
  answer?: string;
  emptyLabel?: string;
  defaultOpen?: boolean;
}

const SEARCH_ITEMS: SearchItem[] = [
  { label: "Pricing audit", source: "Figma", icon: "layers" },
  { label: "Pricing, frame 2", source: "Figma", icon: "grid" },
  { label: "Discount rules", source: "Notion", icon: "file" },
  { label: "Checkout flow", source: "Figma", icon: "layers" },
  { label: "Q3 usage report", source: "Docs", icon: "chart" },
  { label: "Brand guidelines", source: "Notion", icon: "bookmark" },
  { label: "designme.tokens.ts", source: "Repo", icon: "code" },
];

const RECENT = ["pricing", "discount rules", "checkout"];
const SOURCE_ORDER = ["Figma", "Notion", "Docs", "Repo"];

type SearchRow =
  | { kind: "group"; key: string; label: string }
  | { kind: "item"; key: string; item: SearchItem; word: string }
  | { kind: "recent"; key: string; label: string }
  | { kind: "empty"; key: string }
  | { kind: "answer"; key: string; label: string };

function MatchLabel(props: { label: string; word: string; read?: boolean }) {
  const at = props.word ? props.label.toLowerCase().indexOf(props.word.toLowerCase()) : -1;
  if (at < 0) return <T size={13} tone={props.read ? "muted" : "fg"} style={{ flex: 1 }}>{props.label}</T>;
  return (
    <T size={13} tone={props.read ? "muted" : "fg"} style={{ flex: 1 }}>
      {props.label.slice(0, at)}
      <T size={13} weight={500} tone="accentFg">{props.label.slice(at, at + props.word.length)}</T>
      {props.label.slice(at + props.word.length)}
    </T>
  );
}

/** A search box with a recent list, results grouped by source and the matched word marked as you type. */
export function SearchInput(props: SearchInputProps = {}) {
  const items = props.items ?? SEARCH_ITEMS;
  const recent = props.recent ?? RECENT;
  const shortcut = props.shortcut ?? "⌘K";
  const query = signal(props.value ?? props.defaultValue ?? "");
  const answer = signal("");
  const open = signal(props.defaultOpen ?? true);
  const active = signal(-1);
  const setQuery = (value: string) => {
    query.set(value);
    answer.set("");
    active.set(-1);
    props.onChange?.(value);
  };
  const sourceOrder = () => {
    const given = props.sources ?? (props.items ? [] : SOURCE_ORDER);
    return [...new Set([...given, ...items.map((item) => item.source)])];
  };
  let searchKeys: (() => void) | undefined;
  effect(() => () => searchKeys?.());
  const bindKeys = () => {
    searchKeys?.();
    searchKeys = keymap.bind({
      down: () => { open.set(true); move(1); },
      up: () => { open.set(true); move(-1); },
      enter: () => enter(),
      escape: () => {
        if (open()) open.set(false);
        else setQuery("");
      },
    }, { when: "always" });
  };
  const unbindKeys = () => {
    searchKeys?.();
    searchKeys = undefined;
  };
  const ask = () => {
    if (!query().trim()) return;
    props.onSubmit?.(search());
    answer.set(props.answer ?? "The checkout total applies the discount after tax. The CTA lift does not change it.");
  };

  const search = () => query().trim();
  const wordsOf = (text: string) => text.toLowerCase().split(/[^a-z0-9.]+/).filter((word) => word.length > 2);
  const matches = (label: string) => {
    const text = label.toLowerCase();
    const q = search().toLowerCase();
    return !q || text.includes(q) || wordsOf(q).some((word) => text.includes(word));
  };
  const word = () => {
    const q = search().toLowerCase();
    const hit = wordsOf(q).find((w) => items.some((item) => item.label.toLowerCase().includes(w)));
    return hit ?? search();
  };
  const found = () => search() ? items.filter((item) => matches(item.label)) : [];
  const rows = (): SearchRow[] => {
    if (!search()) {
      return [
        { kind: "group", key: "g:recent", label: "Recent" },
        ...recent.map((label): SearchRow => ({ kind: "recent", key: "r:" + label, label })),
      ];
    }
    const out: SearchRow[] = answer() ? [{ kind: "answer", key: "answer", label: answer() }] : [];
    const list = found();
    for (const source of sourceOrder()) {
      const group = list.filter((item) => item.source === source);
      if (!group.length) continue;
      out.push({ kind: "group", key: "g:" + source, label: source });
      for (const item of group) out.push({ kind: "item", key: "i:" + item.label, item, word: word() });
    }
    if (!list.length) out.push({ kind: "empty", key: "empty" });
    return out;
  };
  const selectable = () => rows()
    .map((row, index) => ({ row, index }))
    .filter((entry) => entry.row.kind === "item" || entry.row.kind === "recent");
  const move = (direction: number) => {
    const list = selectable();
    if (!list.length) return;
    const at = list.findIndex((entry) => entry.index === active());
    const next = at < 0
      ? (direction > 0 ? 0 : list.length - 1)
      : (at + direction + list.length) % list.length;
    active.set(list[next].index);
  };
  const choose = (row: SearchRow) => {
    if (row.kind === "recent") {
      setQuery(row.label);
      return;
    }
    if (row.kind === "item") {
      setQuery(row.item.label);
      open.set(false);
      props.onSelect?.(row.item);
    }
  };
  const enter = () => {
    const list = rows();
    const row = list[active()];
    if (row && (row.kind === "item" || row.kind === "recent")) {
      choose(row);
      return;
    }
    ask();
  };
  const rowStyle = (): ViewStyle => ({
    height: 34,
    paddingHorizontal: 8,
    borderRadius: ui().r.sm,
    cursor: "pointer",
    transitionProperty: "background-color",
    transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
    transitionTimingFunction: ui().motion.ease,
  });
  const renderRow = (value: SearchRow, index: number) => {
    if (value.kind === "answer") {
      return (
          <Row gap={8} style={{ paddingHorizontal: 8, paddingVertical: 9, borderBottomWidth: 1, borderColor: ui().c.line }}>
          <Icon name="spark" size={12} tone="accentFg" style={{ marginTop: 2 }} />
          <Each of={[value.label]} key={(label) => label}>
            {(label) => <T size={12.5} tone="fg2" style={{ flex: 1, lineHeight: 17 }}>{label()}</T>}
          </Each>
        </Row>
      );
    }
    if (value.kind === "group") {
      return (
        <Row style={{ paddingHorizontal: 8, paddingTop: 4, paddingBottom: 2, height: 24 }}>
          <T size={11.5} tone="muted">{value.label}</T>
        </Row>
      );
    }
    if (value.kind === "empty") {
      return (
        <Row gap={8} style={{ paddingHorizontal: 8, paddingVertical: 10 }}>
          <T size={11.5} tone="muted" style={{ flex: 1 }}>{props.emptyLabel ?? "No matches. Press Enter to ask the agent."}</T>
        </Row>
      );
    }
    if (value.kind === "recent") {
      return (
        <Row
          role="button"
          focusable={false}
          gap={8}
          onPress={() => choose(value)}
          style={[rowStyle(), active() === index ? { backgroundColor: ui().c.row } : undefined]}
          hoverStyle={{ backgroundColor: ui().c.row }}
        >
          <Icon name="history" size={13} tone="muted" />
          <T size={13} tone="fg2" style={{ flex: 1 }}>{value.label}</T>
          <Kbd>↵</Kbd>
        </Row>
      );
    }
    return (
      <Row
        role="button"
        focusable={false}
        gap={8}
        onPress={() => choose(value)}
        style={[rowStyle(), active() === index ? { backgroundColor: ui().c.row } : undefined]}
        hoverStyle={{ backgroundColor: ui().c.row }}
      >
        <Icon name={value.item.icon} size={13} tone="muted" />
        <MatchLabel label={value.item.label} word={value.word} />
        <T size={12} tone="muted">{value.item.source}</T>
      </Row>
    );
  };

  return (
    <View style={{ width: "100%", maxWidth: 420, position: "relative", minHeight: 260 }}>
      <View
        style={{
          height: 40,
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: 12,
          backgroundColor: ui().c.surface,
          borderRadius: ui().r.field,
          boxShadow: `inset 0 0 0 1px ${ui().c.fieldLine}`,
        }}
        focusWithinStyle={{ boxShadow: `inset 0 0 0 1px ${ui().c.fieldLineStrong}` }}
      >
        <Icon name="search" size={15} tone="muted" />
        <Input
          value={query()}
          onChange={(event) => setQuery(event.value)}
          onFocus={() => { open.set(true); bindKeys(); }}
          onBlur={() => { open.set(false); unbindKeys(); }}
          submitBehavior="submit"
          placeholder={props.placeholder ?? "Search frames, files and docs"}
          accessibilityLabel="Search"
          style={{ flex: 1, fontFamily: ui().sans, fontSize: 13.5, color: ui().c.fg, padding: 0, backgroundColor: "transparent", outlineWidth: 0 }}
        />
        <If
          when={query().length > 0}
          else={<Kbd>{shortcut}</Kbd>}
        >
          <IconButton icon="x" size={22} label="Clear search" focusable={false} onPress={() => setQuery("")} />
        </If>
      </View>

      <If when={open()}>
        <Reveal
          style={{
            position: "absolute",
            top: 46,
            left: 0,
            right: 0,
            zIndex: 40,
            backgroundColor: ui().c.raised,
            borderRadius: ui().r.field,
            boxShadow: ui().shadow.pop,
            padding: 6,
          }}
        >
          <Each of={rows()} key={(row) => row.key}>
            {(row, index) => (
              <Reveal delay={staggerDelay(index())} style={{ width: "100%" }}>
                {renderRow(row(), index())}
              </Reveal>
            )}
          </Each>
          <Row gap={6} style={{ paddingHorizontal: 8, paddingTop: 6, paddingBottom: 2 }}>
            <Kbd>↑↓</Kbd>
            <Each of={[search() ? `${found().length} ${found().length === 1 ? "result" : "results"} · Enter to open` : "Recent · Enter to fill"]} key={(label) => label}>
              {(label) => <T size={11} tone="muted" style={{ flex: 1 }}>{label()}</T>}
            </Each>
            <T size={11} tone="muted" mono>{shortcut}</T>
          </Row>
        </Reveal>
      </If>
    </View>
  );
}

/* ================================================================ Form */

const ROLES = ["Designer", "Engineer", "Product manager", "Researcher"];
const PLANS = [
  { label: "Free", detail: "For trying it out" },
  { label: "Team", detail: "$12 per seat" },
  { label: "Scale", detail: "Talk to us" },
];

function FormLabel(props: { children: string; drafted?: boolean }) {
  return (
    <Row gap={4} style={{ height: 18 }}>
      <T size={12} weight={500} tone="fg2">{props.children}</T>
      {props.drafted ? <Icon name="spark" size={11} tone="accentFg" /> : null}
    </Row>
  );
}

function FormError(props: { children: string }) {
  return <T size={11} tone="bad">{props.children}</T>;
}

export interface FormPlan {
  label: string;
  detail?: string;
}

export interface FormValues {
  name: string;
  workspace: string;
  role: string;
  plan: string;
  notify: boolean;
  terms: boolean;
}

export interface FormProps {
  title?: string;
  roles?: string[];
  plans?: FormPlan[];
  defaultValues?: Partial<FormValues>;
  /** The values the agent fills in when "Draft with agent" is pressed. */
  draftValues?: Partial<FormValues>;
  draftLabel?: string;
  submitLabel?: string;
  successTitle?: string;
  successDescription?: string;
  onDraft?: (values: FormValues) => void;
  onSubmit?: (values: FormValues) => void;
  onReset?: () => void;
}

/** A short project form with inline checks on submit, a draft the agent can fill, and a confirmation in its place. */
export function Form(props: FormProps) {
  const roles = props.roles ?? ROLES;
  const plans = props.plans ?? PLANS;
  const defaults = props.defaultValues ?? {};
  const name = signal(defaults.name ?? "");
  const workspace = signal(defaults.workspace ?? "");
  const role = signal(defaults.role ?? "");
  const plan = signal(defaults.plan ?? "Team");
  const notify = signal(defaults.notify ?? true);
  const terms = signal(defaults.terms ?? false);
  const errors = signal<Record<string, string>>({});
  const message = signal("");
  const done = signal(false);
  const roleOpen = signal(false);
  const drafted = signal<string[]>([]);

  const values = (): FormValues => ({
    name: name(),
    workspace: workspace(),
    role: role(),
    plan: plan(),
    notify: notify(),
    terms: terms(),
  });

  const touch = (key: string) => {
    if (errors()[key]) {
      const next = { ...errors() };
      delete next[key];
      errors.set(next);
    }
    drafted.set(drafted().filter((item) => item !== key));
  };

  const draft = () => {
    const next = props.draftValues ?? { name: "Pricing audit", workspace: "Acme Labs", role: "Designer", plan: "Team" };
    if (next.name !== undefined) name.set(next.name);
    if (next.workspace !== undefined) workspace.set(next.workspace);
    if (next.role !== undefined) role.set(next.role);
    if (next.plan !== undefined) plan.set(next.plan);
    drafted.set(["name", "workspace", "role"].filter((key) => (next as Record<string, unknown>)[key] !== undefined));
    errors.set({});
    message.set("Review what the agent drafted");
    props.onDraft?.(values());
  };

  const submit = () => {
    const found: Record<string, string> = {};
    if (!name().trim()) found.name = "Give the project a name";
    if (!workspace().trim()) found.workspace = "Choose a workspace";
    if (!role()) found.role = "Pick a role";
    if (!terms()) found.terms = "Accept the terms to continue";
    errors.set(found);
    if (Object.keys(found).length) {
      message.set("A few fields need a look");
      return;
    }
    message.set("");
    roleOpen.set(false);
    done.set(true);
    props.onSubmit?.(values());
  };

  const reset = () => {
    name.set(defaults.name ?? "");
    workspace.set(defaults.workspace ?? "");
    role.set(defaults.role ?? "");
    plan.set(defaults.plan ?? "Team");
    notify.set(defaults.notify ?? true);
    terms.set(defaults.terms ?? false);
    errors.set({});
    drafted.set([]);
    message.set("");
    done.set(false);
    props.onReset?.();
  };

  if (done()) {
    return (
      <Reveal style={{ width: "100%", maxWidth: 420 }}>
        <Panel pad={0} style={{ width: "100%" }}>
          <Col gap={6} align="center" style={{ paddingVertical: 34, paddingHorizontal: 20 }}>
            <View style={{ width: 38, height: 38, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: ui().c.okBg }}>
              <Icon name="check" size={19} color={ui().c.okMark} />
            </View>
            <T size={14} weight={500} style={{ paddingTop: 4 }}>{props.successTitle ?? "Project created"}</T>
            <T size={12.5} tone="muted" align="center" style={{ maxWidth: 260, lineHeight: 18 }}>
              {props.successDescription ?? `${workspace()} is ready for ${role().toLowerCase()} work. The agent is gathering references now.`}
            </T>
            <Pill size="sm" variant="line" onPress={reset} style={{ marginTop: 8 }}>Create another</Pill>
          </Col>
        </Panel>
      </Reveal>
    );
  }

  return (
    <Reveal style={{ width: "100%", maxWidth: 420 }}>
      <Panel pad={16} style={{ width: "100%" }}>
        <Col gap={10}>
          <Row gap={8} style={{ minHeight: 28 }}>
            <T size={14} weight={500} style={{ flex: 1 }}>{props.title ?? "New project brief"}</T>
            <Pill size="sm" variant="line" icon="spark" onPress={draft}>{props.draftLabel ?? "Draft with agent"}</Pill>
          </Row>

          <Row gap={10} align="flex-start">
            <Col gap={5} style={{ flex: 1.15 }}>
              <FormLabel drafted={drafted().includes("name")}>Project name</FormLabel>
              <Field
                value={name()}
                onChange={(value) => { name.set(value); touch("name"); }}
                placeholder="Pricing audit"
                icon="file"
                accessibilityLabel="Project name"
                onSubmit={submit}
                style={{ minHeight: 38, boxShadow: errors().name ? `inset 0 0 0 1px ${ui().c.bad}` : fieldEdge() }}
              />
              {errors().name ? <FormError>{errors().name}</FormError> : null}
            </Col>
            <View style={{ flex: 1, position: "relative" }}>
              <Col gap={5}>
                <FormLabel drafted={drafted().includes("role")}>Role</FormLabel>
                <View
                  role="button"
                  focusable
                  accessibilityLabel="Role"
                  accessibilityState={{ expanded: roleOpen() }}
                  onPress={() => roleOpen.set(!roleOpen())}
                  style={{
                    height: 38,
                    paddingHorizontal: 12,
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    borderRadius: ui().r.field,
                    backgroundColor: ui().c.surface,
                    boxShadow: errors().role ? `inset 0 0 0 1px ${ui().c.bad}` : fieldEdge(),
                    cursor: "pointer",
                    transitionProperty: "box-shadow",
                    transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                  }}
                  hoverStyle={{ boxShadow: `inset 0 0 0 1px ${ui().c.fieldLineStrong}` }}
                >
                  <Each of={[role() || "Select a role"]} key={(label) => label}>
                    {(label) => <T size={13} tone={role() ? "fg" : "muted"} style={{ flex: 1 }}>{label()}</T>}
                  </Each>
                  <Icon name="chev-d" size={12} tone="muted" style={{ rotate: roleOpen() ? "180deg" : "0deg", transitionProperty: "transform", transitionDuration: reduceMotion() ? 0 : ui().motion.fast }} />
                </View>
                {errors().role ? <FormError>{errors().role}</FormError> : null}
              </Col>
              <If when={roleOpen()}>
                <Popover top={64} left={0} right={0}>
                  <Reveal style={{ width: "100%" }}>
                    <Each of={roles}>
                      {(option) => (
                        <MenuRow
                          label={option()}
                          checked={role() === option()}
                          onPress={() => {
                            role.set(option());
                            roleOpen.set(false);
                            touch("role");
                          }}
                        />
                      )}
                    </Each>
                  </Reveal>
                </Popover>
              </If>
            </View>
          </Row>

          <Col gap={5}>
            <FormLabel drafted={drafted().includes("workspace")}>Workspace</FormLabel>
            <Field
              value={workspace()}
              onChange={(value) => { workspace.set(value); touch("workspace"); }}
              placeholder="Where the agent should work"
              icon="layers"
              accessibilityLabel="Workspace"
              onSubmit={submit}
              style={{ minHeight: 38, boxShadow: errors().workspace ? `inset 0 0 0 1px ${ui().c.bad}` : fieldEdge() }}
            />
            {errors().workspace ? <FormError>{errors().workspace}</FormError> : null}
          </Col>

          <Col gap={5}>
            <Row gap={6}>
              <T size={12} weight={500} tone="fg2" style={{ flex: 1 }}>Plan</T>
              <Each of={[plan()]} key={(label) => label}>
                {(label) => <Tag tone="b">{label()}</Tag>}
              </Each>
            </Row>
            <Row gap={6}>
              <Each of={plans}>
                {(option) => (
                  <View
                    role="radio"
                    accessibilityLabel={option().label}
                    accessibilityState={{ checked: plan() === option().label }}
                    focusable
                    onPress={() => plan.set(option().label)}
                    style={{
                      flex: 1,
                      paddingVertical: 8,
                      paddingHorizontal: 8,
                      borderRadius: ui().r.sm,
                      backgroundColor: plan() === option().label ? ui().c.sel : ui().c.surface,
                      boxShadow: plan() === option().label ? `inset 0 0 0 1px ${ui().c.accentMark}` : hair(),
                      cursor: "pointer",
                      transitionProperty: "background-color, box-shadow",
                      transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                      transitionTimingFunction: ui().motion.ease,
                    }}
                    hoverStyle={{ backgroundColor: plan() === option().label ? ui().c.sel : ui().c.wash }}
                  >
                    <Row gap={6}>
                      <View style={{ width: 13, height: 13, borderRadius: 999, borderWidth: 1.5, borderColor: plan() === option().label ? ui().c.accentMark : ui().c.fieldLine, alignItems: "center", justifyContent: "center" }}>
                        {plan() === option().label ? <View style={{ width: 5, height: 5, borderRadius: 999, backgroundColor: ui().c.accentMark }} /> : null}
                      </View>
                      <T size={12.5} weight={plan() === option().label ? 500 : 400}>{option().label}</T>
                    </Row>
                    {option().detail ? <T size={10.5} tone="muted" style={{ marginTop: 2, marginLeft: 19 }}>{option().detail}</T> : null}
                  </View>
                )}
              </Each>
            </Row>
          </Col>

          <Row gap={8} style={{ minHeight: 24 }}>
            <Icon name="bell" size={13} tone="muted" />
            <T size={12.5} tone="fg2" style={{ flex: 1 }}>Email me when the agent finishes</T>
            <Switch checked={notify()} onChange={notify.set} label="Email me when the agent finishes" />
          </Row>

          <Col gap={4}>
            <Row gap={8} style={{ alignItems: "flex-start" }}>
              <Checkbox
                checked={terms()}
                onChange={(value) => { terms.set(value); touch("terms"); }}
                label="Accept the workspace terms"
                style={{ marginTop: 2 }}
              />
              <T size={11.5} tone="fg2" style={{ flex: 1, lineHeight: 16 }}>
                I agree to the workspace terms and to the agent reading files in this workspace.
              </T>
            </Row>
            {errors().terms ? <FormError>{errors().terms}</FormError> : null}
          </Col>

          <Row gap={8} style={{ paddingTop: 11, borderTopWidth: 1, borderColor: ui().c.line }}>
            <Each of={[message() || "Every field is checked before the brief is made."]} key={(label) => label}>
              {(label) => (
                <T size={11.5} tone={errors().name || errors().workspace || errors().role || errors().terms ? "bad" : "muted"} style={{ flex: 1 }}>
                  {label()}
                </T>
              )}
            </Each>
            <Pill variant="primary" onPress={submit}>{props.submitLabel ?? "Create project"}</Pill>
          </Row>
        </Col>
      </Panel>
    </Reveal>
  );
}

/* ================================================================ Banner */

export type BannerTone = "info" | "warning" | "neutral";

export interface BannerAction {
  label: string;
  onPress: () => void;
}

export interface BannerProps {
  tone?: BannerTone;
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: IconName;
  action?: BannerAction;
  secondary?: BannerAction;
  inline?: boolean;
  dismissLabel?: string;
  onDismiss?: () => void;
}

/** An announcement on a tint of its tone, with an icon, one action, a dismiss and a lighter inline form. */
export function Banner(props: BannerProps) {
  const tone = props.tone ?? "info";
  const tint = () => tone === "warning" ? ui().c.warnBg : tone === "neutral" ? ui().c.chip : ui().c.accentBg;
  const mark = () => tone === "warning" ? ui().c.warnMark : tone === "neutral" ? ui().c.fg2 : ui().c.accentFg;
  const icon = props.icon ?? (tone === "warning" ? "alert" : "spark");

  if (props.inline) {
    return (
      <Reveal style={{ width: "100%" }}>
        <Row
          gap={10}
          style={{
            width: "100%",
            minHeight: 52,
            paddingVertical: 9,
            paddingLeft: 12,
            paddingRight: 8,
            borderRadius: ui().r.card,
            backgroundColor: ui().c.surface,
            boxShadow: hair(),
          }}
        >
          <Icon name={icon} size={15} color={mark()} />
          <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
            <T size={12.5} weight={500}>{props.title}</T>
            {props.description ? <T size={11.5} tone="muted" style={{ lineHeight: 15 }}>{props.description}</T> : null}
          </Col>
          {props.action ? (
            <View
              role="button"
              focusable
              onPress={props.action.onPress}
              style={{ paddingHorizontal: 6, paddingVertical: 4, cursor: "pointer" }}
            >
              <T size={12} weight={500} color={mark()} style={{ textDecorationLine: "underline", textDecorationColor: mark(), textUnderlineOffset: 3 }}>
                {props.action.label}
              </T>
            </View>
          ) : null}
          {props.onDismiss ? <IconButton icon="x" size={22} label={props.dismissLabel ?? "Dismiss"} onPress={props.onDismiss} /> : null}
        </Row>
      </Reveal>
    );
  }

  return (
    <Reveal style={{ width: "100%" }}>
    <View
      style={{
        width: "100%",
        position: "relative",
        padding: 18,
        paddingRight: 42,
        borderRadius: ui().r.card,
        backgroundColor: tint(),
        boxShadow: ui().style === "blueprint" ? hair() : undefined,
        overflow: "hidden",
      }}
    >
      <Row gap={12} align="flex-start">
        <View style={{ width: 30, height: 30, borderRadius: ui().square ? 0 : 8, alignItems: "center", justifyContent: "center", backgroundColor: ui().c.surface, boxShadow: ui().shadow.softRing }}>
          <Icon name={icon} size={16} color={mark()} />
        </View>
        <Col gap={3} style={{ flex: 1, minWidth: 0 }}>
          {props.eyebrow ? (
            <T size={10.5} weight={500} caps color={mark()} style={{ letterSpacing: ui().square ? 0.8 : 0.5 }}>{props.eyebrow}</T>
          ) : null}
          <T size={14} weight={500}>{props.title}</T>
          {props.description ? <T size={13} tone="fg2" style={{ lineHeight: 19 }}>{props.description}</T> : null}
          {props.action || props.secondary ? (
            <Row gap={14} style={{ paddingTop: 9 }}>
              {props.action ? (
                <Pill
                  size="sm"
                  variant={tone === "warning" ? "warn" : tone === "neutral" ? "line" : "primary"}
                  onPress={props.action.onPress}
                >
                  {props.action.label}
                </Pill>
              ) : null}
              {props.secondary ? (
                <View role="button" focusable onPress={props.secondary.onPress} style={{ height: 28, justifyContent: "center", cursor: "pointer" }}>
                  <T size={12.5} weight={500} style={{ textDecorationLine: "underline", textUnderlineOffset: 3, textDecorationColor: ui().c.muted }}>
                    {props.secondary.label}
                  </T>
                </View>
              ) : null}
            </Row>
          ) : null}
        </Col>
      </Row>
      {props.onDismiss ? (
        <IconButton icon="x" size={28} label={props.dismissLabel ?? "Dismiss"} onPress={props.onDismiss} style={{ position: "absolute", top: 9, right: 9 }} />
      ) : null}
    </View>
    </Reveal>
  );
}

function DismissedLine(props: { label: string; onUndo: () => void }) {
  return (
    <Reveal style={{ width: "100%" }}>
      <Row
        gap={8}
        style={{ height: 34, paddingHorizontal: 12, borderRadius: ui().r.card, backgroundColor: ui().c.wash, boxShadow: hair() }}
      >
        <Icon name="info" size={13} tone="muted" />
        <T size={12} tone="muted" style={{ flex: 1 }}>{props.label}</T>
        <View role="button" focusable onPress={props.onUndo} style={{ cursor: "pointer", paddingHorizontal: 4 }}>
          <T size={12} weight={500} tone="accentFg">Undo</T>
        </View>
      </Row>
    </Reveal>
  );
}

export function BannerDemo() {
  const info = signal(true);
  const warning = signal(true);
  const memory = signal(false);
  const schedule = signal(false);
  return (
    <Col gap={12} style={{ width: "100%", maxWidth: 440 }}>
      {info() ? (
        <Banner
          eyebrow={memory() ? "ON" : "NEW"}
          title="Memory that carries across threads"
          description={memory()
            ? "Memory is on for Acme Labs. The agent keeps what it learned here, thread after thread."
            : "The agent remembers what it learned here, in every thread that follows."}
          icon="spark"
          action={{ label: memory() ? "Memory on" : "Turn on memory", onPress: () => memory.set(true) }}
          secondary={{ label: "See how it works", onPress: () => memory.set(!memory()) }}
          onDismiss={() => info.set(false)}
        />
      ) : (
        <DismissedLine label="Announcement dismissed" onUndo={() => info.set(true)} />
      )}

      {warning() ? (
        <Banner
          inline
          tone="warning"
          title="Scheduled maintenance"
          description={schedule()
            ? "Oct 27, 02:00–04:00 UTC. Editing pauses; comments and search stay open."
            : "Designme is read-only for two hours on Oct 27."}
          action={{ label: schedule() ? "Hide schedule" : "View schedule", onPress: () => schedule.set(!schedule()) }}
          onDismiss={() => warning.set(false)}
        />
      ) : (
        <DismissedLine label="Heads-up dismissed" onUndo={() => warning.set(true)} />
      )}
    </Col>
  );
}

/* ================================================================ Comments */

export type AvatarTone = "b" | "l" | "r" | "k" | "m" | "t" | "y" | "p";

export interface ThreadEntry {
  id: string;
  name: string;
  initials?: string;
  color?: AvatarTone;
  agent?: boolean;
  time: string;
  text: string;
  agrees: number;
  mine: boolean;
  resolution?: string;
}

export interface CommentsPerson {
  name: string;
  initials?: string;
  color?: AvatarTone;
}

export interface CommentsProps {
  title?: string;
  pin?: string | number;
  /** The first entry starts the thread; each later one is a reply. */
  thread?: ThreadEntry[];
  /** The person who writes new replies and resolves the thread. */
  currentUser?: CommentsPerson;
  agentName?: string;
  agentReply?: string;
  placeholder?: string;
  defaultResolved?: boolean;
  resolvedBy?: string;
  onReply?: (entry: ThreadEntry) => void;
  onReact?: (entry: ThreadEntry) => void;
  onResolve?: (resolved: boolean) => void;
}

const THREAD: ThreadEntry[] = [
  {
    id: "c1",
    name: "Maya Kim",
    initials: "MK",
    color: "l",
    time: "2h",
    text: "The primary CTA sits 8px too low on mobile. Can we lift it to the 24px rhythm?",
    agrees: 3,
    mine: false,
  },
  {
    id: "c2",
    name: "Design agent",
    agent: true,
    time: "1h",
    text: "Lifted it 8px and kept the ripple. Applied to all three frames.",
    agrees: 2,
    mine: false,
    resolution: "Applied to 3 frames",
  },
  {
    id: "c3",
    name: "Tom Becker",
    initials: "TB",
    color: "m",
    time: "12m",
    text: "The pricing card still looks tight at 320. Worth a second pass after this.",
    agrees: 1,
    mine: false,
  },
];

function AgentMark(props: { size?: number }) {
  const size = props.size ?? 24;
  return (
    <View style={{ width: size, height: size, borderRadius: 999, alignItems: "center", justifyContent: "center", backgroundColor: ui().c.accentBg, flexShrink: 0 }}>
      <Icon name="spark" size={Math.round(size * 0.52)} color={ui().c.accentFg} />
    </View>
  );
}

function Reaction(props: { count: number; mine: boolean; onPress: () => void }) {
  return (
    <Row
      role="button"
      focusable
      accessibilityLabel={`Agree, ${props.count} ${props.count === 1 ? "person" : "people"}`}
      accessibilityState={{ pressed: props.mine }}
      gap={4}
      onPress={props.onPress}
      style={{
        height: 22,
        paddingHorizontal: 8,
        borderRadius: ui().r.pill,
        backgroundColor: props.mine ? ui().c.accentBg : ui().c.surface,
        boxShadow: props.mine ? `inset 0 0 0 1px ${ui().c.accentMark}` : hair(),
        cursor: "pointer",
        transitionProperty: "background-color, box-shadow",
        transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
        transitionTimingFunction: ui().motion.ease,
      }}
      hoverStyle={{ backgroundColor: props.mine ? ui().c.accentBg : ui().c.row }}
    >
      <Icon name="up-thumb" size={11} tone={props.mine ? "accentFg" : "muted"} />
      <T size={11.5} tone={props.mine ? "accentFg" : "fg2"}>{props.count}</T>
    </Row>
  );
}

function ThreadComment(props: { entry: ThreadEntry; onReact: () => void; branch?: boolean }) {
  const entry = props.entry;
  const count = entry.agrees + (entry.mine ? 1 : 0);
  return (
    <View style={{ position: "relative" }}>
      {props.branch ? (
        <View
          style={{
            pointerEvents: "none",
            position: "absolute",
            left: -24,
            top: -14,
            width: 24,
            height: 26,
            borderLeftWidth: 1.5,
            borderBottomWidth: 1.5,
            borderBottomLeftRadius: 10,
            borderColor: ui().c.line,
          }}
        />
      ) : null}
      <GlideSurface
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "flex-start",
          gap: 12,
          paddingVertical: 4,
          paddingHorizontal: 4,
          marginHorizontal: -4,
          borderRadius: ui().r.inner,
        }}
      >
        {entry.agent ? <AgentMark /> : <Avatar initials={entry.initials ?? ""} size={24} color={entry.color} style={{ boxShadow: `0 0 0 2px ${ui().c.surface}` }} />}
        <Col gap={3} style={{ flex: 1, minWidth: 0 }}>
          <Row gap={8} style={{ minHeight: 24 }}>
            <T size={13} weight={500}>{entry.name}</T>
            <T size={11.5} tone="muted">{entry.time}</T>
            {entry.agent ? <T size={9.5} tone="accentFg" weight={500} caps style={{ letterSpacing: 0.6 }}>Agent</T> : null}
          </Row>
          <T size={13} style={{ lineHeight: 19 }}>{entry.text}</T>
          {entry.resolution ? (
            <Row gap={5} style={{ paddingTop: 2 }}>
              <Icon name="check" size={11} color={ui().c.okMark} />
              <T size={11.5} tone="fg2">{entry.resolution}</T>
            </Row>
          ) : null}
          {count > 0 ? (
            <Row style={{ paddingTop: 4 }}>
              <Reaction count={count} mine={entry.mine} onPress={props.onReact} />
            </Row>
          ) : null}
        </Col>
      </GlideSurface>
    </View>
  );
}

/** A thread pinned to a design, with a reply field that can call the agent in, agree counts, and a resolve that folds the field away. */
export function Comments(props: CommentsProps = {}) {
  const user = props.currentUser ?? { name: "Maya Kim", initials: "MK", color: "l" as AvatarTone };
  const agentName = props.agentName ?? "Design agent";
  const comments = signal<ThreadEntry[]>(props.thread ?? THREAD);
  const draft = signal("");
  const resolved = signal(props.defaultResolved ?? false);
  const pending = signal(false);
  const sent = signal(0);
  let next = 0;
  const makeId = () => "r" + ++next;

  const agree = (id: string) => {
    let changed: ThreadEntry | undefined;
    comments.set(comments().map((entry) => {
      if (entry.id !== id) return entry;
      changed = { ...entry, mine: !entry.mine };
      return changed;
    }));
    if (changed) props.onReact?.(changed);
  };

  const send = () => {
    const text = draft().trim();
    if (!text || resolved()) return;
    const entry: ThreadEntry = {
      id: makeId(),
      name: user.name,
      initials: user.initials ?? user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
      color: user.color ?? "l",
      time: "now",
      text,
      agrees: 0,
      mine: false,
    };
    comments.set([...comments(), entry]);
    draft.set("");
    sent.update((n) => n + 1);
    props.onReply?.(entry);
    if (/@agent/i.test(text)) pending.set(true);
  };

  effect(() => {
    if (!sent()) return;
    const id = setTimeout(() => sent.set(0), 1400);
    return () => clearTimeout(id);
  });

  effect(() => {
    if (!pending()) return;
    const id = setTimeout(() => {
      pending.set(false);
      if (resolved()) return;
      comments.set([...comments(), {
        id: makeId(),
        name: agentName,
        agent: true,
        time: "now",
        text: props.agentReply ?? "On it. I'll check the pricing card at 320 and send a frame when the padding settles.",
        agrees: 0,
        mine: false,
      }]);
    }, reduceMotion() ? 160 : 1200);
    return () => clearTimeout(id);
  });

  const head = () => comments()[0];
  const resolve = (next: boolean) => {
    resolved.set(next);
    if (next) pending.set(false);
    props.onResolve?.(next);
  };
  const replies = () => comments().slice(1);
  const ready = () => draft().trim().length > 0;

  return (
    <Reveal style={{ width: "100%", maxWidth: 420 }}>
      <Panel pad={16} style={{ width: "100%" }}>
        <Row gap={10} style={{ paddingBottom: 12, borderBottomWidth: 1, borderColor: ui().c.line }}>
          <View
            style={{
              width: 20, height: 20, borderRadius: 999, borderBottomLeftRadius: 4,
              alignItems: "center", justifyContent: "center",
              backgroundColor: resolved() ? ui().c.ok : ui().c.accent,
              transitionProperty: "background-color",
              transitionDuration: reduceMotion() ? 0 : ui().motion.base,
            }}
          >
            <T size={10.5} weight={500} color={resolved() ? ui().c.surface : ui().c.onAccent} style={{ lineHeight: 20 }}>{props.pin ?? 1}</T>
          </View>
          <T size={13.5} weight={500} style={{ flex: 1 }}>{props.title ?? "Pricing, frame 2"}</T>
          {resolved() ? <Tag tone="ok">Resolved</Tag> : null}
          <IconButton
            icon={resolved() ? "undo" : "check"}
            size={28}
            label={resolved() ? "Reopen thread" : "Resolve thread"}
            onPress={() => resolve(!resolved())}
            style={{ marginRight: -4 }}
          />
        </Row>

        <Col gap={14} style={{ paddingTop: 12 }}>
          {head() ? <ThreadComment entry={head()} onReact={() => agree(head().id)} /> : null}

          <View style={{ position: "relative", marginLeft: 12, paddingLeft: 24 }}>
            <View style={{ position: "absolute", left: 0, top: -16, bottom: 12, borderLeftWidth: 1.5, borderColor: ui().c.line }} />
            <Col gap={14}>
              <Each of={replies()} key={(entry) => entry.id}>
                {(entry, index) => (
                  <Reveal delay={staggerDelay(index())} style={{ width: "100%" }}>
                    <ThreadComment entry={entry()} branch onReact={() => agree(entry().id)} />
                  </Reveal>
                )}
              </Each>
              {pending() ? (
                <Row gap={12}>
                  <AgentMark />
                  <Row gap={7} style={{ height: 24 }}>
                    <Spinner size={11} color={ui().c.accentMark} />
                    <Shimmer>Thinking about the pricing card</Shimmer>
                  </Row>
                </Row>
              ) : null}
            </Col>
          </View>

          <View style={{ display: "grid", width: "100%" }}>
          <Fold open={!resolved()} style={{ gridColumn: 1, gridRow: 1, pointerEvents: resolved() ? "none" : "auto" }}>
            <Row gap={8} style={{ paddingTop: 12, borderTopWidth: 1, borderColor: ui().c.line }}>
              <Field
                value={draft()}
                onChange={draft.set}
                placeholder={props.placeholder ?? "Reply, or @agent to ask"}
                accessibilityLabel="Reply"
                onSubmit={send}
                style={{ flex: 1, minHeight: 38 }}
              />
              <If when={sent() > 0}>
                <Each of={[sent()]} key={(count) => count}>
                  {() => <SwapFeedback label="Sent" />}
                </Each>
              </If>
              <View
                role="button"
                accessibilityLabel="Send reply"
                focusable={ready()}
                onPress={send}
                style={{
                  width: 36, height: 36, borderRadius: 999,
                  alignItems: "center", justifyContent: "center",
                  backgroundColor: ready() ? ui().c.accent : ui().c.disFill,
                  boxShadow: ready() ? undefined : hair(),
                  cursor: ready() ? "pointer" : "not-allowed",
                  transitionProperty: "background-color",
                  transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={ready() ? { backgroundColor: ui().c.accent2 } : undefined}
              >
                <Icon name={sent() > 0 ? "check" : "up"} size={14} color={ready() ? ui().c.onAccent : ui().c.dis} />
              </View>
            </Row>
          </Fold>

          <Fold open={resolved()} style={{ gridColumn: 1, gridRow: 1, pointerEvents: resolved() ? "auto" : "none" }}>
            <Row gap={8} style={{ paddingTop: 12, borderTopWidth: 1, borderColor: ui().c.line }}>
              <Icon name="ok" size={13} color={ui().c.okMark} />
              <T size={12} tone="fg2" style={{ flex: 1 }}>Resolved by {props.resolvedBy ?? user.name}</T>
              <View role="button" focusable onPress={() => resolve(false)} style={{ cursor: "pointer", paddingHorizontal: 4 }}>
                <T size={12} weight={500} tone="accentFg">Reopen</T>
              </View>
            </Row>
          </Fold>
          </View>
        </Col>
      </Panel>
    </Reveal>
  );
}

/* ================================================================ Notifications */

export interface NotificationItem {
  id: string;
  kind: "agent" | "mention";
  subject: string;
  rest: string;
  time: string;
  icon?: IconName;
  tone?: "ok" | "warn" | "bad" | "accent" | "neutral";
  avatar?: { initials: string; color: AvatarTone };
  read: boolean;
}

const INBOX: NotificationItem[] = [
  {
    id: "n1",
    kind: "agent",
    subject: "Pricing audit",
    rest: "finished with 2 notes",
    time: "4 min ago",
    icon: "ok",
    tone: "ok",
    read: false,
  },
  {
    id: "n2",
    kind: "mention",
    subject: "Maya Kim",
    rest: "mentioned you in Pricing, frame 2",
    time: "12 min ago",
    avatar: { initials: "MK", color: "l" },
    read: false,
  },
  {
    id: "n3",
    kind: "agent",
    subject: "Run paused",
    rest: "at the monthly cap",
    time: "1 h ago",
    icon: "alert",
    tone: "warn",
    read: true,
  },
  {
    id: "n4",
    kind: "mention",
    subject: "Tom Becker",
    rest: "replied in Checkout flow",
    time: "2 h ago",
    avatar: { initials: "TB", color: "m" },
    read: true,
  },
];

const INBOX_FILTERS = [
  { value: "all", label: "All" },
  { value: "agent", label: "Agent" },
  { value: "mention", label: "Mentions" },
];

function notificationTint(tone: NotificationItem["tone"]): { bg: string; fg: string } {
  if (tone === "ok") return { bg: ui().c.okBg, fg: ui().c.okMark };
  if (tone === "warn") return { bg: ui().c.warnBg, fg: ui().c.warn };
  if (tone === "bad") return { bg: ui().c.badBg, fg: ui().c.bad };
  if (tone === "accent") return { bg: ui().c.accentBg, fg: ui().c.accentFg };
  return { bg: ui().c.chip, fg: ui().c.fg2 };
}

export interface NotificationsFilter {
  value: string;
  label: string;
}

export interface NotificationsProps {
  title?: string;
  items?: NotificationItem[];
  defaultItems?: NotificationItem[];
  filters?: NotificationsFilter[];
  filter?: string;
  defaultFilter?: string;
  onFilterChange?: (filter: string) => void;
  onItemsChange?: (items: NotificationItem[]) => void;
  onOpen?: (item: NotificationItem) => void;
  markAllLabel?: string;
  markUnreadLabel?: string;
  emptyLabel?: string;
  emptyDetail?: string;
}

/** An inbox where agent updates and mentions share a list, with unread dots, filters and Mark all read. */
export function Notifications(props: NotificationsProps) {
  const list = signal<NotificationItem[]>(props.items ?? props.defaultItems ?? INBOX);
  const filter = signal(props.filter ?? props.defaultFilter ?? "all");
  const filters = props.filters ?? INBOX_FILTERS;
  const unread = () => list().filter((item) => !item.read).length;
  const shown = () => list().filter((item) => filter() === "all" || item.kind === filter());

  const setRead = (id: string, read: boolean) => {
    let opened: NotificationItem | undefined;
    const next = list().map((item) => {
      if (item.id !== id) return item;
      opened = { ...item, read };
      return opened;
    });
    list.set(next);
    props.onItemsChange?.(next);
    if (read && opened) props.onOpen?.(opened);
  };
  const markAll = () => {
    const next = list().map((item) => item.read ? item : { ...item, read: true });
    list.set(next);
    props.onItemsChange?.(next);
  };
  const pickFilter = (value: string) => {
    filter.set(value);
    props.onFilterChange?.(value);
  };

  return (
    <Reveal style={{ width: "100%", maxWidth: 420 }}>
      <Panel pad={16} style={{ width: "100%" }}>
        <Row gap={10} style={{ paddingBottom: 10 }}>
          <View style={{ width: 30, height: 30, borderRadius: ui().square ? 0 : 9, alignItems: "center", justifyContent: "center", backgroundColor: ui().c.chip }}>
            <Icon name="bell" size={15} tone="fg2" />
          </View>
          <T size={14} weight={500}>{props.title ?? "Inbox"}</T>
          <Each of={unread() > 0 ? [String(unread())] : []} key={(value) => value}>
            {(value) => <Badge tone="accent">{value()}</Badge>}
          </Each>
          <View style={{ flex: 1 }} />
          <View
            role="button"
            focusable
            onPress={markAll}
            style={{ height: 26, paddingHorizontal: 8, justifyContent: "center", borderRadius: ui().r.sm, cursor: "pointer" }}
            hoverStyle={{ backgroundColor: ui().c.row }}
            focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
          >
            <T size={12} weight={500} tone={unread() ? "accentFg" : "muted"}>{props.markAllLabel ?? "Mark all read"}</T>
          </View>
        </Row>

        <Row style={{ marginHorizontal: -16, paddingHorizontal: 6, borderBottomWidth: 1, borderColor: ui().c.line }}>
          <Each of={filters} key={(item) => item.value}>
            {(item) => (
              <View
                role="tab"
                focusable
                accessibilityState={{ selected: filter() === item().value }}
                onPress={() => pickFilter(item().value)}
                style={{ height: 34, paddingHorizontal: 10, justifyContent: "center", position: "relative", cursor: "pointer" }}
                hoverStyle={{ backgroundColor: ui().c.wash }}
                focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: -2 }}
              >
                <T size={12.5} tone={filter() === item().value ? "fg" : "muted"}>{item().label}</T>
                {filter() === item().value ? (
                  <View style={{ position: "absolute", left: 8, right: 8, bottom: -1, height: 2, borderRadius: 1, backgroundColor: ui().c.accentMark }} />
                ) : null}
              </View>
            )}
          </Each>
        </Row>

        <Col gap={0} style={{ marginHorizontal: -8, paddingTop: 6 }}>
          <Each of={shown()} key={(item) => `${filter()}:${item.id}`}>
            {(item, index) => {
              const tint = notificationTint(item().tone);
              return (
                <Reveal delay={staggerDelay(index())} style={{ width: "100%" }}>
                <GlideSurface
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    padding: 8,
                    borderRadius: ui().r.inner,
                  }}
                >
                  <View
                    role="button"
                    focusable
                    accessibilityLabel={`${item().subject} ${item().rest}`}
                    onPress={() => setRead(item().id, true)}
                    style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "row", alignItems: "center", gap: 10, cursor: "pointer" }}
                    focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: -2 }}
                  >
                    {item().avatar ? (
                      <Avatar initials={item().avatar!.initials} size={30} color={item().avatar!.color} />
                    ) : (
                      <View style={{ width: 30, height: 30, borderRadius: ui().square ? 0 : 9, alignItems: "center", justifyContent: "center", backgroundColor: tint.bg, flexShrink: 0 }}>
                        <Icon name={item().icon ?? "bell"} size={15} color={tint.fg} />
                      </View>
                    )}
                    <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
                      <T size={13} tone={item().read ? "muted" : "fg2"} style={{ lineHeight: 18 }}>
                        <T size={13} weight={500} tone={item().read ? "muted" : "fg"}>{item().subject}</T>
                        {" "}{item().rest}
                      </T>
                      <T size={11.5} tone="muted">{item().time}</T>
                    </Col>
                  </View>
                  <View style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}>
                    {item().read ? (
                      <View
                        role="button"
                        focusable
                        accessibilityLabel={props.markUnreadLabel ?? "Mark as unread"}
                        onPress={() => setRead(item().id, false)}
                        style={{ width: 22, height: 22, borderRadius: 999, alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                        hoverStyle={{ backgroundColor: ui().c.chip }}
                      >
                        <Dot size={7} color={ui().c.muted} style={{ boxShadow: `inset 0 0 0 1.5px ${ui().c.muted}`, backgroundColor: "transparent" }} />
                      </View>
                    ) : (
                      <Dot size={7} color={ui().c.accentMark} />
                    )}
                  </View>
                </GlideSurface>
                </Reveal>
              );
            }}
          </Each>
          {shown().length === 0 ? (
            <Col gap={4} align="center" style={{ paddingVertical: 26 }}>
              <Icon name="bell" size={18} tone="faint" />
              <T size={13} weight={500}>{props.emptyLabel ?? "Nothing here yet"}</T>
              <T size={11.5} tone="muted">{props.emptyDetail ?? "New updates and mentions show up here."}</T>
            </Col>
          ) : null}
        </Col>
      </Panel>
    </Reveal>
  );
}

/* ================================================================ Profile menu */

export type ProfileMenuTint = AvatarTone;
export type ProfileMenuTheme = "system" | "light" | "dark";

export interface ProfileMenuUser {
  name: string;
  email?: string;
  initials?: string;
  color?: AvatarTone;
}

export interface ProfileMenuAccount {
  name: string;
  /** The quiet line under the account name in the bar. */
  context?: string;
  initial?: string;
  tint?: ProfileMenuTint;
}

export interface ProfileMenuItem {
  key?: string;
  icon?: IconName;
  label: string;
  shortcut?: string;
  checked?: boolean;
  danger?: boolean;
  /** Keeps the menu open after the row is picked, for a row that opens a subview. */
  keepOpen?: boolean;
  onPress?: () => void;
}

export interface ProfileMenuShortcut {
  keys: string[];
  label: string;
}

export interface ProfileMenuStatus {
  label: string;
  color?: string;
  tone?: "ok" | "accent" | "warn";
}

export interface ProfileMenuProps {
  user?: ProfileMenuUser;
  account?: ProfileMenuAccount;
  /** The rows between the status and Sign out. */
  items?: ProfileMenuItem[];
  theme?: ProfileMenuTheme;
  defaultTheme?: ProfileMenuTheme;
  onThemeChange?: (theme: ProfileMenuTheme) => void;
  themeLabel?: string;
  shortcuts?: ProfileMenuShortcut[];
  shortcutsLabel?: string;
  shortcutsNote?: string;
  statuses?: ProfileMenuStatus[];
  defaultStatus?: number;
  onStatusChange?: (status: ProfileMenuStatus, index: number) => void;
  signedIn?: boolean;
  defaultSignedIn?: boolean;
  onSignedInChange?: (signedIn: boolean) => void;
  onSignOut?: () => void;
  onItemPress?: (item: ProfileMenuItem) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  signOutLabel?: string;
}

const SHORTCUT_ROWS: ProfileMenuShortcut[] = [
  { keys: ["⌘", "K"], label: "Command palette" },
  { keys: ["⌘", "J"], label: "Ask the agent" },
  { keys: ["["], label: "Toggle the sidebar" },
  { keys: ["?"], label: "This menu" },
];

const THEME_OPTIONS: { value: ProfileMenuTheme; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

/** The account menu behind an avatar: who is signed in, their status, theme, account rows, shortcuts and sign out. */
export function ProfileMenu(props: ProfileMenuProps = {}) {
  const user = props.user ?? { name: "Maya Kim", email: "maya@acme.dev", initials: "MK", color: "l" as AvatarTone };
  const account = props.account ?? { name: "Acme Labs", context: "Pricing, frame 2", initial: "A", tint: "b" as AvatarTone };
  const initials = user.initials ?? user.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const open = signal(props.open ?? props.defaultOpen ?? false);
  const signedIn = signal(props.signedIn ?? props.defaultSignedIn ?? true);
  const view = signal<"menu" | "keys">("menu");
  const status = signal(props.defaultStatus ?? 0);
  const theme = signal<ProfileMenuTheme>(props.theme ?? props.defaultTheme ?? "system");
  const note = signal("");
  const statuses = (): ProfileMenuStatus[] => props.statuses ?? [
    { label: "Available", tone: "ok" },
    { label: "Focused", tone: "accent" },
    { label: "In a meeting", tone: "warn" },
  ];
  const themeIndex = () => Math.max(0, THEME_OPTIONS.findIndex((option) => option.value === theme()));
  const tintColor = (tone?: AvatarTone) => {
    const c = ui().c;
    if (tone === "l") return c.pl;
    if (tone === "r") return c.pr;
    if (tone === "k") return c.pk;
    if (tone === "m") return c.pm;
    if (tone === "t") return c.pt;
    if (tone === "y") return c.py;
    if (tone === "p") return c.pp;
    return c.pb;
  };
  const statusColor = (value: ProfileMenuStatus) => value.color ?? (value.tone === "accent" ? ui().c.accentMark : value.tone === "warn" ? ui().c.warnMark : ui().c.okMark);
  const currentStatus = () => statuses()[status() % Math.max(1, statuses().length)];
  const setOpen = (next: boolean) => {
    open.set(next);
    props.onOpenChange?.(next);
  };
  const setSignedIn = (next: boolean) => {
    signedIn.set(next);
    props.onSignedInChange?.(next);
  };
  const menuItems = (): ProfileMenuItem[] => props.items ?? [
    { key: "account", icon: "user", label: "Account settings", shortcut: "⌘,", onPress: () => act("Account settings") },
    { key: "workspace", icon: "sliders", label: "Workspace settings", shortcut: "⌘⇧,", onPress: () => act("Workspace settings") },
    { key: "shortcuts", icon: "keyboard", label: props.shortcutsLabel ?? "Keyboard shortcuts", shortcut: "?", keepOpen: true, onPress: () => view.set("keys") },
  ];

  effect(() => {
    if (!note()) return;
    const id = setTimeout(() => note.set(""), 1800);
    return () => clearTimeout(id);
  });

  const act = (label: string) => {
    setOpen(false);
    note.set(`Opening ${label.toLowerCase()}…`);
  };
  const chooseItem = (item: ProfileMenuItem) => {
    if (item.onPress) item.onPress();
    else act(item.label);
    props.onItemPress?.(item);
    if (!item.keepOpen) setOpen(false);
  };
  const chooseTheme = (value: ProfileMenuTheme) => {
    theme.set(value);
    const label = THEME_OPTIONS.find((option) => option.value === value)?.label ?? value;
    note.set(`Theme: ${label}`);
    props.onThemeChange?.(value);
  };
  const cycle = () => {
    const all = statuses();
    if (!all.length) return;
    const next = (status() + 1) % all.length;
    status.set(next);
    props.onStatusChange?.(all[next], next);
  };
  const signOut = () => {
    setOpen(false);
    setSignedIn(false);
    note.set("Signed out");
    props.onSignOut?.();
  };
  const toggle = () => {
    setOpen(!open());
    view.set("menu");
  };

  return (
    <Reveal style={{ width: "100%", maxWidth: 420 }}>
      <Col
        gap={8}
        style={{ width: "100%", position: "relative", minHeight: 300 }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open()) setOpen(false);
        }}
      >
        <Panel pad={14} style={{ width: "100%", minHeight: 64 }}>
          <Row gap={12}>
            <View style={{ width: 28, height: 28, borderRadius: ui().r.sm, alignItems: "center", justifyContent: "center", backgroundColor: tintColor(account.tint), flexShrink: 0 }}>
              <T size={12} weight={500} color={inkOn(tintColor(account.tint))} style={{ lineHeight: 28 }}>{account.initial ?? account.name.slice(0, 1).toUpperCase()}</T>
            </View>
            <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
              <T size={13.5} weight={500}>{account.name}</T>
              {account.context ? <T size={12} tone="muted">{account.context}</T> : null}
            </Col>
            <If
              when={signedIn()}
              else={
                <Pill size="sm" variant="line" onPress={() => { setSignedIn(true); note.set(`Signed in as ${user.name}`); }}>Sign in</Pill>
              }
            >
              <View
                role="button"
                accessibilityLabel={`Account menu, ${user.name}`}
                accessibilityState={{ expanded: open() }}
                focusable
                onPress={toggle}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  height: 32,
                  paddingLeft: 3,
                  paddingRight: 7,
                  borderRadius: ui().r.pill,
                  backgroundColor: open() ? ui().c.chip : "transparent",
                  cursor: "pointer",
                  transitionProperty: "background-color",
                  transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                  transitionTimingFunction: ui().motion.ease,
                }}
                hoverStyle={{ backgroundColor: open() ? ui().c.chip : ui().c.row }}
              >
                <Avatar initials={initials} size={26} color={user.color ?? "l"} />
                <Icon
                  name="chev-d"
                  size={12}
                  tone="muted"
                  style={{ rotate: open() ? "180deg" : "0deg", transitionProperty: "transform", transitionDuration: reduceMotion() ? 0 : ui().motion.base, transitionTimingFunction: ui().motion.ease }}
                />
              </View>
            </If>
          </Row>
        </Panel>

        {note() ? <Reveal style={{ paddingLeft: 3 }}><T size={11.5} tone="muted">{note()}</T></Reveal> : null}

        <If when={open() && signedIn()}>
          <Popover top={72} right={0} width={264} style={{ padding: 6 }}>
            <Reveal style={{ width: "100%" }}>
              <View style={{ display: "grid", width: "100%" }}>
              <Fold open={view() === "keys"} style={{ gridColumn: 1, gridRow: 1, pointerEvents: view() === "keys" ? "auto" : "none" }}>
                <Col gap={0}>
                  <Row gap={6} style={{ padding: 8, height: 36 }}>
                    <IconButton icon="x" size={24} label="Close shortcuts" onPress={() => view.set("menu")} />
                    <T size={13} weight={500} style={{ flex: 1 }}>{props.shortcutsLabel ?? "Keyboard shortcuts"}</T>
                  </Row>
                  <Divider style={{ marginVertical: 4 }} />
                  <Each of={props.shortcuts ?? SHORTCUT_ROWS}>
                    {(row, index) => (
                      <Reveal delay={staggerDelay(index())} style={{ width: "100%" }}>
                        <GlideSurface style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 10, height: 30, paddingHorizontal: 8 }}>
                          <Row gap={3} style={{ width: 84 }}>
                            <Each of={row().keys}>{(key) => <Kbd>{key()}</Kbd>}</Each>
                          </Row>
                          <T size={12.5} tone="fg2">{row().label}</T>
                        </GlideSurface>
                      </Reveal>
                    )}
                  </Each>
                  <T size={11} tone="muted" style={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 4 }}>
                    {props.shortcutsNote ?? "Press ? anywhere in the app to see these again."}
                  </T>
                </Col>
              </Fold>

              <Fold open={view() === "menu"} style={{ gridColumn: 1, gridRow: 1, pointerEvents: view() === "menu" ? "auto" : "none" }}>
                <Col gap={0}>
                  <Row gap={10} style={{ paddingHorizontal: 8, paddingTop: 8, paddingBottom: 6 }}>
                    <Avatar initials={initials} size={32} color={user.color ?? "l"} />
                    <Col gap={1} style={{ flex: 1, minWidth: 0 }}>
                      <T size={13.5} weight={500}>{user.name}</T>
                      {user.email ? <T size={12} tone="muted">{user.email}</T> : null}
                    </Col>
                  </Row>

                  {statuses().length ? (
                    <GlideSurface
                      role="button"
                      focusable
                      onPress={cycle}
                      style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 8, height: 30, paddingHorizontal: 8, borderRadius: ui().r.sm, cursor: "pointer" }}
                      focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: 2 }}
                    >
                      <Dot size={7} color={statusColor(currentStatus())} />
                      <Each of={[currentStatus().label]} key={(label) => label}>
                        {(label) => <T size={12.5} tone="fg2" style={{ flex: 1 }}>{label()}</T>}
                      </Each>
                      <T size={11} tone="muted">Change</T>
                    </GlideSurface>
                  ) : null}

                  <Divider style={{ marginVertical: 5 }} />
                  <Row gap={8} style={{ height: 34, paddingHorizontal: 8 }}>
                    <Icon name="moon" size={13} tone="muted" />
                    <T size={12.5} tone="fg2" style={{ flex: 1 }}>{props.themeLabel ?? "Theme"}</T>
                    <Row gap={2} style={{ padding: 2, borderRadius: ui().r.pill, backgroundColor: ui().c.chip }}>
                      <Each of={THEME_OPTIONS} key={(option) => option.value}>
                        {(option, index) => (
                          <View
                            role="button"
                            focusable
                            accessibilityLabel={option().label}
                            accessibilityState={{ checked: themeIndex() === index() }}
                            onPress={() => chooseTheme(option().value)}
                            style={{
                              width: 32, height: 24, borderRadius: ui().r.pill,
                              alignItems: "center", justifyContent: "center", cursor: "pointer",
                              backgroundColor: themeIndex() === index() ? ui().c.surface : "transparent",
                              boxShadow: themeIndex() === index() ? "0 1px 2px rgba(0,0,0,0.08)" : undefined,
                              transitionProperty: "background-color, box-shadow",
                              transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                            }}
                            hoverStyle={{ backgroundColor: themeIndex() === index() ? ui().c.surface : ui().c.hover }}
                          >
                            <Icon name={option().icon} size={14} tone={themeIndex() === index() ? "fg" : "fg2"} />
                          </View>
                        )}
                      </Each>
                    </Row>
                  </Row>
                  <Divider style={{ marginVertical: 5 }} />

                  <Each of={menuItems()} key={(item) => item.key ?? item.label}>
                    {(item, index) => (
                      <Reveal delay={staggerDelay(index())} style={{ width: "100%" }}>
                        <GlideRow
                          icon={item().icon}
                          label={item().label}
                          shortcut={item().shortcut}
                          checked={item().checked}
                          danger={item().danger}
                          onPress={() => chooseItem(item())}
                        />
                      </Reveal>
                    )}
                  </Each>

                  <Divider style={{ marginVertical: 5 }} />
                  <GlideRow icon="logout" label={props.signOutLabel ?? "Sign out"} onPress={signOut} />
                </Col>
              </Fold>
              </View>
            </Reveal>
          </Popover>
        </If>
      </Col>
    </Reveal>
  );
}

/* ================================================================ Context menu */

const REPLY = "Lifted the CTA 8px and kept the ripple. Applied to all three frames.";
const SUMMARY = "The change lifts the primary button 8px and keeps the 24px rhythm. It applies to all three frames; no other layout moves.";

export interface ContextMenuItem {
  key: string;
  label: string;
  icon?: IconName;
  shortcut?: string;
  checked?: boolean;
  danger?: boolean;
  /** Asks again before it runs; the first press shows this label. */
  confirmLabel?: string;
  /** Draws a hairline above this item. */
  separator?: boolean;
  onPress?: () => void;
}

export interface ContextMenuGroup {
  key?: string;
  items: ContextMenuItem[];
}

export interface ContextMenuProps {
  /** One flat menu. `separator` starts a new group. */
  items?: ContextMenuItem[];
  /** The menu in groups, a hairline between each. Wins over `items`. */
  groups?: ContextMenuGroup[];
  onSelect?: (key: string, item: ContextMenuItem) => void;
  /** What you press, right-click or long-press. Defaults to the agent reply. */
  children?: JSX.Element;
  agentName?: string;
  time?: string;
  reply?: string;
  hint?: string;
  summary?: string;
  menuLabel?: string;
  menuWidth?: number;
  pinned?: boolean;
  defaultPinned?: boolean;
  onPinnedChange?: (pinned: boolean) => void;
  onDelete?: () => void;
  deleteLabel?: string;
  deletedLabel?: string;
  undoLabel?: string;
}

/** An agent reply with a menu of its own: press, right-click or long-press to open it, over the reply, with a summary and a delete that asks again. */
export function ContextMenu(props: ContextMenuProps = {}) {
  const open = signal(false);
  const at = signal({ x: 8, y: 8 });
  const asking = signal<string | null>(null);
  const deleted = signal(false);
  const pinned = signal(props.pinned ?? props.defaultPinned ?? false);
  const flash = signal("");
  const flashAt = signal(0);
  const answer = signal("");
  const answering = signal(false);
  const reply = props.reply ?? REPLY;
  const summary = props.summary ?? SUMMARY;
  const agentName = props.agentName ?? "Design agent";
  const menuWidth = props.menuWidth ?? 228;
  const menuHeight = 196;

  effect(() => {
    if (!flash()) return;
    const id = setTimeout(() => flash.set(""), 1600);
    return () => clearTimeout(id);
  });

  effect(() => {
    if (!answering()) return;
    if (reduceMotion()) {
      answer.set(summary);
      answering.set(false);
      return;
    }
    const words = summary.split(" ");
    let step = 0;
    const id = setInterval(() => {
      step += 1;
      answer.set(words.slice(0, step).join(" "));
      if (step >= words.length) {
        clearInterval(id);
        answering.set(false);
      }
    }, 70);
    return () => clearInterval(id);
  });

  const close = () => {
    open.set(false);
    asking.set(null);
  };
  const openAt = (px: number, py: number) => {
    at.set({
      x: Math.max(8, Math.min(px, 420 - menuWidth - 8)),
      y: py + menuHeight > 300 ? Math.max(8, py - menuHeight) : Math.max(8, py),
    });
    asking.set(null);
    open.set(true);
  };
  const ask = () => {
    close();
    answer.set("");
    answering.set(true);
  };
  const remove = () => {
    if (asking() !== "delete") {
      asking.set("delete");
      return;
    }
    deleted.set(true);
    open.set(false);
    asking.set(null);
    answer.set("");
    answering.set(false);
    props.onDelete?.();
  };
  const togglePin = () => {
    const next = !pinned();
    pinned.set(next);
    props.onPinnedChange?.(next);
    close();
  };
  const say = (word: string) => {
    flash.set(word);
    flashAt.update((n) => n + 1);
    close();
  };

  const defaultGroups = (): ContextMenuGroup[] => [
    {
      key: "edit",
      items: [
        { key: "copy", icon: "copy", label: "Copy", shortcut: "⌘C", onPress: () => say("Copied") },
        { key: "quote", icon: "quote", label: "Quote reply", shortcut: "⌘⇧R", onPress: () => say("Quoted") },
      ],
    },
    {
      key: "agent",
      items: [
        { key: "ask", icon: "spark", label: "Ask the agent", onPress: ask },
        { key: "pin", icon: "pin", label: "Pin to thread", checked: pinned(), onPress: togglePin },
      ],
    },
    {
      key: "danger",
      items: [
        { key: "delete", icon: "trash", label: props.deleteLabel ?? "Delete reply", danger: true, confirmLabel: "Press again to delete", onPress: remove },
      ],
    },
  ];
  const groups = (): ContextMenuGroup[] => {
    if (props.groups) return props.groups;
    if (props.items) {
      const out: ContextMenuGroup[] = [];
      let current: ContextMenuItem[] = [];
      for (const item of props.items) {
        if (item.separator && current.length) {
          out.push({ items: current });
          current = [];
        }
        current.push(item);
      }
      if (current.length) out.push({ items: current });
      return out;
    }
    return defaultGroups();
  };
  const choose = (item: ContextMenuItem) => {
    if (item.confirmLabel && asking() !== item.key) {
      asking.set(item.key);
      return;
    }
    item.onPress?.();
    props.onSelect?.(item.key, item);
    if (asking() === item.key) asking.set(null);
    if (item.checked === undefined) close();
  };

  return (
    <Col
      gap={10}
      style={{ width: "100%", maxWidth: 440, position: "relative", minHeight: 300 }}
      onKeyDown={(event) => { if (event.key === "Escape") close(); }}
    >
      {deleted() ? (
        <Reveal style={{ width: "100%" }}>
          <Row gap={10} style={{ padding: 14, borderRadius: ui().r.card, backgroundColor: ui().c.wash, boxShadow: hair() }}>
            <Icon name="trash" size={14} tone="muted" />
            <T size={12.5} tone="muted" style={{ flex: 1 }}>{props.deletedLabel ?? "Reply deleted"}</T>
            <View
              role="button"
              focusable
              onPress={() => { deleted.set(false); answer.set(""); }}
              style={{ cursor: "pointer", paddingHorizontal: 4 }}
            >
              <T size={12.5} weight={500} tone="accentFg">{props.undoLabel ?? "Undo"}</T>
            </View>
          </Row>
        </Reveal>
      ) : (
        <Panel
          pad={16}
          focusable
          style={{
            width: "100%",
            backgroundColor: open() ? ui().c.chip : ui().c.surface,
            transitionProperty: "background-color",
            transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
            transitionTimingFunction: ui().motion.ease,
          }}
          onPress={(event) => open() ? close() : openAt(event.position.x, event.position.y)}
          onLongPress={(event) => openAt(event.position.x, event.position.y)}
          onContextMenu={(event) => openAt(event.position.x, event.position.y)}
        >
          {props.children ?? (
            <Col gap={8}>
              <Row gap={8}>
                <AgentMark size={22} />
                <T size={13} weight={500}>{agentName}</T>
                <T size={12} tone="muted">{props.time ?? "2m"}</T>
                {pinned() ? (
                  <Row gap={4}>
                    <Icon name="pin" size={12} tone="muted" />
                    <T size={11.5} tone="muted">Pinned</T>
                  </Row>
                ) : null}
                <View style={{ flex: 1 }} />
                <If when={!!flash()}>
                  <Each of={[flashAt()]} key={(count) => count}>
                    {() => <SwapFeedback label={flash()} />}
                  </Each>
                </If>
              </Row>
              <T size={13.5} style={{ lineHeight: 21 }}>{reply}</T>
              <Row gap={6}>
                <Icon name="info" size={12} tone="muted" />
                <T size={11.5} tone="muted">{props.hint ?? "Press, right-click or long-press for actions."}</T>
              </Row>
            </Col>
          )}
        </Panel>
      )}

      <Fold open={!!answer() || answering()} style={{ pointerEvents: "none" }}>
        <Col gap={4} style={{ paddingHorizontal: 4 }}>
          <Row gap={6}>
            <Icon name="spark" size={12} tone="accentFg" />
            <T size={10.5} weight={500} tone="muted" caps style={{ letterSpacing: 0.6 }}>Summary</T>
            {answering() ? <Spinner size={9} color={ui().c.accentMark} /> : null}
          </Row>
          <Each of={[answer() || "Reading the reply…"]} key={(text) => text}>
            {(text) => <T size={12.5} tone="fg2" style={{ lineHeight: 18 }}>{text()}</T>}
          </Each>
        </Col>
      </Fold>

      <If when={open()}>
        <View
          onPress={close}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, zIndex: 30 }}
        />
      </If>
      <If when={open()}>
        <Popover top={at().y} left={at().x} width={menuWidth} style={{ padding: 6 }}>
          <Reveal style={{ width: "100%" }}>
            <Col gap={0} role="menu" accessibilityLabel={props.menuLabel ?? "Reply actions"}>
              <Each of={groups()} key={(group, index) => group.key ?? (group.items.map((item) => item.key).join("|") || String(index))}>
                {(group, index) => (
                  <Col gap={0}>
                    {index() > 0 ? <Divider style={{ marginVertical: 4 }} /> : null}
                    <Each of={group().items} key={(item) => item.key}>
                      {(item, row) => (
                        <Reveal delay={staggerDelay(row())} style={{ width: "100%" }}>
                          <GlideRow
                            icon={item().icon}
                            label={asking() === item().key ? item().confirmLabel ?? item().label : item().label}
                            shortcut={item().shortcut}
                            checked={item().checked}
                            danger={item().danger}
                            onPress={() => choose(item())}
                          />
                        </Reveal>
                      )}
                    </Each>
                  </Col>
                )}
              </Each>
            </Col>
          </Reveal>
        </Popover>
      </If>
    </Col>
  );
}

/* ================================================================ Set limit */

export interface SetLimitProps {
  spent?: number;
  forecast?: number;
  min?: number;
  max?: number;
  step?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (cap: number) => void;
  onSave?: (cap: number) => void;
  title?: string;
  subtitle?: string;
  presets?: number[];
  presetsLabel?: string;
  saveLabel?: string;
  editable?: boolean;
  format?: (value: number) => string;
}

const PRESETS = [100, 200, 400];

/** A monthly agent budget: a cap to type or drag, quick presets, what is spent and forecast, and a Save that waits for a change. */
export function SetLimit(props: SetLimitProps) {
  const spent = props.spent ?? 128;
  const forecast = props.forecast ?? 184;
  const min = props.min ?? 50;
  const max = props.max ?? 400;
  const stride = props.step ?? 10;
  const initial = Math.max(min, Math.min(max, props.value ?? props.defaultValue ?? 200));
  const cap = signal(initial);
  const saved = signal(initial);
  const draft = signal(String(initial));
  const savedFlash = signal(false);
  const editing = signal(false);
  const presets = props.presets ?? PRESETS;
  const format = props.format ?? ((value: number) => "$" + value);
  let limitKeys: (() => void) | undefined;
  effect(() => () => limitKeys?.());

  const money = (value: number) => format(value);
  const clamp = (value: number) => Math.max(min, Math.min(max, Math.round(value / stride) * stride));
  const setCap = (value: number) => {
    const next = clamp(value);
    cap.set(next);
    draft.set(String(next));
    savedFlash.set(false);
    props.onValueChange?.(next);
  };
  const stepBy = (direction: number) => setCap(cap() + direction * stride);
  const bindLimitKeys = () => {
    limitKeys?.();
    limitKeys = keymap.bind({
      up: () => stepBy(1),
      down: () => stepBy(-1),
      escape: () => {
        draft.set(String(cap()));
        savedFlash.set(false);
      },
    }, { when: "always" });
  };
  const unbindLimitKeys = () => {
    limitKeys?.();
    limitKeys = undefined;
  };
  const pct = () => ((cap() - min) / (max - min)) * 100;
  const dirty = () => cap() !== saved();
  const exceeded = () => cap() < spent;
  const over = () => forecast > cap();

  effect(() => {
    if (!savedFlash()) return;
    const id = setTimeout(() => savedFlash.set(false), 1800);
    return () => clearTimeout(id);
  });

  const commit = () => {
    const value = Number(draft());
    if (!draft().trim() || !Number.isFinite(value)) {
      draft.set(String(cap()));
      return;
    }
    setCap(value);
    savedFlash.set(false);
  };

  const save = () => {
    saved.set(cap());
    savedFlash.set(true);
    props.onSave?.(cap());
  };

  const status = () => {
    if (exceeded()) return { tone: "bad" as const, text: `You've already spent ${money(spent)} this month. The cap can't sit below it.` };
    if (over()) return { tone: "warn" as const, text: "Forecast passes your cap around Oct 27. Runs will pause." };
    return { tone: "ok" as const, text: `On track. About ${money(Math.max(0, cap() - forecast))} left at month end.` };
  };
  const savedLabel = () => exceeded() ? "Cap below spend" : savedFlash() ? "Limit saved" : dirty() ? "Unsaved changes" : `Saved cap ${money(saved())}`;

  return (
    <Reveal style={{ width: "100%", maxWidth: 420 }}>
      <Panel pad={16} style={{ width: "100%" }}>
        <Col gap={10}>
          <Row gap={10} align="flex-start">
            <Col gap={1} style={{ flex: 1 }}>
              <T size={14} weight={500}>{props.title ?? "Monthly agent budget"}</T>
              <T size={12} tone="muted">{props.subtitle ?? "Resets Nov 1"}</T>
            </Col>
            {props.editable === false ? (
              <T size={13.5} weight={500} style={{ height: 36, lineHeight: 36, fontVariant: ["tabular-nums"] }}>{money(cap())}</T>
            ) : (
              <View
                style={{
                  width: 104,
                  minHeight: 36,
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  paddingHorizontal: 10,
                  backgroundColor: ui().c.surface,
                  borderRadius: ui().r.field,
                  boxShadow: editing() ? `inset 0 0 0 1px ${ui().c.fieldLineStrong}` : fieldEdge(),
                  transitionProperty: "box-shadow",
                  transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
                }}
              >
                <Icon name="dollar" size={14} tone="muted" />
                <Input
                  value={draft()}
                  onChange={(value) => {
                    const digits = value.value.replace(/[^0-9]/g, "").slice(0, 6);
                    draft.set(digits);
                    const next = Number(digits);
                    if (digits && next >= min && next <= max) setCap(next);
                  }}
                  onFocus={() => { editing.set(true); bindLimitKeys(); }}
                  onBlur={() => { editing.set(false); unbindLimitKeys(); commit(); }}
                  onSubmit={commit}
                  keyboardType="numeric"
                  selectTextOnFocus
                  accessibilityLabel="Monthly cap"
                  style={{ flex: 1, fontFamily: ui().sans, fontSize: 13, textAlign: "right", color: ui().c.fg, padding: 0, backgroundColor: "transparent", outlineWidth: 0, fontVariant: ["tabular-nums"] }}
                />
              </View>
            )}
          </Row>

          <Row gap={6}>
            <T size={12.5} tone="fg2" style={{ flex: 1 }}>Spent this month</T>
            <T size={12.5} tone="muted" style={{ fontVariant: ["tabular-nums"] }}>
              <T size={12.5} weight={500}>{money(spent)}</T> of {money(cap())}
            </T>
          </Row>

          <View style={{ position: "relative", height: 10, borderRadius: 999, backgroundColor: ui().c.chip, boxShadow: hair() }}>
            <View
              style={{
                position: "absolute", left: 0, top: 0, bottom: 0,
                width: "100%",
                borderRadius: 999,
                transform: [{ scaleX: cap() > 0 ? Math.max(0, Math.min(1, spent / cap())) : 0 }],
                transformOrigin: "left",
                backgroundColor: exceeded() ? ui().c.warnMark : ui().c.accentMark,
                transitionProperty: "transform, background-color",
                transitionDuration: reduceMotion() ? 0 : ui().motion.slow,
                transitionTimingFunction: ui().motion.ease,
              }}
            />
            <View
              style={{
                position: "absolute",
                left: `${cap() > 0 ? Math.min(100, (forecast / cap()) * 100) : 0}%`,
                top: -3,
                width: 2,
                height: 16,
                marginLeft: -1,
                borderRadius: 1,
                backgroundColor: ui().c.fg2,
                opacity: 0.55,
              }}
            />
          </View>

          <Row gap={14}>
            <Row gap={5}>
              <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.accentMark }} />
              <T size={11.5} tone="muted">Spent <T size={11.5} weight={500} style={{ fontVariant: ["tabular-nums"] }}>{money(spent)}</T></T>
            </Row>
            <Row gap={5}>
              <View style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: ui().c.fg2, opacity: 0.55 }} />
              <T size={11.5} tone="muted">Forecast <T size={11.5} weight={500} style={{ fontVariant: ["tabular-nums"] }}>{money(forecast)}</T></T>
            </Row>
          </Row>

          <Row gap={6} style={{ paddingTop: 2 }}>
            <T size={10.5} weight={500} tone="muted" caps style={{ letterSpacing: 0.7 }}>{props.presetsLabel ?? "Quick set"}</T>
            <Each of={presets}>
              {(preset) => (
                <Chip size="sm" active={cap() === preset()} onPress={() => setCap(preset())}>{money(preset())}</Chip>
              )}
            </Each>
          </Row>

          <Row gap={12}>
            <Slider
              value={pct()}
              onChange={(value) => setCap(min + (value / 100) * (max - min))}
              style={{ flex: 1 }}
            />
            <Each of={[money(cap())]} key={(value) => value}>
              {(value) => <T size={11} tone="muted" style={{ width: 54, textAlign: "right", fontVariant: ["tabular-nums"] }}>{value()}</T>}
            </Each>
          </Row>

          <Row
            gap={8}
            style={{
              paddingVertical: 8,
              paddingHorizontal: 10,
              borderRadius: ui().r.inner,
              alignItems: "flex-start",
              backgroundColor: status().tone === "ok" ? "transparent" : status().tone === "warn" ? ui().c.warnBg : ui().c.badBg,
              transitionProperty: "background-color",
              transitionDuration: reduceMotion() ? 0 : ui().motion.fast,
              transitionTimingFunction: ui().motion.ease,
            }}
          >
            <Icon
              name={status().tone === "ok" ? "ok" : "alert"}
              size={13}
              color={status().tone === "ok" ? ui().c.okMark : status().tone === "warn" ? ui().c.warnMark : ui().c.bad}
              style={{ marginTop: 2 }}
            />
            <Each of={[status().text]} key={(text) => text}>
              {(text) => <T size={12} tone={status().tone === "bad" ? "bad" : "fg2"} style={{ flex: 1, lineHeight: 17 }}>{text()}</T>}
            </Each>
          </Row>

          <Row gap={10} style={{ paddingTop: 11, borderTopWidth: 1, borderColor: ui().c.line }}>
            <Row gap={5} style={{ flex: 1 }}>
              {savedFlash() ? <Icon name="check" size={12} color={ui().c.okMark} /> : null}
              <Each of={[savedLabel()]} key={(label) => label}>
                {(label) => <T size={11.5} tone={exceeded() ? "bad" : "muted"}>{label()}</T>}
              </Each>
            </Row>
            <Pill variant="primary" disabled={!dirty() || exceeded()} onPress={save}>{props.saveLabel ?? "Save cap"}</Pill>
          </Row>
        </Col>
      </Panel>
    </Reveal>
  );
}
