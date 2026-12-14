import type { ComponentEntry } from "../types";
import {
  BannerDemo,
  Comments,
  ContextMenu,
  Form,
  Notifications,
  ProfileMenu,
  SearchInput,
  SetLimit,
  TooltipDemo,
} from "../../designme/forms-collab";

export const formsCollabEntries: ComponentEntry[] = [
  {
    id: "tooltip",
    name: "Tooltip",
    category: "forms",
    description: "Quiet labels on hover, with shortcuts and a richer preview card.",
    demo: TooltipDemo,
    hint: "Hover a tool, or press it, then point the tip to another side.",
    code: `import { Tooltip, IconButton } from "./designme";

<Tooltip label="Ask the agent" kbd="⌘J" placement="top" offset={8} arrow open>
  <IconButton icon="spark" label="Ask the agent" />
</Tooltip>`,
    tags: ["hover", "shortcut", "placement"],
    stageHeight: 250,
  },
  {
    id: "search-input",
    name: "Search input",
    category: "forms",
    description: "Search with scoped filters, recent queries and an agent answer.",
    demo: SearchInput,
    hint: "Type to filter; clear the box for recent searches.",
    code: `import { SearchInput } from "./designme";

<SearchInput
  items={[
    { label: "Pricing audit", source: "Figma", icon: "layers" },
    { label: "Discount rules", source: "Notion", icon: "file" },
  ]}
  recent={["pricing", "discount rules"]}
  placeholder="Search frames and docs"
  shortcut="⌘K"
  onSelect={(item) => open(item)}
/>`,
    tags: ["search", "filter", "recent"],
    stageHeight: 330,
  },
  {
    id: "form",
    name: "Form",
    category: "forms",
    description: "A project brief with inline checks and an agent that drafts the rest.",
    demo: Form,
    hint: "Leave a field empty to see the checks, or let the agent draft it.",
    code: `import { Form } from "./designme";

<Form
  title="New project brief"
  roles={["Designer", "Engineer", "Product manager"]}
  defaultValues={{ plan: "Team", notify: true }}
  onSubmit={(values) => createProject(values)}
/>`,
    tags: ["validation", "draft", "fields"],
    stageHeight: 430,
  },
  {
    id: "banner",
    name: "Banner",
    category: "collaboration",
    description: "An announcement on a tint of its tone, with its own line drawing.",
    demo: BannerDemo,
    hint: "Dismiss a banner and bring it back with Undo; open the schedule line.",
    code: `import { Banner } from "./designme";

<Banner
  tone="warning"
  icon="alert"
  title="Scheduled maintenance"
  description="Designme is read-only on Oct 27, 02:00–04:00 UTC."
  action={{ label: "View schedule", onPress: showSchedule }}
  secondary={{ label: "Learn more", onPress: showDetails }}
  dismissLabel="Dismiss announcement"
  onDismiss={dismiss}
/>`,
    tags: ["announcement", "dismiss", "tone"],
    stageHeight: 300,
  },
  {
    id: "comments",
    name: "Comments",
    category: "collaboration",
    description: "A design thread where you can @mention the agent and it replies.",
    demo: Comments,
    hint: "Reply with @agent to bring the agent in, then agree or resolve.",
    code: `import { Comments } from "./designme";

<Comments
  title="Pricing, frame 2"
  thread={thread}
  currentUser={{ name: "Maya Kim", initials: "MK", color: "l" }}
  onReply={(entry) => saveReply(entry)}
  onResolve={(resolved) => setResolved(resolved)}
/>`,
    tags: ["thread", "mention", "resolve"],
    stageHeight: 450,
  },
  {
    id: "notifications",
    name: "Notifications",
    category: "collaboration",
    description: "An inbox where agent updates and mentions arrive live.",
    demo: Notifications,
    hint: "Switch filters, open a row, or mark everything read.",
    code: `import { Notifications } from "./designme";

<Notifications
  title="Inbox"
  items={items}
  filters={[
    { value: "all", label: "All" },
    { value: "agent", label: "Agent" },
    { value: "mention", label: "Mentions" },
  ]}
  onOpen={(item) => openThread(item)}
  onItemsChange={(next) => saveInbox(next)}
/>`,
    tags: ["inbox", "unread", "filters"],
    stageHeight: 380,
  },
  {
    id: "profile-menu",
    name: "Profile menu",
    category: "collaboration",
    description: "The account menu behind an avatar: switch workspace, theme, shortcuts and sign out.",
    demo: ProfileMenu,
    hint: "Open the avatar, change your status, or show the shortcuts.",
    code: `import { ProfileMenu } from "./designme";

<ProfileMenu
  user={{ name: "Maya Kim", email: "maya@acme.dev", initials: "MK", color: "l" }}
  account={{ name: "Acme Labs", context: "Pricing, frame 2", initial: "A", tint: "b" }}
  items={[
    { key: "account", icon: "user", label: "Account settings", shortcut: "⌘," },
    { key: "workspace", icon: "settings", label: "Workspace settings", shortcut: "⌘⇧," },
  ]}
  theme="system"
  onThemeChange={(theme) => applyTheme(theme)}
  onSignOut={signOut}
/>`,
    tags: ["account", "workspace", "menu"],
    stageHeight: 360,
  },
  {
    id: "context-menu",
    name: "Context menu",
    category: "collaboration",
    description: "Right-click an agent reply for its actions, with a submenu that asks the agent about it.",
    demo: ContextMenu,
    hint: "Press the reply, or right-click it, for its menu.",
    code: `import { ContextMenu } from "./designme";

<ContextMenu
  agentName="Design agent"
  reply="Lifted the CTA 8px and kept the ripple."
  groups={[
    { key: "edit", items: [
      { key: "copy", icon: "copy", label: "Copy", shortcut: "⌘C" },
      { key: "quote", icon: "corner", label: "Quote reply", shortcut: "⌘⇧R" },
    ] },
    { key: "danger", items: [
      { key: "delete", icon: "trash", label: "Delete reply", danger: true, confirmLabel: "Press again to delete" },
    ] },
  ]}
  onSelect={(key) => runAction(key)}
/>`,
    tags: ["menu", "right-click", "danger"],
    stageHeight: 340,
  },
  {
    id: "set-limit",
    name: "Set limit",
    category: "product",
    description: "A monthly agent budget with a draggable cap and a forecast.",
    demo: SetLimit,
    hint: "Drag the cap or pick a preset; below spend it can't save.",
    code: `import { SetLimit } from "./designme";

<SetLimit
  title="Monthly agent budget"
  spent={128}
  forecast={184}
  defaultValue={200}
  min={50}
  max={400}
  presets={[100, 200, 400]}
  onSave={(cap) => saveLimit(cap)}
/>`,
    tags: ["budget", "cap", "slider"],
    stageHeight: 350,
  },
];
