import type { ComponentEntry } from "./types";
import { conversationEntries } from "./entries/conversation";
import { agentStatusEntries } from "./entries/agent-status";
import { reviewSourcesEntries } from "./entries/review-sources";
import { workspaceEntries } from "./entries/workspace";
import { chartsDatesEntries } from "./entries/charts-dates";
import { formsCollabEntries } from "./entries/forms-collab";

/** Every gallery entry, one per component, in library order. */
export const ENTRIES: ComponentEntry[] = [
  ...conversationEntries,
  ...agentStatusEntries,
  ...reviewSourcesEntries,
  ...workspaceEntries,
  ...chartsDatesEntries,
  ...formsCollabEntries,
];
