import type { ComponentEntry } from "../types";
import {
  AnswerActionBarDemo,
  AttachmentTrayDemo,
  ComposerDemo,
  FeedbackSheetDemo,
  LiveAnswerDemo,
  ModelPickerDemo,
  ResponseVersionsDemo,
} from "../../designme/conversation";

export const conversationEntries: ComponentEntry[] = [
  {
    id: "live-answer",
    name: "Live answer",
    category: "conversation",
    description: "Answers that stream in with numbered sources and next steps.",
    demo: LiveAnswerDemo,
    hint: "Hover a citation, open the sources, or ask a follow-up.",
    code: `import { LiveAnswer } from "./designme";

<LiveAnswer
  question="Where are people dropping off in onboarding?"
  answer="Most people leave at the workspace step [1]."
  sources={[{ n: 1, mark: "F", title: "Funnel data", detail: "Amplitude, last 30 days" }]}
  followUps={["Show the drop-off by device"]}
  thoughts={["Read the funnel for the last 30 days"]}
  onFollowUp={(next) => ask(next)}
/>`,
    tags: ["streaming", "citations", "sources"],
    stageHeight: 400,
  },
  {
    id: "composer",
    name: "Composer",
    category: "conversation",
    description: "Message input with attachments, what to work on, a mode and dictation.",
    demo: ComposerDemo,
    hint: "Type, attach a file, switch what it works on, or dictate.",
    code: `import { Composer } from "./designme";

<Composer
  placeholder="Ask the design agent, or attach a frame"
  defaultContext="Pricing page"
  defaultMode="Chat"
  value={draft}
  attachments={[{ key: "brief", label: "brand-guide.pdf" }]}
  onChange={setDraft}
  onSend={(message) => send(message)}
/>`,
    tags: ["input", "attachments", "voice"],
    stageHeight: 430,
  },
  {
    id: "answer-action-bar",
    name: "Answer action bar",
    category: "conversation",
    description: "Copy, regenerate, rate and listen to an answer from one row under it.",
    demo: AnswerActionBarDemo,
    hint: "Copy, page versions, rate with a reason, or listen.",
    code: `import { AnswerActionBar } from "./designme";

<AnswerActionBar
  question="How much does the annual plan save?"
  versions={[{ text: "The annual plan saves 20%.", meta: "Sonnet 5.5 · 6.2s" }]}
  reasons={["Wrong numbers", "Not our tone"]}
  onRate={(rating, reason) => noteFeedback(rating, reason)}
/>`,
    tags: ["copy", "rating", "audio"],
    stageHeight: 340,
  },
  {
    id: "response-versions",
    name: "Response versions",
    category: "conversation",
    description: "Regenerate an answer and flip between versions.",
    demo: ResponseVersionsDemo,
    hint: "Page between versions or regenerate a new one.",
    code: `import { ResponseVersions } from "./designme";

<ResponseVersions
  prompt="Why are people leaving onboarding?"
  versions={[
    "Most people leave at the workspace step.",
    "The workspace step loses 41% on mobile.",
  ]}
  onVersionChange={(index) => show(index)}
/>`,
    tags: ["versions", "regenerate"],
    stageHeight: 280,
  },
  {
    id: "model-picker",
    name: "Model picker",
    category: "conversation",
    description: "Pick a model by speed, quality and cost, and how hard it thinks.",
    demo: ModelPickerDemo,
    hint: "Pick a model and watch the meters; set how hard it thinks.",
    code: `import { ModelPicker } from "./designme";

<ModelPicker defaultModel="sonnet" defaultEffort={2} onModelChange={(model) => setModel(model)} />`,
    tags: ["models", "settings", "effort"],
    stageHeight: 500,
  },
  {
    id: "attachment-tray",
    name: "Attachment tray",
    category: "conversation",
    description: "Drop files for the agent and watch each one upload.",
    demo: AttachmentTrayDemo,
    hint: "Add a sample file, remove one, or send from the compact composer.",
    code: `import { AttachmentTray } from "./designme";

<AttachmentTray
  files={[
    { id: "guide", name: "brand-guide.pdf", size: 1800000, progress: 100, detail: "12 pages" },
    { id: "shot", name: "hero-shot.png", size: 640000, progress: 34 },
  ]}
  onAdd={(files) => upload(files)}
  onRemove={(file) => deleteFile(file.id)}
  onSend={(text) => askAboutFiles(text)}
/>`,
    tags: ["files", "upload"],
    stageHeight: 400,
  },
  {
    id: "feedback-sheet",
    name: "Feedback sheet",
    category: "conversation",
    description: "Rate an answer and tell the agent what missed.",
    demo: FeedbackSheetDemo,
    hint: "Thumbs down opens the reasons; pick a few and send.",
    code: `import { FeedbackSheet } from "./designme";

<FeedbackSheet
  answer="I tightened the hero spacing to 24px."
  reasons={["Wrong spacing", "Ignored my tokens"]}
  onSubmit={(feedback) => saveFeedback(feedback)}
/>`,
    tags: ["rating", "feedback"],
    stageHeight: 420,
  },
];
