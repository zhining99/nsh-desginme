// Test-only parent app: drives the controlled APIs with live signals, the way
// nsh-agent-chat drives them with its own state. Not part of the npm package.
import { mount, signal, View } from "nsh";
import { Col, Pill, Row, T } from "./src/primitives";
import { ui } from "./src/theme";
import {
  Composer,
  type ComposerAttachment,
  type ComposerOption,
} from "./src/designme/conversation";
import {
  ReasoningTrail,
  type ReasoningPlanStep,
} from "./src/designme/agent-status";
import {
  DecisionPrompt,
  TerminalStream,
  type DecisionAnswer,
  type DecisionQuestion,
  type TermLine,
  type TerminalState,
} from "./src/designme/review-sources";

const route = signal("composer");

function Nav() {
  return (
    <Row gap={6} wrap>
      {["composer", "composer-hidden", "trail", "decision", "terminal", "terminal-demo"].map((name) => (
        <Pill size="sm" variant={route() === name ? "primary" : "line"} accessibilityLabel={`Route ${name}`} onPress={() => route.set(name)}>
          {name}
        </Pill>
      ))}
    </Row>
  );
}

function ComposerHarness() {
  const value = signal("from parent");
  const running = signal<boolean | undefined>(false);
  const files = signal<ComposerAttachment[]>([]);
  const contexts = signal<ComposerOption[]>([{ value: "Parent context" }]);
  const modes = signal<ComposerOption[]>([{ value: "Parent mode" }]);
  const chrome = signal(true);
  const slot = signal("Model: Haiku");
  const sent = signal("none");
  const stopped = signal(false);
  return (
    <Col gap={8}>
      <Nav />
      <T size={12}>{`SENT:${sent()}`}</T>
      <T size={12}>{`STOPPED:${stopped()}`}</T>
      <Row gap={6} wrap>
        <Pill size="sm" accessibilityLabel="Set value" onPress={() => value.set("replaced by parent")}>Set value</Pill>
        <Pill size="sm" accessibilityLabel="Clear value" onPress={() => value.set("")}>Clear value</Pill>
        <Pill size="sm" accessibilityLabel="Running true" onPress={() => running.set(true)}>Running true</Pill>
        <Pill size="sm" accessibilityLabel="Running false" onPress={() => running.set(false)}>Running false</Pill>
        <Pill size="sm" accessibilityLabel="Attach file" onPress={() => files.set([{ key: "spec", label: "spec.pdf" }])}>Attach file</Pill>
        <Pill size="sm" accessibilityLabel="Hide demo" onPress={() => { contexts.set([]); modes.set([]); chrome.set(false); }}>Hide demo</Pill>
        <Pill size="sm" accessibilityLabel="Slot model" onPress={() => slot.set("Model: Sonnet")}>Slot model</Pill>
      </Row>
      <Composer
        value={value()}
        onChange={(next) => value.set(next)}
        running={running()}
        onStop={() => stopped.set(true)}
        onSend={(message) => sent.set(message.text)}
        contexts={contexts()}
        modes={modes()}
        attachments={files()}
        showAttachments={chrome()}
        showMic={chrome()}
        toolbar={<T size={12}>TOOLBAR SLOT</T>}
        beforeSend={<T testID="before-send" size={12}>{slot()}</T>}
        footerStart={<T size={12}>FOOTER START</T>}
        footerEnd={<T size={12}>FOOTER END</T>}
        maxWidth="100%"
      />
    </Col>
  );
}

function HiddenComposerHarness() {
  const sent = signal("none");
  return (
    <Col gap={8}>
      <Nav />
      <T size={12}>{`SENT:${sent()}`}</T>
      <Composer
        showThread={false}
        showAttachments={false}
        showMic={false}
        contexts={[]}
        modes={[]}
        attachments={[]}
        onSend={(message) => sent.set(message.text)}
      />
    </Col>
  );
}

const EXPLICIT_PLAN: ReasoningPlanStep[] = [
  { label: "Finished step", detail: "100%", state: "done", result: "done result" },
  { label: "Current step", detail: "in progress", state: "now", result: "now result" },
  { label: "Queued step", detail: "later", state: "next", result: "next result" },
];

function TrailHarness() {
  const running = signal<boolean | undefined>(true);
  const seconds = signal<number | undefined>(42);
  const view = signal(1);
  const open = signal(true);
  const showTabs = signal(true);
  const explicit = signal(false);
  const taps = signal("none");
  return (
    <Col gap={8}>
      <Nav />
      <T size={12}>{`TAPS:${taps()}`}</T>
      <Row gap={6} wrap>
        <Pill size="sm" accessibilityLabel="Trail running false" onPress={() => running.set(false)}>Running false</Pill>
        <Pill size="sm" accessibilityLabel="Trail running true" onPress={() => running.set(true)}>Running true</Pill>
        <Pill size="sm" accessibilityLabel="Set seconds" onPress={() => seconds.set(87)}>Set seconds</Pill>
        <Pill size="sm" accessibilityLabel="Trail view 2" onPress={() => view.set(2)}>View 2</Pill>
        <Pill size="sm" accessibilityLabel="Trail close" onPress={() => open.set(false)}>Close</Pill>
        <Pill size="sm" accessibilityLabel="Trail open" onPress={() => open.set(true)}>Open</Pill>
        <Pill size="sm" accessibilityLabel="Trail tabs off" onPress={() => { showTabs.set(false); view.set(0); }}>Tabs off</Pill>
        <Pill size="sm" accessibilityLabel="Explicit plan" onPress={() => { explicit.set(true); view.set(0); }}>Explicit plan</Pill>
      </Row>
      <ReasoningTrail
        running={running()}
        seconds={seconds()}
        view={view()}
        open={open()}
        showTabs={showTabs()}
        plan={explicit() ? EXPLICIT_PLAN : undefined}
        title="Controlled reasoning"
        doneTitle="Done controlled"
        onViewChange={(i) => { view.set(i); taps.set(`view:${i}`); }}
        onOpenChange={(next) => taps.set(`open:${next}`)}
      />
    </Col>
  );
}

const APPROVAL: DecisionQuestion[] = [{
  label: "Corners",
  question: "How rounded?",
  description: "Pick one shape",
  options: [{ label: "Soft, 12pt", value: "soft" }, { label: "Square", value: "square" }],
}];
const QUESTIONNAIRE: DecisionQuestion[] = [
  {
    label: "Scope",
    question: "What should change?",
    description: "Pick several and add a note",
    multiple: true,
    allowFreeform: true,
    required: false,
    options: [{ label: "Alpha" }, { label: "Beta" }],
  },
  { label: "Timing", question: "When?", options: [{ label: "Now" }, { label: "Later" }] },
];
const FREE_TEXT: DecisionQuestion[] = [{
  label: "Reason", question: "Why?", allowFreeform: true, options: [],
}];

function DecisionHarness() {
  const questions = signal(QUESTIONNAIRE);
  const index = signal(0);
  const answers = signal<DecisionAnswer[]>([]);
  const done = signal(false);
  const status = signal("none");
  const cancelled = signal(false);
  const choices = () => answers().map((answer) => answer.chosen.join("+")).join("|");
  const freeforms = () => answers().map((answer) => answer.freeform ?? "").join("|");
  return (
    <Col gap={8}>
      <Nav />
      <T size={12}>{`CHOICES:${choices()}`}</T>
      <T size={12}>{`FREEFORM:${freeforms()}`}</T>
      <T size={12}>{`CANCELLED:${cancelled()}`}</T>
      <Row gap={6} wrap>
        <Pill size="sm" accessibilityLabel="Use approval" onPress={() => { questions.set(APPROVAL); index.set(0); answers.set([]); done.set(false); }}>Approval</Pill>
        <Pill size="sm" accessibilityLabel="Use questionnaire" onPress={() => { questions.set(QUESTIONNAIRE); index.set(0); answers.set([]); done.set(false); }}>Questionnaire</Pill>
        <Pill size="sm" accessibilityLabel="Use free text" onPress={() => { questions.set(FREE_TEXT); index.set(0); answers.set([]); done.set(false); }}>Free text</Pill>
        <Pill size="sm" accessibilityLabel="Decision done" onPress={() => done.set(true)}>Done</Pill>
        <Pill size="sm" accessibilityLabel="Decision index 1" onPress={() => index.set(1)}>Index 1</Pill>
      </Row>
      <DecisionPrompt
        questions={questions()}
        index={index()}
        answers={answers()}
        done={done()}
        onChosenChange={(next) => answers.set(next)}
        onIndexChange={(next) => index.set(next)}
        onComplete={() => done.set(true)}
        onCancel={() => cancelled.set(true)}
        cancelLabel="Abort"
        submitLabel="Submit"
      />
    </Col>
  );
}

const LINES: TermLine[] = [
  { text: "$ npm run build", tone: "cmd" },
  { text: "> build started", tone: "dim" },
  { text: "✓ 42 modules transformed.", tone: "ok" },
  { text: "✓ built in 6.1s", tone: "ok" },
];

function TerminalHarness() {
  const lines = signal(LINES.slice(0, 3));
  const shown = signal(2);
  const state = signal<TerminalState>("running");
  const events = signal("none");
  return (
    <Col gap={8}>
      <Nav />
      <T size={12}>{`EVENTS:${events()}`}</T>
      <Row gap={6} wrap>
        <Pill size="sm" accessibilityLabel="Shown 3" onPress={() => shown.set(3)}>Shown 3</Pill>
        <Pill size="sm" accessibilityLabel="Shown 4" onPress={() => shown.set(4)}>Shown 4</Pill>
        <Pill size="sm" accessibilityLabel="State passed" onPress={() => state.set("passed")}>Passed</Pill>
        <Pill size="sm" accessibilityLabel="State stopped" onPress={() => state.set("stopped")}>Stopped</Pill>
        <Pill size="sm" accessibilityLabel="Add line" onPress={() => lines.set([...lines(), LINES[3]])}>Add line</Pill>
      </Row>
      <TerminalStream
        testID="terminal-stream"
        lines={lines()}
        shown={shown()}
        state={state()}
        autoPlay={false}
        onStop={() => events.set("stop")}
        onRun={() => events.set("run")}
        onLine={(line, i) => events.set(`line:${i}`)}
        onComplete={() => events.set("complete")}
      />
      <View testID="contrast-surface" style={{ backgroundColor: ui().c.surface, padding: 8, gap: 4 }}>
        <T tone="faint">faint sample</T>
        <T tone="muted">muted sample</T>
        <T tone="accent">accent sample</T>
      </View>
    </Col>
  );
}

function TerminalDemoHarness() {
  return (
    <Col gap={8}>
      <Nav />
      <TerminalStream lines={LINES} intervalMs={300} />
    </Col>
  );
}

function Harness() {
  return (
    <Col gap={8} style={{ padding: 12 }}>
      <If when={route() === "composer"} else={
        <If when={route() === "composer-hidden"} else={
          <If when={route() === "trail"} else={
            <If when={route() === "decision"} else={
              <If when={route() === "terminal"} else={<TerminalDemoHarness />}>
                <TerminalHarness />
              </If>
            }>
              <DecisionHarness />
            </If>
          }>
            <TrailHarness />
          </If>
        }>
          <HiddenComposerHarness />
        </If>
      }>
        <ComposerHarness />
      </If>
    </Col>
  );
}

mount(Harness);
