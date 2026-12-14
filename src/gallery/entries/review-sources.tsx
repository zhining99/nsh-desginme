import type { ComponentEntry } from "../types";
import {
  ActionCardsDemo,
  CitationHoverCardDemo,
  DecisionPromptDemo,
  InlineTextDiffDemo,
  PermissionGateDemo,
  PlanReviewDemo,
  SourceStackDemo,
  TerminalStreamDemo,
} from "../../designme/review-sources";

export const reviewSourcesEntries: ComponentEntry[] = [
  {
    id: "plan-review",
    name: "Plan review",
    category: "review",
    description: "Check the agent's plan, edit steps, then let it run.",
    demo: PlanReviewDemo,
    hint: "Tick steps out, edit a title, reply in a thread, then approve and watch the run.",
    code: `import { PlanReview } from "./designme";

<PlanReview
  title="Plan: redesign the pricing page"
  initialPhase="review"
  onApprove={(steps) => console.log("approved", steps.length)}
  onChange={(steps) => console.log("steps", steps)}
/>`,
    tags: ["plan", "approval", "steps"],
    stageHeight: 430,
  },
  {
    id: "permission-gate",
    name: "Permission gate",
    category: "review",
    description: "The agent asks before it touches something new.",
    demo: PermissionGateDemo,
    hint: "Pick scopes and a duration, then allow, revoke or undo the choice.",
    code: `import { PermissionGate } from "./designme";

<PermissionGate
  title="Allow the agent to edit Figma?"
  initialDuration="Session"
  expiresIn={30}
  onAllow={({ scopes }) => console.log("allowed", scopes)}
/>`,
    tags: ["permission", "scopes", "allow"],
    stageHeight: 330,
  },
  {
    id: "decision-prompt",
    name: "Decision prompt",
    category: "review",
    description: "The agent asks a few quick questions before it starts.",
    demo: DecisionPromptDemo,
    hint: "Pick with the number keys or a click; Enter confirms each question.",
    code: `import { DecisionPrompt } from "./designme";

<DecisionPrompt
  startDelayMs={600}
  onComplete={(answers) => console.log("answers", answers)}
/>`,
    tags: ["questions", "keyboard", "choices"],
    stageHeight: 330,
  },
  {
    id: "action-cards",
    name: "Action cards",
    category: "review",
    description: "What is waiting on you, each card with its button and a small picture of what it opens.",
    demo: ActionCardsDemo,
    hint: "Press a card: it runs, settles into its result, then returns.",
    code: `import { ActionCards } from "./designme";

<ActionCards
  title="Next steps"
  actions={[
    { id: "open", title: "Open file", detail: "src/checkout.tsx", icon: "file", tone: "pb" },
    { id: "test", title: "Run tests", detail: "42 tests · 6.1s", icon: "play", tone: "pm" },
  ]}
  onAction={(card) => console.log(card.id)}
/>`,
    tags: ["actions", "next steps", "press"],
    stageHeight: 280,
  },
  {
    id: "inline-text-diff",
    name: "Inline text diff",
    category: "review",
    description: "The agent's edits to a piece of copy, accepted or rejected one by one.",
    demo: InlineTextDiffDemo,
    hint: "Accept or reject a change, accept all, or fold the hunk away.",
    code: `import { InlineTextDiff } from "./designme";

<InlineTextDiff
  fileName="checkout.tsx"
  savedTo="Pricing v4"
  initialCollapsed={false}
  onDecision={(id, decision) => console.log(id, decision)}
/>`,
    tags: ["diff", "code", "accept"],
    stageHeight: 330,
  },
  {
    id: "terminal-stream",
    name: "Terminal stream",
    category: "sources",
    description: "Shell commands the agent runs, with their output as it streams in.",
    demo: TerminalStreamDemo,
    hint: "Stop the stream, copy the log, or run it again.",
    code: `import { TerminalStream } from "./designme";

<TerminalStream
  cwd="~/acme/web"
  intervalMs={350}
  onComplete={(lines) => console.log("done", lines.length)}
/>`,
    tags: ["terminal", "streaming", "output"],
    stageHeight: 300,
  },
  {
    id: "citation-hover-card",
    name: "Citation hover card",
    category: "sources",
    description: "Hover a citation to see the exact passage it came from.",
    demo: CitationHoverCardDemo,
    hint: "Point at, focus or press a citation to open its source card.",
    code: `import { CitationHoverCard } from "./designme";

<CitationHoverCard
  initialOpen={0}
  onOpenChange={(index) => console.log("source", index)}
  onOpenSource={(source) => console.log("open", source.title)}
/>`,
    tags: ["citations", "sources", "hover"],
    stageHeight: 350,
  },
  {
    id: "source-stack",
    name: "Source stack",
    category: "sources",
    description: "Everything the agent read, folded into one quiet pill.",
    demo: SourceStackDemo,
    hint: "Hover to fan the stack, click a card for its list, and filter the sources.",
    code: `import { SourceStack } from "./designme";

<SourceStack
  initialSelected={0}
  initialFilter="all"
  autoOpenDelayMs={600}
  onSelect={(source) => console.log(source.title)}
  onOpenChange={(open) => console.log("list", open)}
/>`,
    tags: ["sources", "filter", "stack"],
    stageHeight: 400,
  },
];
