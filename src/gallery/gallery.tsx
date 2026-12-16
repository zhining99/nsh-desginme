import { Clipboard, Scroll, UrlScheme, View, effect, platform, signal, windowSize } from "nsh";
import { Input, TitleBar } from "nsh/base";
import {
  Avatar,
  Chip,
  Col,
  Divider,
  Icon,
  IconButton,
  Kbd,
  Panel,
  Pill,
  Reveal,
  Row,
  SectionLabel,
  Tag,
  T,
  staggerDelay,
} from "../primitives";
import { modeSignal, setStyle, styleSignal, toggleMode, ui, type ThemeStyle } from "../theme";
import { CATEGORIES, type CategoryId, type ComponentEntry } from "./types";

const LOGO = () => (
  <View style={{ width: 26, height: 26, borderRadius: ui().square ? 0 : 8, backgroundColor: ui().c.accent, alignItems: "center", justifyContent: "center" }}>
    <Icon name="grid" size={15} color={ui().c.onAccent} />
  </View>
);

function StyleSwitcher() {
  const options: { id: ThemeStyle; label: string; dot: string }[] = [
    { id: "blueprint", label: "Blueprint", dot: "#c2f23c" },
    { id: "soft", label: "Soft", dot: "#116ff8" },
    { id: "studio", label: "Studio", dot: "#0a0a0a" },
  ];
  return (
    <Row gap={2} style={{ padding: 3, borderRadius: ui().r.pill, backgroundColor: ui().c.chip, boxShadow: `inset 0 0 0 1px ${ui().c.line}` }}>
      {options.map((option) => (
        <Row
          role="button"
          focusable
          onPress={() => setStyle(option.id)}
          gap={5}
          style={{
            height: 26,
            paddingHorizontal: 9,
            borderRadius: ui().r.pill,
            backgroundColor: styleSignal() === option.id ? ui().c.surface : "transparent",
            boxShadow: styleSignal() === option.id ? ui().shadow.softRing : undefined,
            cursor: "pointer",
            transitionProperty: "background-color, box-shadow",
            transitionDuration: ui().motion.fast,
            transitionTimingFunction: ui().motion.ease,
          }}
          hoverStyle={{ backgroundColor: styleSignal() === option.id ? ui().c.surface : ui().c.hover }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: option.dot, boxShadow: option.dot === "#0a0a0a" ? "inset 0 0 0 1px rgba(255,255,255,.3)" : undefined }} />
          <T size={11.5} weight={500} tone={styleSignal() === option.id ? "fg" : "muted"}>{option.label}</T>
        </Row>
      ))}
    </Row>
  );
}

function TopBar(props: { narrow: boolean; onHome: () => void }) {
  return (
    <TitleBar
      style={{
        display: "flex", flexDirection: "row", alignItems: "center",
        paddingVertical: 12,
        minHeight: 64,
        backgroundColor: ui().c.page,
        borderBottomWidth: 1,
        borderColor: ui().c.line,
        zIndex: 5,
      }}
    >
      <Row gap={12} align="center" style={{ flex: 1, paddingHorizontal: props.narrow ? 16 : 24 }}>
        <Row gap={10} role="button" focusable onPress={props.onHome} style={{ cursor: "pointer" }}>
          <LOGO />
          <Col gap={0}>
            <Row gap={6}>
              <T size={14} weight={600} style={{ letterSpacing: -0.2 }}>Designme</T>
              <View style={{ paddingHorizontal: 5, height: 17, borderRadius: 4, backgroundColor: ui().c.ink, justifyContent: "center" }}>
                <T size={9.5} weight={600} color={ui().c.onInk} caps style={{ letterSpacing: 0.6 }}>NSH</T>
              </View>
            </Row>
            <T size={10.5} tone="muted">Component gallery · 55 pieces</T>
          </Col>
        </Row>
        <View style={{ flex: 1 }} />
        {!props.narrow ? <T size={11.5} tone="muted">3 styles · light & dark</T> : null}
        <StyleSwitcher />
        <IconButton icon={modeSignal() === "dark" ? "sun" : "moon"} label="Toggle light and dark" onPress={toggleMode} />
        <View role="button" focusable onPress={() => Clipboard.writeText("https://github.com/bydesignme/designme-dev")} style={{ cursor: "pointer" }}>
          <Icon name="external" size={15} tone="muted" />
        </View>
      </Row>
    </TitleBar>
  );
}

function Sidebar(props: {
  entries: ComponentEntry[];
  category: CategoryId | "all";
  selected: string | null;
  onCategory: (id: CategoryId | "all") => void;
  onSelect: (id: string) => void;
}) {
  const count = (id: CategoryId) => props.entries.filter((entry) => entry.category === id).length;
  return (
    <Col
      gap={4}
      style={{
        width: 254,
        minWidth: 254,
        paddingVertical: 18,
        paddingHorizontal: 12,
        borderRightWidth: 1,
        borderColor: ui().c.line,
        backgroundColor: ui().c.page,
        height: "100%",
      }}
    >
      <Scroll style={{ flex: 1, height: "100%" }} contentOffset={{ x: 0, y: 0 }}>
        <Col gap={4}>
          <NavItem
            label="All components"
            meta={`${props.entries.length}`}
            active={props.category === "all"}
            onPress={() => props.onCategory("all")}
            icon="grid"
          />
          <View style={{ height: 8 }} />
          <SectionLabel style={{ paddingHorizontal: 10, marginBottom: 2 }}>Agent components</SectionLabel>
          {CATEGORIES.filter((category) => category.group === "Agent components").map((category) => (
            <Col gap={2}>
              <NavItem
                label={category.name}
                meta={`${count(category.id)}`}
                active={props.category === category.id}
                onPress={() => props.onCategory(category.id)}
              />
              {props.category === category.id ? (
                <Col gap={1} style={{ paddingLeft: 12, marginBottom: 4 }}>
                  {props.entries.filter((entry) => entry.category === category.id).map((entry) => (
                    <Row
                      role="button"
                      focusable
                      onPress={() => props.onSelect(entry.id)}
                      style={{
                        paddingVertical: 5,
                        paddingHorizontal: 10,
                        borderRadius: ui().r.sm,
                        backgroundColor: props.selected === entry.id ? ui().c.row : "transparent",
                        cursor: "pointer",
                      }}
                      hoverStyle={{ backgroundColor: ui().c.row }}
                    >
                      <T size={11.5} tone={props.selected === entry.id ? "fg" : "muted"}>{entry.name}</T>
                    </Row>
                  ))}
                </Col>
              ) : null}
            </Col>
          ))}
          <View style={{ height: 8 }} />
          <SectionLabel style={{ paddingHorizontal: 10, marginBottom: 2 }}>App basics</SectionLabel>
          {CATEGORIES.filter((category) => category.group === "App basics").map((category) => (
            <Col gap={2}>
              <NavItem
                label={category.name}
                meta={`${count(category.id)}`}
                active={props.category === category.id}
                onPress={() => props.onCategory(category.id)}
              />
              {props.category === category.id ? (
                <Col gap={1} style={{ paddingLeft: 12, marginBottom: 4 }}>
                  {props.entries.filter((entry) => entry.category === category.id).map((entry) => (
                    <Row
                      role="button"
                      focusable
                      onPress={() => props.onSelect(entry.id)}
                      style={{
                        paddingVertical: 5,
                        paddingHorizontal: 10,
                        borderRadius: ui().r.sm,
                        backgroundColor: props.selected === entry.id ? ui().c.row : "transparent",
                        cursor: "pointer",
                      }}
                      hoverStyle={{ backgroundColor: ui().c.row }}
                    >
                      <T size={11.5} tone={props.selected === entry.id ? "fg" : "muted"}>{entry.name}</T>
                    </Row>
                  ))}
                </Col>
              ) : null}
            </Col>
          ))}
        </Col>
      </Scroll>
      <Divider />
      <Row gap={8} style={{ paddingHorizontal: 8, paddingTop: 10 }}>
        <Avatar initials="DM" size={22} color="l" />
        <Col gap={0} style={{ flex: 1 }}>
          <T size={11.5} weight={500}>Designme · MIT</T>
          <T size={10} tone="muted">Rebuilt for Native Shell</T>
        </Col>
      </Row>
    </Col>
  );
}

function NavItem(props: { label: string; meta?: string; active?: boolean; icon?: "grid"; onPress: () => void }) {
  return (
    <Row
      role="button"
      focusable
      onPress={props.onPress}
      gap={8}
      style={{
        height: 30,
        paddingHorizontal: 10,
        borderRadius: ui().r.sm,
        backgroundColor: props.active ? ui().c.row : "transparent",
        cursor: "pointer",
      }}
      hoverStyle={{ backgroundColor: ui().c.row }}
    >
      {props.icon ? <Icon name={props.icon} size={13} tone={props.active ? "fg" : "muted"} /> : null}
      <T size={12.5} weight={props.active ? 500 : 400} tone={props.active ? "fg" : "fg2"} style={{ flex: 1 }}>{props.label}</T>
      {props.meta ? <T size={10.5} tone="muted">{props.meta}</T> : null}
    </Row>
  );
}

function categoryIcon(category: ComponentEntry["category"]): "message" | "activity" | "check-circle" | "folder" | "chart" | "calendar" | "sliders" | "bell" | "key" {
  switch (category) {
    case "conversation": return "message";
    case "agent-status": return "activity";
    case "review": return "check-circle";
    case "sources": return "folder";
    case "workspace": return "folder";
    case "charts": return "chart";
    case "dates": return "calendar";
    case "forms": return "sliders";
    case "collaboration": return "bell";
    default: return "key";
  }
}

function previewScale(stageWidth: number): number {
  if (stageWidth >= 420) return 1;
  return Math.max(0.62, stageWidth / 420);
}

function PreviewCard(props: { entry: ComponentEntry; onOpen: () => void; width: number; index?: number }) {
  const scale = previewScale(props.width - 32);
  return (
    <Reveal
      delay={staggerDelay(props.index ?? 0)}
      style={{ width: `${props.width}%`, minWidth: 260, flexGrow: 1 }}
    >
      <Col
        gap={10}
        style={{
          width: "100%",
          borderRadius: ui().r.card,
          backgroundColor: ui().c.surface,
          boxShadow: ui().shadow.card,
          borderWidth: platform.idiom === "terminal" ? 1 : 0,
          borderColor: ui().c.line,
          overflow: "hidden",
        }}
      >
      <View
        role="button"
        focusable
        accessibilityLabel={props.entry.name}
        testID={`card-${props.entry.id}`}
        onPress={props.onOpen}
        style={{
          height: 172,
          backgroundColor: ui().c.stage,
          overflow: "hidden",
          clipPath: "inset(0px)",
          cursor: "pointer",
        }}
        hoverStyle={{ backgroundColor: ui().c.wash }}
        focusVisibleStyle={{ outlineWidth: 2, outlineColor: ui().c.lineStrong, outlineOffset: -2 }}
      >
        {platform.idiom === "terminal" ? (
          <Col gap={8} align="center" justify="center" style={{ height: 172 }}>
            <Icon name={categoryIcon(props.entry.category)} size={24} tone="muted" />
            <T size={12} weight={500}>{props.entry.name}</T>
            <T size={10} tone="muted" caps>{props.entry.category.replace("-", " ")}</T>
          </Col>
        ) : (
          <Scroll scrollable={false} style={{ flex: 1, height: 172 }}>
            <View style={{ height: 172, width: 420, alignSelf: "center", alignItems: "center", justifyContent: "center", transform: [{ scale }] }}>
              <props.entry.demo />
            </View>
          </Scroll>
        )}
      </View>
        <Col gap={3} style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
          <Row gap={6}>
            <T size={13} weight={500} style={{ flex: 1 }}>{props.entry.name}</T>
            <Icon name="arrow-up-right" size={13} tone="muted" />
          </Row>
          <T size={11.5} tone="muted" numberOfLines={1}>{props.entry.description}</T>
        </Col>
      </Col>
    </Reveal>
  );
}

function CategoryGrid(props: { category: (typeof CATEGORIES)[number]; entries: ComponentEntry[]; columns: number; onSelect: (id: string) => void }) {
  if (props.entries.length === 0) return null;
  return (
    <Col gap={12} style={{ marginBottom: 34 }}>
      <Row gap={10} align="flex-end">
        <T size={11} weight={500} tone="muted" mono style={{ letterSpacing: 0.8 }}>{props.category.number}</T>
        <Col gap={1} style={{ flex: 1 }}>
          <T size={16} weight={600} style={{ letterSpacing: -0.2 }}>{props.category.name}</T>
          <T size={11.5} tone="muted">{props.category.blurb}</T>
        </Col>
        <T size={11} tone="muted">{props.entries.length} components</T>
      </Row>
      <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {props.entries.map((entry, i) => (
          <PreviewCard entry={entry} width={100 / props.columns - 1} index={i} onOpen={() => props.onSelect(entry.id)} />
        ))}
      </View>
    </Col>
  );
}

function SearchBar(props: { query: () => string; setQuery: (value: string) => void }) {
  return (
    <Row
      gap={8}
      style={{
        height: 40,
        paddingHorizontal: 12,
        borderRadius: ui().r.pill,
        backgroundColor: ui().c.surface,
        boxShadow: `inset 0 0 0 1px ${ui().c.fieldLine}`,
      }}
    >
      <Icon name="search" size={14} tone="muted" />
      <Input
        value={props.query()}
        onChange={(e) => props.setQuery(e.value)}
        placeholder="Search 55 components"
        accessibilityLabel="Search components"
        style={{ flex: 1, fontFamily: ui().sans, fontSize: 12.5, color: ui().c.fg, padding: 0 }}
      />
      <Kbd>/</Kbd>
    </Row>
  );
}

function Overview(props: {
  entries: ComponentEntry[];
  query: string;
  setQuery: (value: string) => void;
  columns: number;
  onSelect: (id: string) => void;
}) {
  const filtered = () => {
    const q = props.query.trim().toLowerCase();
    if (!q) return props.entries;
    return props.entries.filter((entry) =>
      entry.name.toLowerCase().includes(q) ||
      entry.description.toLowerCase().includes(q) ||
      entry.category.includes(q) ||
      (entry.tags ?? []).some((tag) => tag.includes(q)),
    );
  };
  const groups: ("Agent components" | "App basics")[] = ["Agent components", "App basics"];
  return (
    <Col gap={0}>
      <Col gap={14} style={{ paddingTop: 30, paddingBottom: 26 }}>
        <Row gap={8}>
          <Tag>Free · MIT</Tag>
          <Tag tone="b">55 components</Tag>
          <Tag tone="ok">3 styles</Tag>
        </Row>
        <T size={30} weight={600} style={{ letterSpacing: -0.9, lineHeight: 38 }}>Components for agent-powered products</T>
        <T size={14} tone="muted" style={{ maxWidth: 620, lineHeight: 21 }}>
          Every piece of designme.dev, rebuilt for Native Shell: status pills, reasoning trails, delegation trees, permission gates, run costs,
          charts, dates and the app basics around them. Drop one in, keep the motion and the light and dark.
        </T>
        <View style={{ maxWidth: 420 }}>
          <SearchBar query={() => props.query} setQuery={props.setQuery} />
        </View>
      </Col>
      {groups.map((group) => {
        const categories = CATEGORIES.filter((category) => category.group === group);
        const list = filtered().filter((entry) => categories.some((category) => category.id === entry.category));
        if (list.length === 0) return null;
        return (
          <Col gap={14} style={{ marginBottom: 12 }}>
            <Row gap={10}>
              <SectionLabel>{group}</SectionLabel>
              <View style={{ flex: 1, height: 1, backgroundColor: ui().c.line }} />
              <T size={11} tone="muted">{list.length}</T>
            </Row>
            {categories.map((category) => (
              <CategoryGrid
                category={category}
                entries={list.filter((entry) => entry.category === category.id)}
                columns={props.columns}
                onSelect={props.onSelect}
              />
            ))}
          </Col>
        );
      })}
      {filtered().length === 0 ? (
        <Panel pad={28} elevation="none" tone="wash" style={{ alignItems: "center", marginTop: 8 }}>
          <Icon name="search" size={20} tone="muted" />
          <T size={14} weight={500} style={{ marginTop: 10 }}>No components match "{props.query}"</T>
          <T size={12} tone="muted">Try a wider word, like "live", "cost" or "calendar".</T>
        </Panel>
      ) : null}
      <Row gap={8} style={{ paddingVertical: 26 }}>
        <T size={11} tone="muted">Built with NSH · TSX only · MIT</T>
        <View style={{ flex: 1 }} />
        <T size={11} tone="muted">Rebuilt 1:1 from designme.dev</T>
      </Row>
    </Col>
  );
}

function Detail(props: {
  entry: ComponentEntry;
  entries: ComponentEntry[];
  onBack: () => void;
  onSelect: (id: string) => void;
}) {
  const play = signal(0);
  const variant = signal(0);
  const copied = signal(false);
  const variants = props.entry.variants?.length ? props.entry.variants : [{ label: "Default", demo: props.entry.demo }];
  const demo = variants[Math.min(variant(), variants.length - 1)].demo;
  const index = props.entries.findIndex((entry) => entry.id === props.entry.id);
  const prev = props.entries[(index - 1 + props.entries.length) % props.entries.length];
  const next = props.entries[(index + 1) % props.entries.length];
  const category = CATEGORIES.find((item) => item.id === props.entry.category);
  const copy = () => {
    copied.set(true);
    setTimeout(() => copied.set(false), 1600);
    void Clipboard.writeText(props.entry.code);
  };
  return (
    <Col gap={0}>
      <Row gap={8} style={{ paddingTop: 20 }}>
        <Row role="button" focusable accessibilityLabel="Back to library" onPress={props.onBack} gap={5} style={{ cursor: "pointer" }}>
          <Icon name="chevron-left" size={13} tone="muted" />
          <T size={12} tone="muted">Library</T>
        </Row>
        <T size={12} tone="faint">/</T>
        <T size={12} tone="muted">{category?.name}</T>
        <T size={12} tone="faint">/</T>
        <T size={12}>{props.entry.name}</T>
      </Row>

      <Row gap={20} align="flex-start" style={{ paddingTop: 18 }}>
        <Col gap={8} style={{ flex: 1 }}>
          <T size={26} weight={600} style={{ letterSpacing: -0.6 }}>{props.entry.name}</T>
          <T size={13.5} tone="muted" style={{ maxWidth: 620, lineHeight: 20 }}>{props.entry.description}</T>
        </Col>
        <Row gap={6}>
          {(props.entry.tags ?? []).slice(0, 3).map((tag) => <Tag>{tag}</Tag>)}
        </Row>
      </Row>

      <Panel
        pad={0}
        elevation="none"
        tone="stage"
        style={{
          marginTop: 16,
          minHeight: props.entry.stageHeight ?? 340,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          boxShadow: `inset 0 0 0 1px ${ui().c.line}`,
          overflow: "hidden",
          clipPath: "inset(0px)",
        }}
      >
        <Each of={[`${props.entry.id}:${variant()}:${play()}`]} key={(key) => key}>
          {() => (
            <Reveal style={{ width: "100%", alignItems: "center", justifyContent: "center" }}>
              <DemoHost demo={demo} />
            </Reveal>
          )}
        </Each>
      </Panel>

      <Row gap={8} style={{ paddingTop: 12 }} wrap>
        {variants.length > 1 ? (
          <Row gap={6}>
            {variants.map((item, i) => (
              <Chip active={variant() === i} onPress={() => variant.set(i)}>{item.label}</Chip>
            ))}
          </Row>
        ) : <View />}
        <View style={{ flex: 1 }} />
        <Pill size="sm" variant="line" icon="refresh" onPress={() => play.update((n) => n + 1)}>Replay</Pill>
        <If
          when={copied()}
          else={
            <Pill size="sm" variant="line" icon="copy" accessibilityLabel="Copy code" onPress={copy}>Copy code</Pill>
          }
        >
          <Pill
            size="sm"
            variant="primary"
            icon="check"
            accessibilityLabel="Copied"
            onPress={copy}
            style={{
              scale: 0.96,
              transitionProperty: "transform",
              transitionDuration: ui().motion.fast,
              transitionTimingFunction: ui().motion.easeSpring,
            }}
          >
            Copied
          </Pill>
        </If>
      </Row>

      {props.entry.hint ? (
        <Row gap={7} style={{ paddingTop: 14 }}>
          <Icon name="sparkles" size={13} tone="accentFg" />
          <T size={11.5} tone="muted">{props.entry.hint}</T>
        </Row>
      ) : null}

      <Col gap={10} style={{ paddingTop: 24 }}>
        <Row>
          <SectionLabel>Usage</SectionLabel>
          <View style={{ flex: 1 }} />
          <T size={10.5} tone="muted" mono>TSX</T>
        </Row>
        <View
          style={{
            backgroundColor: ui().c.ink,
            borderRadius: ui().r.card,
            padding: 18,
            overflow: "hidden",
            boxShadow: ui().shadow.card,
          }}
        >
          <Scroll style={{ maxHeight: 300 }}>
            <T size={11.5} color={ui().c.onInk} mono style={{ lineHeight: 18, opacity: 0.92 }}>{props.entry.code}</T>
          </Scroll>
        </View>
      </Col>

      <Row gap={12} style={{ paddingVertical: 26 }}>
        <NavArrow label={prev.name} direction="left" onPress={() => props.onSelect(prev.id)} />
        <View style={{ flex: 1 }} />
        <NavArrow label={next.name} direction="right" onPress={() => props.onSelect(next.id)} />
      </Row>
    </Col>
  );
}

function DemoHost(props: { demo: ComponentEntry["demo"] }) {
  return (
    <View style={{ width: "100%", alignItems: "center", justifyContent: "center" }}>
      <props.demo />
    </View>
  );
}

function NavArrow(props: { label: string; direction: "left" | "right"; onPress: () => void }) {
  return (
    <Row
      role="button"
      focusable
      onPress={props.onPress}
      gap={7}
      style={{ cursor: "pointer", paddingVertical: 4 }}
    >
      {props.direction === "left" ? <Icon name="chevron-left" size={13} tone="muted" /> : null}
      <T size={12} tone="fg2">{props.label}</T>
      {props.direction === "right" ? <Icon name="chevron-right" size={13} tone="muted" /> : null}
    </Row>
  );
}

function NarrowCategories(props: { category: CategoryId | "all"; onCategory: (id: CategoryId | "all") => void }) {
  return (
    <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 6, paddingTop: 12 }}>
      <Chip active={props.category === "all"} onPress={() => props.onCategory("all")}>All</Chip>
      {CATEGORIES.map((category) => (
        <Chip active={props.category === category.id} onPress={() => props.onCategory(category.id)}>{category.name}</Chip>
      ))}
    </View>
  );
}

const routeHash = (category: CategoryId | "all", selected: string | null): string => {
  if (selected) return `#/components/${encodeURIComponent(selected)}`;
  if (category !== "all") return `#/categories/${category}`;
  return "#/";
};

function parseRoute(url: string | null): { category: CategoryId | "all"; selected: string | null } {
  if (!url) return { category: "all", selected: null };
  const hashIndex = url.indexOf("#");
  if (hashIndex < 0) return { category: "all", selected: null };
  const path = url.slice(hashIndex + 1).split("?")[0].replace(/^\/+/, "");
  const parts = path.split("/").filter(Boolean).map((part) => {
    try { return decodeURIComponent(part); } catch { return part; }
  });
  if (parts[0] === "components" && parts[1]) return { category: "all", selected: parts[1] };
  if (parts[0] === "categories" && parts[1] && CATEGORIES.some((item) => item.id === parts[1])) {
    return { category: parts[1] as CategoryId, selected: null };
  }
  return { category: "all", selected: null };
}

const initialRoute = parseRoute(UrlScheme.url());
const galleryCategory = signal<CategoryId | "all">(initialRoute.category);
const gallerySelected = signal<string | null>(initialRoute.selected);
const galleryQuery = signal("");
let routeSyncing = false;

function writeRoute(category: CategoryId | "all", selected: string | null, history: "push" | "replace" = "push") {
  const next = routeHash(category, selected);
  const route = parseRoute(UrlScheme.url());
  const current = routeHash(route.category, route.selected);
  if (next === current) return;
  routeSyncing = true;
  try {
    UrlScheme.setUrl(next, { history });
  } finally {
    routeSyncing = false;
  }
}

export function Gallery(props: { entries: ComponentEntry[] }) {
  const width = windowSize().width;
  const narrow = width < 980;
  const columns = width >= 1320 ? 3 : width >= 860 ? 2 : 1;
  const category = galleryCategory;
  const selected = gallerySelected;
  const query = galleryQuery;

  const applyRoute = (url: string | null) => {
    const route = parseRoute(url);
    const exists = route.selected ? props.entries.some((item) => item.id === route.selected) : true;
    category.set(route.category);
    selected.set(exists ? route.selected : null);
    query.set("");
  };

  effect(() => {
    const off = UrlScheme.on("change", (change) => {
      if (routeSyncing) return;
      applyRoute(change.url);
    });
    applyRoute(UrlScheme.url());
    return off;
  });

  const go = (nextCategory: CategoryId | "all", nextSelected: string | null) => {
    category.set(nextCategory);
    selected.set(nextSelected);
    query.set("");
    writeRoute(nextCategory, nextSelected, "push");
  };

  const choose = (id: string) => {
    selected.set(id);
    query.set("");
    writeRoute(category(), id, "push");
  };
  const entry = () => {
    const id = selected();
    return id ? props.entries.find((item) => item.id === id) ?? null : null;
  };

  return (
    <Col testID="gallery-page" style={{ flex: 1, backgroundColor: ui().c.page, height: "100%" }}>
      <TopBar narrow={narrow} onHome={() => go("all", null)} />
      <Row style={{ flex: 1, minHeight: 0 }}>
        {!narrow ? (
          <Sidebar
            entries={props.entries}
            category={category()}
            selected={selected()}
            onCategory={(id) => go(id, null)}
            onSelect={choose}
          />
        ) : null}
        <Scroll style={{ flex: 1, height: "100%" }} contentOffset={{ x: 0, y: 0 }}>
          <View style={{ paddingHorizontal: narrow ? 16 : 28, paddingBottom: 20, maxWidth: 1320, width: "100%", alignSelf: "center" }}>
            {narrow ? <NarrowCategories category={category()} onCategory={(id) => go(id, null)} /> : null}
            {entry() ? (
              <Detail entry={entry()!} entries={props.entries} onBack={() => go(category(), null)} onSelect={choose} />
            ) : category() !== "all" ? (
              <Col gap={14} style={{ paddingTop: 24 }}>
                <Row gap={10}>
                  <T size={11} weight={500} tone="muted" mono>{CATEGORIES.find((item) => item.id === category())?.number}</T>
                  <T size={24} weight={600} style={{ letterSpacing: -0.5 }}>{CATEGORIES.find((item) => item.id === category())?.name}</T>
                  <View style={{ flex: 1 }} />
                  <T size={11.5} tone="muted">{props.entries.filter((item) => item.category === category()).length} components</T>
                </Row>
                <T size={13} tone="muted">{CATEGORIES.find((item) => item.id === category())?.blurb}</T>
                <View style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
                  {props.entries.filter((item) => item.category === category()).map((item) => (
                    <PreviewCard entry={item} width={100 / columns - 1} onOpen={() => choose(item.id)} />
                  ))}
                </View>
              </Col>
            ) : (
              <Overview entries={props.entries} query={query()} setQuery={query.set} columns={columns} onSelect={choose} />
            )}
          </View>
        </Scroll>
      </Row>
    </Col>
  );
}
