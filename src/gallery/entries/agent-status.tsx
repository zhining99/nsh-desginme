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

<Thinking />`,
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

<ReasoningTrail />`,
    tags: ["plan", "sources", "edits"],
    stageHeight: 230,
  },
  {
    id: "step-loader",
    name: "Step loader",
    category: "agent-status",
    description: "Named steps with a progress track and four loaders to pick from.",
    demo: StepLoader,
    hint: "Pick Radar, Dots, Ring or Bars; click the row to list every step.",
    code: `import { StepLoader } from "./designme";

<StepLoader />`,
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

<ThinkingStates />`,
    tags: ["indicators", "status"],
    stageHeight: 280,
  },
  {
    id: "context-meter",
    name: "Context meter",
    category: "agent-status",
    description: "How full the context is and what fills it, with Compact to free room.",
    demo: ContextMeter,
    hint: "Open the pill, hover a part, then compact or undo.",
    code: `import { ContextMeter } from "./designme";

<ContextMeter />`,
    tags: ["context", "tokens"],
    stageHeight: 200,
  },
  {
    id: "run-cost",
    name: "Run cost",
    category: "agent-status",
    description: "Live credit and token spend, with a cap that pauses the run.",
    demo: RunCost,
    hint: "Watch the cap pause the run, then raise the cap to finish.",
    code: `import { RunCost } from "./designme";

<RunCost />`,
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

<Toast />`,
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

<ToastStack />`,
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

<ParallelAgents />`,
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

<DelegationTree />`,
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

<ApprovalQueue />`,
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

<TraceView />`,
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

<WebSearch />`,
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

<AgentRunTimeline />`,
    tags: ["timeline", "steps"],
    stageHeight: 250,
  },
];
