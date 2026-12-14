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

<ToolRail />`,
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

<ZoomBar defaultZoom={1} />`,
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

<RunDrawer />`,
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

<CommandPalette />`,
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

<TeamMemory />`,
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

<ToolsAndConnections />`,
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

<KnowledgeSources />`,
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

<RecurringJobs />`,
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

<FileExplorer />`,
    tags: ["files", "tree", "changes"],
    stageHeight: 400,
  },
];
