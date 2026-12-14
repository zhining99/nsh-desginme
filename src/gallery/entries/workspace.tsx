import type { ComponentEntry } from "../types";
import {
  CommandPaletteDemo,
  FileExplorerDemo,
  KnowledgeSourcesDemo,
  RecurringJobsDemo,
  RunDrawerDemo,
  TeamMemoryDemo,
  ToolRailDemo,
  ToolsAndConnectionsDemo,
  ZoomBarDemo,
} from "../../designme/workspace";

export const workspaceEntries: ComponentEntry[] = [
  {
    id: "tool-rail",
    name: "Tool rail",
    category: "workspace",
    description: "A board's tools in one vertical rail: pick one, and its name and key show on hover.",
    demo: ToolRailDemo,
    hint: "Pick a tool; hover the rail for each name and key.",
    code: `import { ToolRail } from "./designme";

<ToolRail
  defaultActive={1}
  onChange={(tool) => console.log(tool.id)}
  onHover={(tool) => console.log(tool?.name)}
/>`,
    tags: ["navigation", "tools", "hover"],
    stageHeight: 280,
  },
  {
    id: "zoom-bar",
    name: "Zoom bar",
    category: "workspace",
    description: "Undo, redo, zoom and fit in one floating bar for a canvas.",
    demo: ZoomBarDemo,
    hint: "Step the zoom, open the presets, or fit the board.",
    code: `import { ZoomBar } from "./designme";

<ZoomBar
  defaultZoom={1}
  fitZoom={0.75}
  onChange={(zoom) => console.log(zoom)}
  onFit={() => console.log("fit")}
/>`,
    tags: ["canvas", "zoom", "presets"],
    stageHeight: 300,
  },
  {
    id: "run-drawer",
    name: "Run drawer",
    category: "workspace",
    description: "A workflow's run under its canvas: the steps, the log and the data.",
    demo: RunDrawerDemo,
    hint: "Fold the drawer, switch tabs, and watch the log stream.",
    code: `import { RunDrawer } from "./designme";

<RunDrawer
  title="Test run #2088"
  meta="5.1s · 8.1k"
  defaultOpen
  defaultTab="steps"
  onChange={(state) => console.log(state.tab, state.status)}
/>`,
    tags: ["run", "log", "streaming"],
    stageHeight: 400,
  },
  {
    id: "command-palette",
    name: "Command palette",
    category: "workspace",
    description: "Jump anywhere or hand a task to the agent from one box.",
    demo: CommandPaletteDemo,
    hint: "Type to filter; Enter runs the highlighted command.",
    code: `import { CommandPalette } from "./designme";

const commands = [
  { group: "Go to", label: "Inbox", icon: "message" },
  { group: "Create", label: "New page", icon: "plus" },
];

<CommandPalette
  commands={commands}
  placeholder="Search or ask"
  autoFocus
  onAction={(action) => console.log(action.kind, action.label)}
/>`,
    tags: ["search", "keyboard", "commands"],
    stageHeight: 400,
  },
  {
    id: "team-memory",
    name: "Team memory",
    category: "workspace",
    description: "What the agent remembers about your team, editable and removable.",
    demo: TeamMemoryDemo,
    hint: "Add a note, pin it, or forget it.",
    code: `import { TeamMemory } from "./designme";

<TeamMemory
  title="Team memory"
  notes={[
    { id: 1, text: "Headlines stay under eight words.", source: "Brand guide", tone: "p", pinned: true },
  ]}
  onChange={(notes) => console.log(notes.length)}
/>`,
    tags: ["memory", "notes", "sources"],
    stageHeight: 380,
  },
  {
    id: "tool-connections",
    name: "Tools and connections",
    category: "workspace",
    description: "The tools the agent can reach, and how much it may do with each.",
    demo: ToolsAndConnectionsDemo,
    hint: "Switch a tool off and on.",
    code: `import { ToolsAndConnections } from "./designme";

<ToolsAndConnections
  tools={[
    { id: "github", name: "GitHub", detail: "Repos and issues", on: true },
    { id: "slack", name: "Slack", detail: "Channels and threads", on: false },
  ]}
  onToggle={(tool, on) => console.log(tool.id, on)}
/>`,
    tags: ["tools", "connections", "status"],
    stageHeight: 300,
  },
  {
    id: "knowledge-sources",
    name: "Knowledge sources",
    category: "workspace",
    description: "The files, sites and folders the agent knows, and how far each is indexed.",
    demo: KnowledgeSourcesDemo,
    hint: "Reindex a source and watch its progress.",
    code: `import { KnowledgeSources } from "./designme";

<KnowledgeSources
  sources={[
    { id: "docs", name: "Product docs", kind: "web", count: 142, unit: "pages", done: 142, state: "ready", chunks: 1204 },
  ]}
  onReindex={(source) => console.log(source.id)}
/>`,
    tags: ["sources", "indexing", "progress"],
    stageHeight: 340,
  },
  {
    id: "recurring-jobs",
    name: "Recurring jobs",
    category: "workspace",
    description: "Tasks the agent runs on a schedule, with their last result and a switch.",
    demo: RecurringJobsDemo,
    hint: "Pause a schedule, or run one now.",
    code: `import { RecurringJobs } from "./designme";

<RecurringJobs
  jobs={[
    { id: "qa", name: "Weekly design QA", schedule: "Every Monday · 9:00", next: "Next in 2 days", enabled: true, result: "passed", icon: "calendar" },
  ]}
  onRun={(job) => console.log(job.id)}
/>`,
    tags: ["schedule", "jobs", "switches"],
    stageHeight: 300,
  },
  {
    id: "file-explorer",
    name: "File explorer",
    category: "workspace",
    description: "Project files, with the ones the agent touched marked.",
    demo: FileExplorerDemo,
    hint: "Open a folder, pick a file, or filter the tree.",
    code: `import { FileExplorer } from "./designme";

<FileExplorer
  files={[
    { name: "src", children: [{ name: "App.tsx", status: "M" }] },
    { name: "README.md" },
  ]}
  defaultOpen={["src"]}
  defaultSelected="src/App.tsx"
  onSelect={(file) => console.log(file.path)}
/>`,
    tags: ["files", "tree", "changes"],
    stageHeight: 400,
  },
];
