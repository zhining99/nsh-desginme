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

<LineChart
  title="Active editors"
  height={170}
  initialRange="30d"
  ranges={[
    { key: "7d", label: "7d", labels: week, current: weekNow, previous: weekBefore },
    { key: "30d", label: "30d", labels: month, current: monthNow, previous: monthBefore },
  ]}
  onRangeChange={(range) => setRange(range.key)}
/>`,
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
  score={74}
  previousScore={79}
  factors={factors}
  initialOpen="billing"
  onNudge={() => sendNudge()}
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

<StatCards
  title="Workspace"
  period="Last 30 days"
  stats={[
    { label: "Agent runs", value: 1284, delta: 12.4, points: [42, 48, 44, 55, 63, 72, 81, 88], icon: "spark" },
    { label: "Hours saved", value: 342, delta: 8.1, points: [24, 28, 31, 34, 37, 42, 46], icon: "clock" },
    { label: "Success rate", value: 97, suffix: "%", delta: 0.6, points: [88, 90, 92, 94, 96, 97], icon: "ok" },
  ]}
  initialSelected={0}
  onSelect={(index, stat) => setSelected(stat.label)}
/>`,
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

<DatePicker
  initialMonth={{ y: 2026, m: 11 }}
  initialStart={{ y: 2026, m: 11, d: 7 }}
  initialEnd={{ y: 2026, m: 11, d: 11 }}
  initialTime="10:00 AM"
  onChange={(range) => setRange(range)}
  onApply={(range) => schedule(range)}
/>`,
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
  options={[
    { icon: "list", accessibilityLabel: "List" },
    { icon: "cal", accessibilityLabel: "Calendar" },
  ]}
  initial={1}
  label="View"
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

<EventCalendar
  title="Dec 14 – 18, 2026"
  days={[
    { date: 14, weekday: "Mon" },
    { date: 15, weekday: "Tue" },
    { date: 16, weekday: "Wed", today: true },
  ]}
  events={events}
  initialDay={2}
  now={11.33}
  onDayChange={(index) => setDay(index)}
  onEventSelect={(event) => setSelected(event)}
  onJoin={(event) => join(event.id)}
/>`,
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
  statusLabel="Live · 33 min left"
  people={people}
  agenda={agenda}
  initialRsvp="going"
  onRsvpChange={(rsvp) => setRsvp(rsvp)}
  onJoin={() => join()}
/>`,
    tags: ["meeting", "rsvp", "join"],
    stageHeight: 400,
  },
];
