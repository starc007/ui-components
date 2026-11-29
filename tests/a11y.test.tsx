import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import type { ReactElement } from "react";

import { AgentActivity } from "@/components/agents/agent-activity";
import { ApprovalCard, type ApprovalCardQuestion } from "@/components/agents/approval-card";
import { Citation, Citations } from "@/components/agents/citations";
import { CodeBlock } from "@/components/agents/code-block";
import { FileDiff } from "@/components/agents/file-diff";
import { ImageGeneration } from "@/components/agents/image-generation";
import { AgentProgress } from "@/components/agents/loading-states/agent-progress";
import { ReasoningText } from "@/components/agents/loading-states/reasoning-text";
import { ThinkingShimmer } from "@/components/agents/loading-states/thinking-shimmer";
import {
  Message,
  MessageContent,
} from "@/components/agents/message";
import {
  MessageBubble,
  MessageBubbleCollapsible,
  MessageBubbleContent,
} from "@/components/agents/message-bubble";
import { MessageScroller } from "@/components/agents/message-scroller";
import { PromptInput } from "@/components/agents/prompt-input";
import { StreamingResponse } from "@/components/agents/streaming-response";
import { TodoList } from "@/components/agents/todo-list";
import { ToolApproval } from "@/components/agents/tool-approval";
import { ToolResult } from "@/components/agents/tool-result";
import {
  AdaptiveStepper,
  AdaptiveStepperDecrement,
  AdaptiveStepperIncrement,
  AdaptiveStepperValue,
} from "@/components/motion/adaptive-stepper";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import {
  AnimatedSidebar,
  AnimatedSidebarContent,
  AnimatedSidebarProvider,
  AnimatedSidebarTrigger,
} from "@/components/motion/animated-sidebar";
import { AttachmentUpload } from "@/components/motion/attachment-upload";
import { BloomMenu } from "@/components/motion/bloom-menu";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { BounceSidebar } from "@/components/motion/bounce-sidebar";
import { Button } from "@/components/motion/button";
import { CardFolder } from "@/components/motion/card-folder";
import {
  CenterMorphModal,
  CenterMorphModalContent,
  CenterMorphModalTrigger,
} from "@/components/motion/center-morph-modal";
import { Checkbox } from "@/components/motion/checkbox";
import { ChromaticTextReveal } from "@/components/motion/chromatic-text-reveal";
import { CommandPalette } from "@/components/motion/command-palette";
import {
  FileTree,
  FileTreeFile,
  FileTreeFolder,
} from "@/components/motion/file-tree";
import { FlightSeatMap } from "@/components/motion/flight-seat-map";
import { Input } from "@/components/motion/input";
import {
  ROUNDS as KNOCKOUT_WHEEL_ROUNDS,
  KnockoutWheel,
} from "@/components/motion/knockout-wheel";
import { LiquidActionMenu } from "@/components/motion/liquid-action-menu";
import { Marquee } from "@/components/motion/marquee";
import { MorphingModal } from "@/components/motion/morphing-modal";
import { MorphingSearch } from "@/components/motion/morphing-search";
import {
  MultiSelect,
  MultiSelectContent,
  MultiSelectInput,
  MultiSelectItem,
  MultiSelectList,
  MultiSelectTrigger,
  MultiSelectValue,
} from "@/components/motion/multi-select";
import { Parallax } from "@/components/motion/parallax";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/motion/popover";
import { PreviewRail } from "@/components/motion/preview-rail";
import { ProjectFolder } from "@/components/motion/project-folder";
import { PullToRefresh } from "@/components/motion/pull-to-refresh";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import { RadioGroup, RadioGroupItem } from "@/components/motion/radio";
import { RangeSlider } from "@/components/motion/range-slider";
import { BubbleSlider } from "@/components/motion/range-slider-bubble";
import { FluidSlider } from "@/components/motion/range-slider-fluid";
import { InlineSlider } from "@/components/motion/range-slider-inline";
import { RulerSlider } from "@/components/motion/range-slider-ruler";
import { WaveSlider } from "@/components/motion/range-slider-wave";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { ScrollReveal } from "@/components/motion/scroll-reveal";
import { ScrollTo } from "@/components/motion/scroll-to";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/motion/select";
import { SignUpForm } from "@/components/motion/signup-form";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { SwipeDeck } from "@/components/motion/swipe-deck";
import { Switch } from "@/components/motion/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/motion/tabs";
import { TextReveal } from "@/components/motion/text-reveal";
import { TextScramble } from "@/components/motion/text-scramble";
import { Tooltip } from "@/components/motion/tooltip";

afterEach(cleanup);

// Each entry renders a component in a representative state and asserts axe finds
// no violations. Add a row here when you ship a new interactive component.
// Render thunks (not bare JSX) keep these out of an iterable literal.
const DESCRIBED_SINGLE = {
  id: "run",
  title: "When should this task run?",
  options: [
    { value: "once", label: "Run once", description: "Runs a single time now." },
    { value: "schedule", label: "Run on a schedule" },
  ],
} satisfies ApprovalCardQuestion;

const DESCRIBED_MULTIPLE = {
  id: "notify",
  title: "Who should be notified?",
  multiple: true,
  options: [
    { value: "owner", label: "Owner", description: "The person who created the task." },
    { value: "team", label: "Team" },
  ],
} satisfies ApprovalCardQuestion;

const liquidActions = [
  { id: "upload", label: "Upload file" },
  { id: "note", label: "New note" },
];

const cases: Array<[name: string, render: () => ReactElement, verify?: () => void]> = [
  [
    "AdaptiveStepper",
    () => (
      <AdaptiveStepper defaultValue={2} min={0} max={3} aria-label="Guests">
        <AdaptiveStepperDecrement />
        <AdaptiveStepperValue />
        <AdaptiveStepperIncrement />
      </AdaptiveStepper>
    ),
  ],
  [
    "MultiSelect",
    () => (
      <MultiSelect defaultValue={["design"]}>
        <MultiSelectTrigger>
          <MultiSelectValue placeholder="Choose teams" />
          <MultiSelectInput />
        </MultiSelectTrigger>
        <MultiSelectContent>
          <MultiSelectList>
            <MultiSelectItem value="design">Design</MultiSelectItem>
            <MultiSelectItem value="engineering">Engineering</MultiSelectItem>
          </MultiSelectList>
        </MultiSelectContent>
      </MultiSelect>
    ),
  ],
  [
    "FileTree",
    () => (
      <FileTree
        defaultExpandedIds={["src"]}
      >
        <FileTreeFolder value="src" name="src">
          <FileTreeFile value="index" name="index.ts" />
        </FileTreeFolder>
      </FileTree>
    ),
  ],
  [
    "MessageBubble collapsible",
    () => (
      <MessageBubble>
        <MessageBubbleContent>
          <MessageBubbleCollapsible>
            This is a longer assistant response that can be expanded when the
            reader wants the complete detail.
          </MessageBubbleCollapsible>
        </MessageBubbleContent>
      </MessageBubble>
    ),
  ],
  [
    "MessageBubble interactive",
    () => (
      <MessageBubble variant="tint" align="end">
        <MessageBubbleContent render={<button type="button" />}>
          Save this direction
        </MessageBubbleContent>
      </MessageBubble>
    ),
  ],
  [
    "Message streaming",
    () => (
      <MessageScroller>
        <Message from="user" animateIn>
          <MessageContent>
            <MessageBubble variant="solid">
              <MessageBubbleContent>Plan this release.</MessageBubbleContent>
            </MessageBubble>
          </MessageContent>
        </Message>
        <Message from="assistant">
          <MessageContent>
            <MessageBubble variant="ghost">
              <MessageBubbleContent>
                <StreamingResponse status="streaming" announce={false}>
                  I am reviewing the scope.
                </StreamingResponse>
              </MessageBubbleContent>
            </MessageBubble>
          </MessageContent>
        </Message>
      </MessageScroller>
    ),
  ],
  [
    "PreviewRail button navigation",
    () => (
      <PreviewRail
        items={[
          { id: "first", label: "First message" },
          { id: "second", label: "Second message" },
        ]}
        activeId="first"
        showPreview={false}
        highlightActive
      />
    ),
  ],
  [
    "PromptInput",
    () => (
      <PromptInput
        actions={[
          { value: "image", label: "Attach image" },
          { value: "skill", label: "Use a skill" },
        ]}
        models={[
          { value: "gpt-5.2", label: "GPT-5.2" },
          { value: "claude-sonnet-4", label: "Claude Sonnet 4" },
        ]}
        defaultModel="gpt-5.2"
        onSubmit={() => {}}
      />
    ),
  ],
  [
    "TodoList active",
    () => (
      <TodoList
        items={[
          { id: "one", title: "Inspect files", status: "completed" },
          { id: "two", title: "Update implementation", status: "in-progress" },
          { id: "three", title: "Run checks", status: "pending" },
        ]}
      />
    ),
  ],
  [
    "CodeBlock streaming",
    () => (
      <CodeBlock
        filename="task.ts"
        code={"export async function run() {\n  return true;\n}"}
        status="streaming"
      />
    ),
  ],
  [
    "ImageGeneration active",
    () => (
      <ImageGeneration
        label="Generated mountain landscape"
        status="generating"
      >
        <div className="size-full bg-muted" />
      </ImageGeneration>
    ),
  ],
  [
    "ApprovalCard question",
    () => (
      <ApprovalCard
        questions={[
          {
            id: "scope",
            title: "Choose a release scope",
            options: [
              { value: "focused", label: "Focused" },
              { value: "broad", label: "Broad" },
            ],
            allowCustom: true,
          },
        ]}
        onSubmit={() => {}}
      />
    ),
  ],
  [
    "ApprovalCard single-choice descriptions",
    () => <ApprovalCard questions={[DESCRIBED_SINGLE]} onSubmit={() => {}} />,
  ],
  [
    "ApprovalCard multiple-choice descriptions",
    () => <ApprovalCard questions={[DESCRIBED_MULTIPLE]} onSubmit={() => {}} />,
  ],
  [
    "ApprovalCard review",
    () => (
      <ApprovalCard
        title="Publish this update?"
        onApprove={() => {}}
        onRequestChanges={() => {}}
        onReject={() => {}}
      />
    ),
  ],
  [
    "StreamingResponse complete",
    () => (
      <StreamingResponse
        status="complete"
        copyText="The response is ready."
        onRetry={() => {}}
        defaultSourcesOpen
        sources={[
          {
            id: "docs",
            title: "Product documentation",
            domain: "example.com",
            url: "https://example.com/docs",
          },
        ]}
      >
        The response is ready.
      </StreamingResponse>
    ),
  ],
  [
    "ToolResult terminal output",
    () => (
      <ToolResult
        tool="terminal.run"
        title="Tests passed"
        kind="terminal"
        status="success"
        copyText="49 pass"
        onRetry={() => {}}
      >
        49 pass
      </ToolResult>
    ),
  ],
  [
    "FileDiff complete",
    () => (
      <FileDiff
        file="src/runner.ts"
        status="complete"
        copyText="return normalize(result);"
        lines={[
          {
            id: "line",
            type: "added",
            newLine: 20,
            content: "return normalize(result);",
          },
        ]}
      />
    ),
  ],
  [
    "ToolApproval pending",
    () => (
      <ToolApproval
        tool="terminal.run"
        description="Run the test suite in this workspace."
        defaultOpen
        parameters={[
          { id: "command", label: "Command", value: "bun test" },
        ]}
        onApprove={() => {}}
        onAlwaysAllow={() => {}}
        onDeny={() => {}}
      />
    ),
  ],
  [
    "Citations expanded",
    () => (
      <div>
        A supported claim <Citation citationId="guide" index={1} idPrefix="test-source" />
        <Citations
          idPrefix="test-source"
          defaultOpen
          citations={[
            {
              id: "guide",
              title: "Accessibility guide",
              domain: "example.com",
              url: "https://example.com/guide",
            },
          ]}
        />
      </div>
    ),
  ],
  [
    "Citations with custom icons and marker labels",
    () => (
      <div>
        A reported figure{" "}
        <Citation
          citationId="report"
          index={1}
          idPrefix="test-report"
          label="Source 1: Q3 revenue report"
        />
        <Citations
          idPrefix="test-report"
          defaultOpen
          citations={[
            {
              id: "report",
              title: "Q3 revenue report",
              domain: "Finance · PDF",
              icon: <span>R</span>,
            },
          ]}
        />
      </div>
    ),
  ],
  [
    "AgentActivity text complete",
    () => (
      <AgentActivity
        status="complete"
        duration={5}
        defaultOpen
        items={[
          {
            id: "reasoning",
            type: "text",
            content: "Checked the request and prepared a response.",
          },
        ]}
      />
    ),
  ],
  [
    "AgentActivity steps complete",
    () => (
      <AgentActivity
        status="complete"
        duration={6}
        defaultOpen
        items={[
          { id: "read", type: "step", label: "Read the brief" },
          { id: "plan", type: "step", label: "Prepared the plan" },
        ]}
      />
    ),
  ],
  [
    "AgentActivity search complete",
    () => (
      <AgentActivity
        status="complete"
        defaultOpen
        items={[
          {
            id: "search",
            type: "search",
            query: "component accessibility guidance",
            results: [
              {
                id: "result",
                title: "Accessibility guide",
                domain: "example.com",
                url: "https://example.com/guide",
              },
            ],
          },
        ]}
      />
    ),
  ],
  [
    "AgentActivity tools complete",
    () => (
      <AgentActivity
        status="complete"
        defaultOpen
        items={[
          { id: "read", type: "tool", action: "read", target: "brief.md" },
          {
            id: "edit",
            type: "tool",
            action: "edit",
            target: "plan.ts",
            additions: 12,
            deletions: 3,
          },
        ]}
      />
    ),
  ],
  [
    "AgentActivity mixed complete",
    () => (
      <AgentActivity
        status="complete"
        defaultOpen
        items={[
          { id: "step", type: "step", label: "Checked the request" },
          { id: "tool", type: "tool", action: "read", target: "brief.md" },
        ]}
      />
    ),
  ],
  [
    "AgentActivity trace complete",
    () => (
      <AgentActivity
        status="complete"
        defaultOpen
        items={[
          {
            id: "message",
            type: "trace",
            kind: "thinking",
            label: "Thinking",
            detail: "Planning the interaction",
          },
          {
            id: "tool",
            type: "trace",
            kind: "run",
            label: "Validate types",
            detail: "bun run typecheck",
          },
        ]}
      />
    ),
  ],
  [
    "AttachmentUpload",
    () => (
      <AttachmentUpload
        defaultValue={[
          {
            id: "brief",
            name: "brief.pdf",
            kind: "file",
            size: 240_000,
            status: "failed",
            error: "Upload failed",
          },
          {
            id: "voice",
            name: "note.m4a",
            kind: "audio",
            currentTime: 4,
            duration: 18,
          },
        ]}
        onRetry={() => {}}
      />
    ),
  ],
  ["ThinkingShimmer", () => <ThinkingShimmer />],
  [
    "AgentProgress",
    () => <AgentProgress elapsedSeconds={12.4} label="Searching" />,
  ],
  [
    "ReasoningText cascade",
    () => <ReasoningText variant="cascade" phrases={["Thinking"]} />,
  ],
  [
    "ReasoningText swap",
    () => <ReasoningText variant="swap" phrases={["Thinking"]} />,
  ],
  [
    "ReasoningText scramble",
    () => <ReasoningText variant="scramble" phrases={["Thinking"]} />,
  ],
  ["Button", () => <Button>Subscribe</Button>],
  ["Button disabled", () => <Button disabled>Subscribe</Button>],
  ["Button ripple", () => <Button ripple>Subscribe</Button>],
  ["BloomMenu", () => <BloomMenu />],
  ["LiquidActionMenu", () => <LiquidActionMenu items={liquidActions} />],
  ["LiquidActionMenu open", () => <LiquidActionMenu items={liquidActions} defaultOpen />],
  [
    "CardFolder",
    () => (
      <CardFolder
        title="Studio card"
        cardNumber="4242424242420806"
        expiry="08/29"
        cvv="123"
        card={<span>Card artwork</span>}
        onAction={() => {}}
      />
    ),
  ],
  [
    "ProjectFolder",
    () => (
      <ProjectFolder
        title="Brand direction"
        description="Updated a moment ago"
        count={2}
        previews={[
          { id: "one", content: <span>Preview one</span> },
          { id: "two", content: <span>Preview two</span> },
        ]}
      />
    ),
  ],
  [
    "KnockoutWheel",
    () => <KnockoutWheel rounds={KNOCKOUT_WHEEL_ROUNDS} />,
  ],
  [
    "BounceSidebar",
    () => (
      <BounceSidebar
        defaultValue="components"
        items={[
          { id: "overview", label: "Overview" },
          { id: "components", label: "Components" },
          { id: "changelog", label: "Changelog" },
        ]}
      />
    ),
  ],
  [
    "ChromaticTextReveal",
    () => (
      <ChromaticTextReveal
        prefix="Make it feel"
        words={["alive.", "effortless."]}
      />
    ),
  ],
  [
    "CenterMorphModal",
    () => (
      <CenterMorphModal>
        <CenterMorphModalTrigger>
          <button type="button">Open profile</button>
        </CenterMorphModalTrigger>
        <CenterMorphModalContent ariaLabel="Profile details">
          <p>Profile details</p>
        </CenterMorphModalContent>
      </CenterMorphModal>
    ),
  ],
  [
    "Switch",
    () => (
      <Switch checked={false} onCheckedChange={() => {}} label="Email notifications" />
    ),
  ],
  [
    "Switch with an external label",
    () => (
      <div>
        <label htmlFor="account-updates">Account updates</label>
        <Switch id="account-updates" checked={false} onCheckedChange={() => {}} />
      </div>
    ),
    () => { screen.getByRole("switch", { name: "Account updates" }); },
  ],
  ["AnimatedBadge", () => <AnimatedBadge status="success">Live</AnimatedBadge>],
  [
    "AnimatedSidebar expanded",
    () => (
      <AnimatedSidebarProvider>
        <AnimatedSidebar ariaLabel="Workspace navigation">
          <AnimatedSidebarContent>
            <a href="/overview">Overview</a>
          </AnimatedSidebarContent>
        </AnimatedSidebar>
        <div>
          <AnimatedSidebarTrigger>Toggle</AnimatedSidebarTrigger>
        </div>
      </AnimatedSidebarProvider>
    ),
  ],
  [
    "Popover",
    () => (
      <Popover>
        <PopoverTrigger>
          <Button>Open details</Button>
        </PopoverTrigger>
        <PopoverContent>Popover details</PopoverContent>
      </Popover>
    ),
  ],
  [
    "Marquee with interactive content",
    () => (
      <Marquee>
        <a href="/components">Browse components</a>
        <button type="button">Pause preview</button>
      </Marquee>
    ),
  ],
  [
    // Open: the palette mounts its chrome only while open, so a closed one has
    // no markup to audit.
    "CommandPalette open",
    () => (
      <CommandPalette
        open
        items={[
          {
            id: "docs",
            label: "Open documentation",
            onSelect: () => {},
          },
        ]}
      />
    ),
  ],
  [
    // Recents add a group to the list and a Clear recent button outside it.
    "CommandPalette open with recent",
    () => {
      localStorage.setItem("a11y-command-recent", JSON.stringify(["docs"]));
      return (
        <CommandPalette
          open
          recent="a11y-command-recent"
          items={[
            { id: "docs", label: "Open documentation", group: "Pages", onSelect: () => {} },
            { id: "settings", label: "Settings", group: "Pages", onSelect: () => {} },
          ]}
        />
      );
    },
  ],
  [
    "Select open",
    () => (
      <Select defaultValue="react" defaultOpen>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="react">React</SelectItem>
          <SelectItem value="next">Next.js</SelectItem>
          <SelectItem value="disabled" disabled>Unavailable</SelectItem>
        </SelectContent>
      </Select>
    ),
  ],
  [
    "Select closed",
    () => (
      <Select defaultValue="react">
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="react">React</SelectItem>
          <SelectItem value="next">Next.js</SelectItem>
        </SelectContent>
      </Select>
    ),
  ],
  [
    "Select open with a custom trigger id",
    () => (
      <Select defaultOpen>
        <SelectTrigger id="delivery-speed" aria-label="Delivery: Standard">
          Standard
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="standard">Standard</SelectItem>
          <SelectItem value="express">Express</SelectItem>
        </SelectContent>
      </Select>
    ),
    () => {
      const list = screen.getByRole("listbox");
      expect(list.getAttribute("aria-labelledby")).toBe(
        screen.getByRole("button", { name: "Delivery: Standard" }).id,
      );
    },
  ],
  [
    "MorphingModal closed",
    () => (
      <MorphingModal viewId={null} onClose={() => {}}>
        <button type="button">Modal action</button>
      </MorphingModal>
    ),
  ],
  [
    "SmoothScroll",
    () => (
      <SmoothScroll>
        <div>
          <h1>Page</h1>
          <p>Scrollable content.</p>
        </div>
      </SmoothScroll>
    ),
  ],
  ["ScrollProgress bar", () => <ScrollProgress />],
  ["ScrollProgress circle", () => <ScrollProgress variant="circle" />],
  [
    "Parallax",
    () => (
      <Parallax>
        <p>Drifting content.</p>
      </Parallax>
    ),
  ],
  ["ScrollTo", () => <ScrollTo to="#top">Back to top</ScrollTo>],
  ["RangeSlider", () => <RangeSlider defaultValue={40} aria-label="Volume" />],
  ["InlineSlider", () => <InlineSlider defaultValue={48} label="Icon size" />],
  [
    "FluidSlider",
    () => <FluidSlider defaultValue={35} label="Brightness" aria-label="Brightness" />,
  ],
  ["WaveSlider", () => <WaveSlider defaultValue={45} aria-label="Gain" />],
  ["BubbleSlider", () => <BubbleSlider defaultValue={28} aria-label="Volume" />],
  [
    "RulerSlider",
    () => (
      <RulerSlider defaultValue={72.5} min={40} max={120} step={0.5} unit="kg" aria-label="Weight" />
    ),
  ],
  ["FluidSlider disabled", () => <FluidSlider defaultValue={35} disabled aria-label="Brightness" />],
  [
    "PullToRefresh",
    () => (
      <PullToRefresh onRefresh={() => {}}>
        <p>Refreshable content.</p>
      </PullToRefresh>
    ),
  ],
  [
    "BottomSheet",
    () => (
      <BottomSheet
        open
        onOpenChange={() => {}}
        title="Quick actions"
        description="Drag the handle to dismiss."
      >
        <p>Sheet body</p>
      </BottomSheet>
    ),
  ],
  [
    "Checkbox",
    () => <Checkbox checked={false} onCheckedChange={() => {}} label="Accept terms" />,
  ],
  [
    "Checkbox with external name and validation",
    () => (
      <div>
        <span id="backup-copy-label">Save a backup copy</span>
        <Checkbox
          checked={false}
          onCheckedChange={() => {}}
          aria-labelledby="backup-copy-label"
          aria-required="true"
          aria-invalid="true"
          aria-describedby="backup-copy-error"
          description="Store an extra copy of the file."
        />
        <p id="backup-copy-error">Select this option to continue.</p>
      </div>
    ),
    () => {
      const checkbox = screen.getByRole("checkbox", {
        name: "Save a backup copy",
        description: "Select this option to continue. Store an extra copy of the file.",
      });
      expect(checkbox.getAttribute("aria-required")).toBe("true");
      expect(checkbox.getAttribute("aria-invalid")).toBe("true");
    },
  ],
  [
    "Checkbox with only a description",
    () => (
      <Checkbox checked={false} onCheckedChange={() => {}} description="Keep me signed in." />
    ),
    () => { screen.getByRole("checkbox", { name: "Keep me signed in." }); },
  ],
  ["Input", () => <Input label="Email" type="email" />],
  [
    "RadioGroup",
    () => (
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
        <RadioGroupItem value="b" label="Option B" />
      </RadioGroup>
    ),
  ],
  [
    "RadioGroup with a named and described option",
    () => (
      <RadioGroup defaultValue="basic" aria-label="Plan">
        <RadioGroupItem
          value="basic"
          label="Basic"
          description="One workspace."
          aria-label="Basic, current plan"
        />
        <RadioGroupItem value="plus" label="Plus" />
        <label htmlFor="reports-plan">Reports</label>
        <RadioGroupItem id="reports-plan" value="reports" description="Monthly summary." />
      </RadioGroup>
    ),
    () => {
      screen.getByRole("radio", { name: "Basic, current plan", description: "One workspace." });
      screen.getByRole("radio", { name: "Reports", description: "Monthly summary." });
    },
  ],
  [
    "ScrollReveal",
    () => (
      <ScrollReveal>
        <p>Revealed content.</p>
      </ScrollReveal>
    ),
  ],
  ["TextReveal", () => <TextReveal text="Ship it" />],
  ["TextScramble", () => <TextScramble text="Running checks…" />],
  [
    "MorphingSearch closed",
    () => (
      <MorphingSearch
        items={[
          {
            id: "docs",
            title: "Documentation",
            description: "Read the component guide",
          },
        ]}
      />
    ),
  ],
	[
		"MorphingSearch open",
    () => (
      <MorphingSearch
        defaultOpen
        items={[
          {
            id: "docs",
            title: "Documentation",
            description: "Read the component guide",
          },
        ]}
      />
		),
	],
	[
		"MorphingSearch icon only",
		() => (
			<MorphingSearch
				iconOnly
				shortcut=""
				items={[
					{
						id: "docs",
						title: "Documentation",
						description: "Read the component guide",
					},
				]}
			/>
		),
	],
	[
		"Tooltip",
    () => (
      <Tooltip content="More info">
        <button type="button">Hover me</button>
      </Tooltip>
    ),
  ],
  [
    "Tabs",
    () => (
      <Tabs defaultValue="one">
        <TabsList>
          <TabsTrigger value="one">One</TabsTrigger>
          <TabsTrigger value="two">Two</TabsTrigger>
        </TabsList>
        <TabsContent value="one">First panel</TabsContent>
        <TabsContent value="two">Second panel</TabsContent>
      </Tabs>
    ),
  ],
  [
    "SignUpForm",
    () => <SignUpForm />,
  ],
  [
    "SignUpForm with a form-level error",
    () => (
      <SignUpForm
        defaultValues={{ email: "not-an-email", password: "short" }}
        errorMessage="That email is already registered."
      />
    ),
  ],
  [
    "AnimatedQrCode shown",
    () => <AnimatedQrCode value="https://beui.dev" shown variant="ripple" />,
  ],
  [
    "FlightSeatMap with passengers, taken and selected seats",
    () => (
      <FlightSeatMap
        layout={{
          columns: ["A", "B", "C", "", "D", "E", "F"],
          sections: [
            { from: 1, to: 2, type: "premium", price: 89 },
            { from: 3, to: 4, type: "extra-legroom", price: 39 },
            { from: 5, to: 7 },
          ],
          exitRows: [3],
        }}
        passengers={[
          { id: "p1", name: "Maya Chen" },
          { id: "p2", name: "Leo Park" },
        ]}
        taken={["1A", "3D", "6F"]}
        defaultValue={{ p1: "4B", p2: null }}
      />
    ),
  ],
  [
    "SwipeDeck with one card swiped",
    () => (
      <SwipeDeck
        items={[
          { id: "a", label: "Lake Cabin" },
          { id: "b", label: "Studio Loft" },
          { id: "c", label: "Concrete House" },
          { id: "d", label: "Valley Retreat" },
        ]}
        defaultValue={[{ id: "a", direction: "right" }]}
        renderCard={(item) => <p className="p-4">{item.label}</p>}
      />
    ),
  ],
];

describe("accessibility", () => {
  test("Tooltip removes its accessible description when its trigger becomes inert", async () => {
    const { container } = render(
      <main>
        <div>
          <Tooltip open content="Change the layout">
            <button type="button">Layout options</button>
          </Tooltip>
        </div>
      </main>,
    );
    const trigger = screen.getByRole("button", { name: "Layout options" });
    const description = trigger.getAttribute("aria-describedby");
    expect(description && document.getElementById(description)?.textContent).toBe(
      "Change the layout",
    );

    await act(async () => {
      container.querySelector("main > div")?.setAttribute("inert", "");
    });
    expect(trigger.hasAttribute("aria-describedby")).toBe(false);
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect((await axe(document.body)).violations).toEqual([]);
  });

  test("RadioGroup carries its required and invalid state and links its error", async () => {
    // A form that clears its error passes an empty id list.
    const clearedError = "";
    const { container } = render(
      <>
        <span id="plan-label">Plan</span>
        <RadioGroup aria-labelledby="plan-label" aria-required aria-invalid aria-describedby="plan-error">
          <RadioGroupItem value="starter" label="Starter" />
          <RadioGroupItem value="pro" label="Pro" />
        </RadioGroup>
        <p id="plan-error">Choose a plan.</p>
        <RadioGroup aria-label="Valid" aria-required={false} aria-invalid={false} aria-describedby={clearedError}>
          <RadioGroupItem value="a" label="A" />
        </RadioGroup>
      </>,
    );
    const group = screen.getByRole("radiogroup", { name: "Plan" });
    expect(group.getAttribute("aria-required")).toBe("true");
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(group.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Choose a plan.");
    const valid = screen.getByRole("radiogroup", { name: "Valid" });
    expect(valid.getAttribute("aria-required")).toBe("false");
    expect(valid.getAttribute("aria-invalid")).toBe("false");
    expect(valid.hasAttribute("aria-describedby")).toBe(false);
    expect((await axe(container)).violations).toEqual([]);
  });

  for (const [question, role] of [
    [DESCRIBED_SINGLE, "radio"],
    [DESCRIBED_MULTIPLE, "checkbox"],
  ] as const) {
    test(`ApprovalCard ${role} option keeps its description out of the name`, () => {
      render(<ApprovalCard questions={[question]} onSubmit={() => {}} />);
      const option = screen.getByRole(role, { name: question.options[0].label });
      const descriptionId = option.getAttribute("aria-describedby");
      expect(descriptionId && document.getElementById(descriptionId)?.textContent).toBe(
        question.options[0].description,
      );
      const plain = screen.getByRole(role, { name: question.options[1].label });
      expect(plain.hasAttribute("aria-describedby")).toBe(false);
    });
  }

  for (const [name, renderCase, verify] of cases) {
    test(`${name} has no axe violations`, async () => {
      render(<main>{renderCase()}</main>);
      verify?.();
      let results: Awaited<ReturnType<typeof axe>> | undefined;
      await act(async () => {
        // The open select panel portals to the body, outside the main
        // landmark, as it does on a real page.
        results = await axe(
          document.body,
          name.startsWith("Select open") ? { rules: { region: { enabled: false } } } : undefined,
        );
      });
      if (!results) throw new Error("Accessibility audit did not complete");
      expect(results.violations).toEqual([]);
    });
  }
});
