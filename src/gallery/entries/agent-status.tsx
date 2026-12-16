import { View } from "nsh";
import type { ComponentEntry } from "../types";
import {
  AgentRunTimeline,
  ApprovalQueue,
  ContextMeter,
  DelegationTree,
  ParallelAgents,
  ReasoningTrail,
  RunCost,
  StatusPillBarDemo,
  StatusPillDemo,
  StepLoader,
  Thinking,
  ThinkingStates,
  Toast,
  ToastStack,
  TraceView,
  WebSearch,
} from "../../designme/agent-status";

function ContextMeterDemo() {
  return (
    <View style={{ width: "100%", alignItems: "center", paddingTop: 150 }}>
      <ContextMeter />
    </View>
  );
}

export const agentStatusEntries: ComponentEntry[] = [
  {
    id: "status-pill",
    name: "Status pill",
    category: "agent-status",
    description: "One live line for what the agent is doing right now, with an optional file, count and action.",
    demo: StatusPillDemo,
    variants: [
      { label: "Live states", demo: StatusPillDemo },
      { label: "Bar", demo: StatusPillBarDemo },
    ],
    hint: "States fade; the working line shimmers while it runs.",
    code: `import { StatusPill } from "./designme";

<StatusPill
  state="working"
  label="Applying the discount"
  file={{ name: "PricingCard.tsx", type: "tsx" }}
  meta="3 of 4"
/>`,
    tags: ["live", "progress", "status"],
    stageHeight: 180,
  },
  {
    id: "thinking",
    name: "Thinking",
    category: "agent-status",
    description: "The live trace, written as the agent works, then folded away to one quiet line.",
    demo: Thinking,
    hint: "Click the header to fold the trace; it folds itself when the work ends.",
    code: `import { Thinking } from "./designme";

<Thinking
  open
  steps={[
    { label: "Open the brief", result: "6 frames", time: "1.3s" },
    { label: "Measure the cards", result: "Off the grid", time: "2.6s" },
  ]}
  title="Checking the pricing page"
/>`,
    tags: ["trace", "streaming"],
    stageHeight: 220,
  },
  {
    id: "reasoning-trail",
    name: "Reasoning trail",
    category: "agent-status",
    description: "The agent's plan, notes, sources and edits, gathered after it thinks.",
    demo: ReasoningTrail,
    hint: "Fold the header, then switch Plan, Notes, Sources and Edits.",
    code: `import { ReasoningTrail } from "./designme";

<ReasoningTrail
  defaultOpen
  defaultView={1}
  notes={["Tax is applied before the discount."]}
  sources={[{ title: "pricing.md", where: "internal", cite: 1 }]}
  onViewChange={(index) => console.log(index)}
/>`,
    tags: ["plan", "sources", "edits"],
    stageHeight: 420,
  },
  {
    id: "step-loader",
    name: "Step loader",
    category: "agent-status",
    description: "Named steps with a progress track and four loaders to pick from.",
    demo: StepLoader,
    hint: "Pick Radar, Dots, Ring or Bars; click the row to list every step.",
    code: `import { StepLoader } from "./designme";

<StepLoader
  steps={[
    { label: "Reading Figma frames", done: "Read 4 frames" },
    { label: "Matching tokens", done: "Matched 18 tokens" },
  ]}
  defaultLoader="radar"
  doneLabel="Ready for review"
/>`,
    tags: ["progress", "loader"],
    stageHeight: 240,
  },
  {
    id: "thinking-states",
    name: "Thinking states",
    category: "agent-status",
    description: "Six thinking indicators to pick from, each with a stepped status line, ready for a chat.",
    demo: ThinkingStates,
    hint: "Pick an indicator; the status line and its clock take turns.",
    code: `import { ThinkingStates } from "./designme";

<ThinkingStates
  variants={["orbit", "stream"]}
  lines={["Reading 3 files", "Drafting the answer"]}
  defaultVariant="stream"
  onVariantChange={(variant) => console.log(variant)}
/>`,
    tags: ["indicators", "status"],
    stageHeight: 280,
  },
  {
    id: "context-meter",
    name: "Context meter",
    category: "agent-status",
    description: "How full the context is and what fills it, with Compact to free room.",
    demo: ContextMeterDemo,
    hint: "Open the pill, hover a part, then compact or undo.",
    code: `import { ContextMeter } from "./designme";

<ContextMeter
  limit={64}
  parts={[
    { key: "system", name: "System", value: 12 },
    { key: "files", name: "Files", value: 24, items: "PricingCard.tsx 8.1k" },
  ]}
  defaultOpen
  compactAmount={12}
/>`,
    tags: ["context", "tokens"],
    stageHeight: 440,
  },
  {
    id: "run-cost",
    name: "Run cost",
    category: "agent-status",
    description: "Live credit and token spend, with a cap that pauses the run.",
    demo: RunCost,
    hint: "Watch the cap pause the run, then raise the cap to finish.",
    code: `import { RunCost } from "./designme";

<RunCost
  budget={2000}
  capAt={90}
  initialUsed={420}
  initialStatus="running"
  onAction={(status) => console.log(status)}
/>`,
    tags: ["cost", "cap"],
    stageHeight: 250,
  },
  {
    id: "toast",
    name: "Toast",
    category: "agent-status",
    description: "A background job in one toast, from start to finish, with steps and a stop button.",
    demo: Toast,
    hint: "Open the steps, then stop or close the job.",
    code: `import { Toast } from "./designme";

<Toast
  title="Making slides"
  lines={["Queued", "Reading the brief", "Writing 6 slides"]}
  steps={["Read the brief", "Outline the deck", "Draft the slides"]}
  doneMeta="12 slides · ready to open"
  onDismiss={() => console.log("closed")}
/>`,
    tags: ["notification", "job"],
    stageHeight: 190,
  },
  {
    id: "toast-stack",
    name: "Toast stack",
    category: "agent-status",
    description: "Agent notifications that stack, fan out on hover, and can be dismissed.",
    demo: ToastStack,
    hint: "Hover or focus the stack to fan it out; Escape dismisses a card.",
    code: `import { ToastStack } from "./designme";

<ToastStack
  notifications={[
    { title: "Draft ready", meta: "The answer is in the editor", tone: "ok", icon: "check-circle" },
    { title: "Making slides", meta: "4 of 6 slides", tone: "warn", icon: "sparkles" },
  ]}
  onDismiss={(item) => console.log(item.title)}
/>`,
    tags: ["stack", "notification"],
    stageHeight: 280,
  },
  {
    id: "parallel-agents",
    name: "Parallel agents",
    category: "agent-status",
    description: "Several agents working in parallel, each with its own lane, status and hand-offs.",
    demo: ParallelAgents,
    hint: "Pause all, or open a lane to see what it did.",
    code: `import { ParallelAgents } from "./designme";

<ParallelAgents
  agents={[
    { key: "scout", name: "Scout", initials: "SC", task: "Reading the pricing page", log: ["Opened 4 frames"] },
    { key: "writer", name: "Writer", initials: "WR", task: "Drafting the comparison", handoff: "to Checker" },
  ]}
  steps={3}
  onPausedChange={(paused) => console.log(paused)}
/>`,
    tags: ["swimlanes", "agents"],
    stageHeight: 260,
  },
  {
    id: "delegation-tree",
    name: "Delegation tree",
    category: "agent-status",
    description: "An orchestrator and its sub-agents, with cost and tokens rolled up per branch.",
    demo: DelegationTree,
    hint: "Fold a branch, select a row, or use the arrow keys.",
    code: `import { DelegationTree } from "./designme";

<DelegationTree
  nodes={[
    { id: "root", parent: null, name: "Orchestrator", task: "Plan the brief", status: "running", cost: 0.84, tokens: 4200 },
    { id: "research", parent: "root", name: "Research", task: "Market scan", status: "done", cost: 0.22, tokens: 1800 },
  ]}
  defaultSelected="research"
  onSelect={(node) => console.log(node?.id)}
/>`,
    tags: ["tree", "cost"],
    stageHeight: 290,
  },
  {
    id: "approval-queue",
    name: "Approval queue",
    category: "agent-status",
    description: "Every run that needs you, is running or is done, in one list.",
    demo: ApprovalQueue,
    hint: "Approve a run, then retry a failure.",
    code: `import { ApprovalQueue } from "./designme";

<ApprovalQueue
  rows={[
    { id: "pricing", title: "Pricing page rewrite", agent: "Orchestrator", group: "needs", detail: "Needs you · 2 min" },
    { id: "scan", title: "Weekly market scan", agent: "Research", group: "running", detail: "Running · 4 of 6" },
  ]}
  onAction={(row, action) => console.log(row.id, action)}
/>`,
    tags: ["approve", "queue"],
    stageHeight: 250,
  },
  {
    id: "trace-view",
    name: "Trace view",
    category: "agent-status",
    description: "One agent run as a waterfall of spans, with latency and tokens.",
    demo: TraceView,
    hint: "Open a span to see its input and output.",
    code: `import { TraceView } from "./designme";

<TraceView
  spans={[
    { name: "Agent run", kind: "model", start: 0, ms: 1240, tokens: "18.2k", detail: "The whole run", input: "Update pricing", output: "4 files changed" },
    { name: "Tool · fetch_page", kind: "tool", start: 29, ms: 2342, tokens: "1.4k", detail: "The fetch ran long", input: "GET /pricing", output: "8.4 kB", slow: true },
  ]}
  defaultSelected={0}
  onSelect={(index) => console.log(index)}
/>`,
    tags: ["trace", "waterfall"],
    stageHeight: 280,
  },
  {
    id: "web-search",
    name: "Web search",
    category: "agent-status",
    description: "The agent's searches as a trail: what it asked, what came back, what it read or skipped.",
    demo: WebSearch,
    hint: "Open a search, point at a source or a citation in the answer.",
    code: `import { WebSearch } from "./designme";

<WebSearch
  searches={[
    { query: "annual discount norms", results: 2, time: "0.9s", pages: [
      { title: "Annual plan discount guide", domain: "saastr.com", status: "read", cite: 1 },
      { title: "Subscription pricing", domain: "chargebee.com", status: "skimmed", cite: 2 },
    ] },
  ]}
  answerCitations={[1, 2]}
  defaultOpen
  onCitePress={(cite) => console.log(cite)}
/>`,
    tags: ["search", "sources"],
    stageHeight: 280,
  },
  {
    id: "agent-run-timeline",
    name: "Agent run timeline",
    category: "agent-status",
    description: "Every model and tool step of a run on one time axis.",
    demo: AgentRunTimeline,
    hint: "Watch the playhead sweep the run; hover a bar for its time and cost.",
    code: `import { AgentRunTimeline } from "./designme";

<AgentRunTimeline
  steps={[
    { label: "Plan the change", kind: "model", start: 0, duration: 8, cost: 0.03 },
    { label: "Read 6 files", kind: "tool", start: 6, duration: 12, cost: 0.02 },
  ]}
  duration={20}
  onStepHover={(step) => console.log(step.label)}
/>`,
    tags: ["timeline", "steps"],
    stageHeight: 250,
  },
];
