import type { ComponentEntry } from "../types";
import {
  DatePickerDemo,
  EventCalendarDemo,
  HealthScoreDemo,
  LineChartDemo,
  MeetingCardDemo,
  SegmentedControlCountsDemo,
  SegmentedControlDemo,
  StatCardsDemo,
} from "../../designme/charts-dates";

export const chartsDatesEntries: ComponentEntry[] = [
  {
    id: "line-chart",
    name: "Line chart",
    category: "charts",
    description: "This period against the one before, with a range switch, toggles and a readout that follows the pointer.",
    demo: LineChartDemo,
    hint: "Hover or tap a point for the readout; switch 7d, 30d or 90d to watch the line draw in.",
    code: `import { LineChart } from "./designme";

<LineChart title="Active editors" />`,
    tags: ["chart", "canvas", "live"],
    stageHeight: 360,
  },
  {
    id: "health-score",
    name: "Health score",
    category: "charts",
    description: "An account's health: a score ring, the three factors behind it, and the agent's next move.",
    demo: HealthScoreDemo,
    hint: "Open a factor for its detail; send the nudge and the score recovers.",
    code: `import { HealthScore } from "./designme";

<HealthScore
  name="Northwind"
  segment="Mid-market, Asia Pacific"
  period="30 days"
/>`,
    tags: ["score", "gauge", "account"],
    stageHeight: 500,
  },
  {
    id: "stat-cards",
    name: "Stat cards",
    category: "charts",
    description: "Three headline numbers with their change and a sparkline; pick one for its detail.",
    demo: StatCardsDemo,
    hint: "Pick a card; its sparkline draws in and the detail line follows.",
    code: `import { StatCards } from "./designme";

<StatCards />`,
    tags: ["numbers", "sparkline", "canvas"],
    stageHeight: 300,
  },
  {
    id: "date-picker",
    name: "Date picker",
    category: "dates",
    description: "A date field that opens a calendar, with a range, a time and Apply.",
    demo: DatePickerDemo,
    hint: "Pick a start and an end, change the time, then Apply. The field folds the calendar away.",
    code: `import { DatePicker } from "./designme";

<DatePicker initialMonth={{ y: 2026, m: 11 }} />`,
    tags: ["calendar", "range", "form"],
    stageHeight: 480,
  },
  {
    id: "segmented-control",
    name: "Segmented control",
    category: "dates",
    description: "Switch between views of the same thing, with a sliding indicator and counts.",
    demo: SegmentedControlDemo,
    variants: [
      { label: "Default", demo: SegmentedControlDemo },
      { label: "With counts", demo: SegmentedControlCountsDemo },
    ],
    hint: "Pick a segment; the knob glides and the panel under it changes.",
    code: `import { SegmentedControl } from "./designme";

<SegmentedControl
  options={[{ label: "Day" }, { label: "Week" }, { label: "Month" }]}
  onChange={(index) => setView(index)}
/>`,
    tags: ["switch", "tabs", "counts"],
    stageHeight: 320,
  },
  {
    id: "event-calendar",
    name: "Event calendar",
    category: "dates",
    description: "A week of timed events, with a now line and a details card on press.",
    demo: EventCalendarDemo,
    hint: "Pick a day, then press an event for its time, people and Join.",
    code: `import { EventCalendar } from "./designme";

<EventCalendar title="Dec 14 – 18, 2026" />`,
    tags: ["calendar", "week", "events"],
    stageHeight: 430,
  },
  {
    id: "meeting-card",
    name: "Meeting card",
    category: "dates",
    description: "The next meeting from countdown to wrap-up, with its agenda, your RSVP and Join.",
    demo: MeetingCardDemo,
    hint: "Change your RSVP and press Join; the time already gone is hatched out.",
    code: `import { MeetingCard } from "./designme";

<MeetingCard
  title="Pricing review"
  date="Wed, Dec 16"
  start="10:30"
  end="11:15"
/>`,
    tags: ["meeting", "rsvp", "join"],
    stageHeight: 400,
  },
];
