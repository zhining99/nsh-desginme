import type { Component } from "nsh";

export type CategoryId =
  | "conversation"
  | "agent-status"
  | "review"
  | "sources"
  | "workspace"
  | "charts"
  | "dates"
  | "forms"
  | "collaboration"
  | "product";

export interface Category {
  id: CategoryId;
  /** The numbered section in the library, as designme writes it. */
  number: string;
  name: string;
  blurb: string;
  group: "Agent components" | "App basics";
}

export const CATEGORIES: Category[] = [
  { id: "conversation", number: "01", name: "Conversation", group: "Agent components", blurb: "Everything for asking, answering and replying, by text or by voice." },
  { id: "agent-status", number: "02", name: "Agent status", group: "Agent components", blurb: "Show what the agent is doing, how far along it is, and what it is working with." },
  { id: "review", number: "03", name: "Review and approve", group: "Agent components", blurb: "Moments where a person checks, steers or signs off on the agent's work." },
  { id: "sources", number: "04", name: "Sources and output", group: "Agent components", blurb: "Where answers came from, and the raw work as it streams back." },
  { id: "workspace", number: "05", name: "Workspace", group: "Agent components", blurb: "The rails, drawers, palettes and trees that hold an agent product together." },
  { id: "charts", number: "06", name: "Charts and tables", group: "App basics", blurb: "The numbers around the agent: trends, health and totals." },
  { id: "dates", number: "07", name: "Dates", group: "App basics", blurb: "Pick a day, a range or a view, and put a meeting on the calendar." },
  { id: "forms", number: "08", name: "Forms and inputs", group: "App basics", blurb: "Search, ask and collect what the agent needs to know." },
  { id: "collaboration", number: "09", name: "Collaboration", group: "App basics", blurb: "Banners, comments, notifications and the menus around a shared workspace." },
  { id: "product", number: "10", name: "Product", group: "App basics", blurb: "The small controls that set the product's own limits." },
];

export interface Variant {
  label: string;
  demo: Component;
}

/** One component in the gallery: a live demo, its variants, and how to use it. */
export interface ComponentEntry {
  id: string;
  name: string;
  category: CategoryId;
  description: string;
  demo: Component;
  variants?: Variant[];
  /** What a person can do in the stage, in the designme voice. */
  hint?: string;
  /** A compact usage example, written against this library's exports. */
  code: string;
  tags?: string[];
  /** Gives the stage more (or less) room than the usual 360 points. */
  stageHeight?: number;
}
