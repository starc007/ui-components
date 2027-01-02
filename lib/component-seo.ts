/**
 * Search titles and meta descriptions for every component page, keyed by
 * registry slug. Titles lead with the phrase people search for and stay short
 * enough to survive the " · beUI" suffix; descriptions name what the page
 * actually ships. `scripts/check-registry.ts` fails when a component has no
 * entry or a field runs past the limits below.
 */
export type ComponentSeo = {
  title: string;
  description: string;
};

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 165;

export const componentSeo: Record<string, ComponentSeo> = {
  // Components
  timeline: {
    title: "React Timeline Component: Animated and Draggable",
    description:
      "Free React timeline component: the centered event grows while neighbours dim, with drag momentum, tick dividers and keyboard control. Tailwind, shadcn install.",
  },
  alert: {
    title: "React Alert Component: Animated and Dismissible",
    description:
      "Free React alert component with five variants, icon, title, action and close parts, screen reader announcements and a spring exit. Tailwind, shadcn install.",
  },
  collapsible: {
    title: "React Collapsible Component with Smooth Animation",
    description:
      "Free React collapsible with a smooth spring expand and collapse, custom triggers, controlled or uncontrolled state and focus handoff. Framer Motion, shadcn install.",
  },
  bookshelf: {
    title: "React Bookshelf: 3D Book Spines That Turn to Cover",
    description:
      "Free React bookshelf component: click a spine and the book slides out and turns in 3D to show its cover. Keyboard support, reduced motion. Framer Motion, shadcn.",
  },
  "dropdown-menu": {
    title: "Animated Dropdown Menu for React with Submenus",
    description:
      "Free React dropdown menu with a gliding highlight, submenus, checkbox and radio items, shortcuts, typeahead and full keyboard support. Framer Motion, shadcn install.",
  },
  "before-after-slider": {
    title: "React Before After Slider for Image Comparison",
    description:
      "Free React before and after image slider with a draggable divider, click to glide, keyboard control and touch scroll. Framer Motion, shadcn install.",
  },
  "aspect-ratio": {
    title: "React Aspect Ratio Component with Smooth Resizing",
    description:
      "Responsive React aspect ratio frame and image that morph between ratios on a spring with cover cropping. Free, open source, copy-paste or install with shadcn.",
  },
  "arc-picker": {
    title: "Arc Picker: Radial Scroll Picker for React",
    description:
      "Curved React picker that selects labels as they cross center, with wheel, drag momentum and keyboard input and a bracket frame that morphs to each choice.",
  },
  "sortable-stack": {
    title: "Animated Sortable List for React (Drag and Drop)",
    description:
      "React sortable list with drag handles, spring layout, keyboard reordering, screen reader position announcements and undo. Copy the source or install with shadcn.",
  },
  "image-viewer": {
    title: "React Image Viewer and Lightbox with Zoom",
    description:
      "Animated React image viewer and lightbox with morphing thumbnails, swipe and keyboard navigation, zoom and pan, and focus management. Free, open source.",
  },
  "date-range-picker": {
    title: "React Date Range Picker Component (Tailwind)",
    description:
      "Composable React date range picker with inline and dropdown layouts, presets, month and year selection and full keyboard navigation. Free source, shadcn install.",
  },
  card: {
    title: "React Card Component for Tailwind and shadcn",
    description:
      "Composable React card with header, title, action, content and footer parts, compact spacing and an opt-in selectable state with press feedback. Free source.",
  },
  "color-picker": {
    title: "React Color Picker Component with Hex, RGB, HSL",
    description:
      "Animated React color picker with saturation area, hue and alpha sliders, hex, RGB and HSL fields, eye dropper, presets and keyboard control. Free and open source.",
  },
  "color-selector": {
    title: "Animated Color Swatch Selector for React",
    description:
      "React color swatch picker built on native radio inputs, with a gliding selection ring, press feedback and keyboard navigation. Copy the source or use shadcn.",
  },
  pagination: {
    title: "Animated Pagination Component for React",
    description:
      "React pagination with a gliding current-page pill, sliding page numbers, ellipsis jumps, router link support and keyboard access. Copy the source or use shadcn.",
  },
  "avatar-group": {
    title: "Animated Avatar Group Component for React",
    description:
      "React avatar stack that fans out on hover, shows names in tooltips, falls back to initials and expands from a +N count. Copy the source or use shadcn.",
  },
  breadcrumb: {
    title: "Animated Breadcrumb Component for React",
    description:
      "React breadcrumb navigation that collapses long paths into an overflow dropdown, with slide-and-fade transitions, custom separators and router link support.",
  },
  "tilt-card": {
    title: "3D Tilt Card for React with Hover Glare",
    description:
      "React 3D tilt card with perspective rotation and a cursor-tracked glare on hover, disabled on touch and for reduced motion. Free, open source, copy-paste.",
  },
  button: {
    title: "Animated Button React Components: Ripple, Loading",
    description:
      "Free animated React buttons with spring press, ripple, loading and success states, magnetic pull and a metallic finish. Framer Motion, Tailwind, shadcn install.",
  },
  "expanding-arrow-button": {
    title: "Animated Call to Action Buttons for React",
    description:
      "Three animated CTA buttons for React: an arrow that expands on hover, hold to confirm with a liquid fill, and slide to confirm. Free source, shadcn install.",
  },
  "expandable-control": {
    title: "Expandable Button and Chip Controls for React",
    description:
      "React button and chip that expand on click to reveal a label or trailing action with spring layout motion. Controlled or uncontrolled, free and open source.",
  },
  "adaptive-stepper": {
    title: "Animated Number Stepper Input for React",
    description:
      "React number stepper whose value rolls between steps and whose controls adapt at the min and max without shifting layout. Keyboard safe, free source.",
  },
  marquee: {
    title: "React Marquee Component: Infinite Scroll Loop",
    description:
      "Infinite horizontal or vertical React marquee for logos and testimonials, with pause on hover and adjustable speed. Tailwind styled, free source, shadcn install.",
  },
  tabs: {
    title: "Animated Tabs React Component with Sliding Indicator",
    description:
      "Free animated tabs for React with a sliding indicator in pill, segment and underline styles, icons and scroll overflow. Accessible, Framer Motion, shadcn install.",
  },
  switch: {
    title: "Animated Toggle Switch for React and Tailwind",
    description:
      "React toggle switch with a spring-driven thumb and press feedback, accessible switch semantics and reduced-motion support. Copy the source or install with shadcn.",
  },
  input: {
    title: "Animated Input Field for React with Validation",
    description:
      "React text input with label, icons, a stable error row, error shake and a success check draw. Tailwind styled, accessible, free source and shadcn install.",
  },
  select: {
    title: "Animated Select Dropdown for React (shadcn)",
    description:
      "Composable React select whose panel unfolds from the trigger on one spring, plus a morph variant where the trigger grows into the list. Free and open source.",
  },
  combobox: {
    title: "Animated Combobox for React: Searchable Select",
    description:
      "React combobox with search, grouped filtering, keyboard navigation and a spring-animated list that opens from the input. Controlled or uncontrolled, free source.",
  },
  "multi-select": {
    title: "React Multi Select with Search and Tags",
    description:
      "Searchable React multi select with removable animated tags and a collision-aware panel that morphs open. Keyboard accessible, free source, shadcn install.",
  },
  checkbox: {
    title: "Animated Checkbox for React and Tailwind",
    description:
      "React checkbox with a draw-on checkmark, spring press feedback, indeterminate state and optional description. Accessible, free source, install with shadcn.",
  },
  radio: {
    title: "Animated Radio Group for React and Tailwind",
    description:
      "React radio group with a gliding indicator dot, press feedback, descriptions and native keyboard navigation. Free, open source, copy-paste or shadcn install.",
  },
  "bottom-sheet": {
    title: "React Bottom Sheet with Snap Points (Vaul Style)",
    description:
      "Draggable React bottom sheet with snap points, inertia, a blurred backdrop and Escape to close, in the style of Vaul. Free source, install with the shadcn CLI.",
  },
  "pull-to-refresh": {
    title: "Pull to Refresh Component for React",
    description:
      "Native-feeling React pull to refresh with touch and mouse drag resistance, threshold feedback and async refresh handling. Free source, shadcn install.",
  },
  "shared-layout-bg": {
    title: "Animated Hover Background for React Nav Items",
    description:
      "A highlight pill that glides between hovered React menu items using Framer Motion shared layout, with blur enter and exit. Free, open source, copy-paste.",
  },
  "bounce-sidebar": {
    title: "Animated Sidebar Navigation with Bouncing Indicator",
    description:
      "Vertical React navigation whose active dot jumps between items on a curved spring path. Works with links or buttons, controlled or uncontrolled, free source.",
  },
  "animated-sidebar": {
    title: "Animated Sidebar for React and Next.js (shadcn)",
    description:
      "Collapsible React sidebar with an animated icon rail, morphing nested menus, a keyboard shortcut and a focus-managed mobile sheet. Free source, shadcn install.",
  },
  "file-tree": {
    title: "Animated File Tree Component for React",
    description:
      "React file and folder tree with springing branches, a gliding selection and full keyboard navigation. Composable parts, free source and shadcn install.",
  },
  "preview-rail": {
    title: "Navigation Rail with Hover Preview for React",
    description:
      "Compact React navigation rail whose ticks form a pyramid around the hovered item and reveal a floating preview card. Vertical or horizontal, free source.",
  },
  "arc-dock": {
    title: "Arc Dock Bottom Navigation for React",
    description:
      "A React bottom navigation bar with four destinations, animated SVG icons and a center button that opens three quick actions. Includes keyboard controls.",
  },
  volvelle: {
    title: "Volvelle Radial Menu for React",
    description:
      "A React command wheel with animated SVG icons, nested actions and keyboard controls. Drag to choose a destination or open its outer ring of shortcuts.",
  },
  dock: {
    title: "macOS Dock Component for React",
    description:
      "macOS-style React dock with grouped actions and a gliding active pill, built with Framer Motion and Tailwind CSS. Free, open source, copy-paste or shadcn.",
  },
  tooltip: {
    title: "Animated Tooltip for React with Floating UI",
    description:
      "Composable React tooltip with collision-aware placement, optional arrow, hoverable content, keyboard focus reveal, touch support and cursor follow. Free source.",
  },
  "context-menu": {
    title: "Animated Context Menu for React (Right Click)",
    description:
      "React right-click and long-press menu that morphs open from the pointer, with checkbox and radio items, keyboard navigation and typeahead. Free source.",
  },
  popover: {
    title: "Animated Popover for React: Gooey and Morph",
    description:
      "Two React popovers: a gooey panel that oozes out of the trigger, and a morph panel that unfolds from its corner on a spring. Portalled, free source.",
  },
  "morphing-modal": {
    title: "Morphing Modal for React with Animated Height",
    description:
      "React modal that morphs its height between inner views with a blur cross-fade, in the style of the Family wallet. Free source, install with the shadcn CLI.",
  },
  "center-morph-modal": {
    title: "Animated Modal Dialog for React (Center Unfold)",
    description:
      "Composable React modal dialog that unfolds from its center toward every edge and folds back on close, with focus management. Free source, shadcn install.",
  },
  "text-animation": {
    title: "React Text Animations: Reveal, Shimmer, Scramble",
    description:
      "Five React text animations: spring word reveal, shimmer loading text, letter cascade, character scramble and a cycling color sweep. Free, open source.",
  },
  number: {
    title: "Animated Number Counter and Ticker for React",
    description:
      "React number animations: count-up on scroll, rolling slot-machine ticker and fixed-slot digit swaps. Framer Motion and Tailwind, free source, shadcn install.",
  },
  "animated-badge": {
    title: "Animated Status Badge Component for React",
    description:
      "React status badge with animated state icons, pulse feedback and compact sizes for live, success, warning and error states. Free source, shadcn install.",
  },
  "action-swap": {
    title: "Animated Button Text and Icon Swap for React",
    description:
      "React primitives that swap button labels and icons with blur, roll or letter cascade motion, for copy, save and send states. Free source, shadcn install.",
  },
  "animated-toast-stack": {
    title: "Animated Toast Notifications for React",
    description:
      "Small React toast notifications with a Sonner-style toast() API: pills that stack and fan out on hover, promise toasts, Undo actions and swipe to dismiss.",
  },
  "theme-toggle": {
    title: "Animated Theme Toggle for React (View Transitions)",
    description:
      "Dark mode toggle for React and Next.js that repaints the page with a circle, rectangle or blinds reveal through the View Transition API. Free source.",
  },
  "wave-reveal": {
    title: "React Wave Transition: Reveal the Next Screen",
    description:
      "Free React screen transition: a colourful wave leaves the pressed button, bends the card and reveals the next screen. Reduced motion, shadcn install.",
  },
  "qr-code": {
    title: "Animated QR Code Component for React",
    description:
      "Free React QR code with rounded dots that builds itself on canvas: pieces swarm, ripple, scan or smoke into place. Reduced motion, shadcn install.",
  },
  "split-flap": {
    title: "Split-Flap Display for React (Flip Board)",
    description:
      "Free React split-flap display: tiles flip through the alphabet in 3D like a departure board, staggered, with optional sound. Reduced motion, shadcn install.",
  },
  "particle-morph": {
    title: "React Particle Text and Icon Morph Animation",
    description:
      "Free React particle animation on canvas: words and SVG icons made of dots that fly into the next shape and scatter from the cursor. Shadcn install.",
  },
  "bouncy-accordion": {
    title: "Animated Accordion Component for React",
    description:
      "Single-open React accordion with a weighted spring layout, icon rows and reduced-motion-safe reveals. Tailwind styled, free source, install with shadcn.",
  },
  drawer: {
    title: "Animated Side Drawer for React and Tailwind",
    description:
      "React side drawer that springs in from the left or right with backdrop blur, scroll lock and Escape to close. Free, open source, copy-paste or shadcn install.",
  },
  "scroll-animation": {
    title: "React Scroll Animations: Smooth Scroll, Parallax",
    description:
      "React scroll animation kit: Lenis smooth scroll, reading progress bar, parallax, scroll to and reveal on scroll. Framer Motion, free source, shadcn install.",
  },
  "range-slider": {
    title: "React Range Slider: 6 Animated Slider Designs",
    description:
      "Six animated React range sliders: stepped ticks, inline label, fluid fill, wave bars, value bubble and ruler. Keyboard accessible, free source, shadcn install.",
  },
  "wheel-picker": {
    title: "React Wheel Picker: iOS Style Scroll Picker",
    description:
      "iOS-style React wheel picker with a 3D drum, momentum flicks, snapping, keyboard control and optional tick sound. Combine wheels for date and time pickers.",
  },
  table: {
    title: "React Data Table: Virtualized, Sortable, Editable",
    description:
      "Virtualized React data table that stays smooth at 10k+ rows, with sorting, selection, column resize and reorder, inline editing and async loading. Free source.",
  },
  "shader-background": {
    title: "React Shader Background: WebGL Mesh Gradients",
    description:
      "Animated WebGL shader backgrounds for React: mesh gradient, grain, warp, waves, voronoi, dithering and 15 more from one variant prop. Free, open source.",
  },
  "cylinder-carousel": {
    title: "3D Cylinder Carousel Component for React",
    description:
      "React 3D carousel whose items line the inside of a cylinder, with drag, scroll and arrow key control and a springy snap. Free source, install with shadcn.",
  },
  loader: {
    title: "React Loader: 17 Animated Loading Spinners",
    description:
      "Seventeen React loading spinners: dots, bars, dot matrix, dither, metaballs, helix, percent and terminal ASCII styles. One size prop, currentColor, free source.",
  },

  // Charts
  "line-chart": {
    title: "Animated React Line Chart and Area Chart",
    description:
      "React line and area chart with lines that morph on new data, a snapping crosshair, animated value tooltips, series toggles and keyboard access. Free source.",
  },
  "bar-chart": {
    title: "Animated React Bar Chart Component",
    description:
      "React bar chart with grouped, stacked and horizontal layouts, bars that grow in and reorder with springs, tooltips and keyboard access. Free source, shadcn.",
  },
  sparkline: {
    title: "React Sparkline Chart Component",
    description:
      "React sparkline for stat cards and tables: a compact trend line or area with a change badge, live morphing and an optional hover readout. Free source.",
  },
  "sankey-chart": {
    title: "Animated React Sankey Chart Component",
    description:
      "React Sankey diagram with flows that draw in and morph on new data, linked node and flow highlights, tooltips and keyboard access. Free source, shadcn install.",
  },
  treemap: {
    title: "Animated React Treemap Chart Component",
    description:
      "React treemap chart with tiles that morph on data updates, nested hierarchies, tooltips, keyboard navigation and an accessible data table. Free source.",
  },
  "candlestick-chart": {
    title: "React Candlestick Chart for Live OHLC Data",
    description:
      "Animated React candlestick chart with volume bars, a live last-price line and a crosshair OHLC readout for real-time trading data. Free, open source.",
  },
  "donut-chart": {
    title: "Animated React Donut Chart Component",
    description:
      "React donut chart with rounded segments, a linked center readout, legend with share bars, keyboard focus and optional selection. Free source, shadcn install.",
  },
  "dot-histogram": {
    title: "React Dot Histogram with Drag to Filter",
    description:
      "Animated React dot histogram: drag across the pile to select a range and the dots fly into a timeline by year. Keyboard support, free shadcn install.",
  },
  "volume-profile": {
    title: "React Volume Profile Chart (Volume by Price)",
    description:
      "Animated volume profile chart for React with point of control, value area, tooltips and keyboard inspection for trading interfaces. Free, open source.",
  },
  "status-bar": {
    title: "React Uptime Status Bar Chart Component",
    description:
      "Animated uptime and status history bars for React status pages, with custom statuses, period tooltips and keyboard inspection. Free source, shadcn install.",
  },
  "composition-chart": {
    title: "React Stacked Bar and Area Chart (100% Stacked)",
    description:
      "Normalized stacked bar and area chart for React with period tooltips, series pinning, an interactive legend and keyboard inspection. Free, open source.",
  },
  "funnel-chart": {
    title: "Animated React Funnel Chart Component",
    description:
      "React funnel chart with curved stages in vertical or horizontal layouts, conversion and drop-off tooltips and animated numbers. Free source, shadcn install.",
  },
  "liquidity-heatmap": {
    title: "React Liquidity Heatmap Chart for Order Books",
    description:
      "Animated liquidity heatmap for React showing depth across price and time, with a price trace, tooltips and keyboard inspection. Free, open source.",
  },
  "bump-chart": {
    title: "React Bump Chart: Animated Ranking Chart",
    description:
      "Animated React bump chart for rankings over time, with curved paths, interactive rank dots, tooltips and series pinning. Free source, install with shadcn.",
  },
  "order-book": {
    title: "React Order Book Component with Depth Bars",
    description:
      "Animated React order book with bid and ask depth bars, spread, volume balance and average fill inspection for trading UIs. Free, open source, copy-paste.",
  },
  "heat-calendar": {
    title: "React Contribution Heatmap Calendar Component",
    description:
      "GitHub-style activity heatmap calendar for React with tooltips, range selection, a filterable legend and wave animations. Free source, install with shadcn.",
  },
  "returns-calendar": {
    title: "React Monthly Returns Calendar Heatmap",
    description:
      "Monthly returns calendar heatmap for React portfolios, with tooltips, year totals and compounded returns across a selected span. Free, open source.",
  },
  "price-target-fan": {
    title: "React Price Target Chart for Analyst Forecasts",
    description:
      "Analyst price target fan chart for React with dated price history, high, average and low targets, and a scrubbable tooltip. Free source, shadcn install.",
  },

  // AI agents
  "voice-orb": {
    title: "AI Voice Orb React Component: Audio Reactive",
    description:
      "Free animated AI voice orb for React: a liquid shader sphere that reacts to microphone or audio levels, for voice agent UIs. Custom colors, reduced motion support.",
  },
  "context-meter": {
    title: "React Context Window Meter for AI Chat Apps",
    description:
      "Free React context meter for AI chat: a token usage pill morphs into a breakdown by segment, warns near the limit and offers Compact. shadcn install.",
  },
  "voice-note": {
    title: "React Voice Note Recorder for Chat and AI Apps",
    description:
      "Free React voice note: a mic button opens into a recording bar with timer, live waveform, discard and send. You own the recording. shadcn install.",
  },
  "message-bubble": {
    title: "React Chat Bubble Component for AI Chat UI",
    description:
      "Free React chat bubble component for AI chat and messaging apps, with six styles, alignment, grouping, links and a collapsible long reply. Tailwind, shadcn install.",
  },
  message: {
    title: "React Chat Message Component for AI Apps",
    description:
      "Composable React chat message rows with bubbles, avatars, headers, typing indicators and a pop-in for new messages. Free source, install with shadcn.",
  },
  "message-scroller": {
    title: "Auto Scroll Chat Container for Streaming AI",
    description:
      "React chat scroll container that follows streamed AI output at the bottom and stops when the reader scrolls up, with an optional message rail. Free source.",
  },
  "prompt-input": {
    title: "AI Prompt Input Component for React Chat",
    description:
      "Auto-growing React chat input for AI apps with a model picker, actions menu, Enter to send and animated send and stop states. Free source, shadcn install.",
  },
  "todo-list": {
    title: "AI Agent Task List Component for React",
    description:
      "Collapsible React todo list for AI agent plans, with pending, in-progress and done states, morphing check marks and a progress count. Free source.",
  },
  "code-block": {
    title: "Streaming Code Block for React AI Chat",
    description:
      "Syntax-highlighted React code block that updates smoothly while AI streams code, with line numbers, highlighted lines and copy. Free source, shadcn install.",
  },
  "approval-card": {
    title: "Human in the Loop Approval UI for React Agents",
    description:
      "React approval card for AI agents: approve, reject or revise, plus single, multiple choice and multi-step questions. Free source, install with shadcn.",
  },
  "file-diff": {
    title: "React File Diff Viewer for AI Code Changes",
    description:
      "Syntax-highlighted React diff viewer that streams AI code edits line by line with live addition and deletion counts and copy. Free, open source.",
  },
  "tool-result": {
    title: "AI Tool Call Result Component for React",
    description:
      "React disclosure for AI tool calls with syntax-highlighted terminal output and API responses, success and error states, copy and retry. Free source.",
  },
  "streaming-response": {
    title: "Streaming AI Response Component for React",
    description:
      "React surface for streamed AI answers with copy, retry, feedback and an expandable source list once complete. Works with any renderer, free source.",
  },
  "image-generation": {
    title: "AI Image Generation Loading UI for React",
    description:
      "React AI image generation component with queued, generating, refining, complete and error states, no layout shift. Free source, install with shadcn.",
  },
  "tool-approval": {
    title: "AI Tool Permission Prompt for React Agents",
    description:
      "React permission card for AI agent tool calls: review parameters, then allow once, always allow or deny. Free, open source, copy-paste or shadcn install.",
  },
  citations: {
    title: "AI Citations and Sources Component for React",
    description:
      "Inline React citation links with a collapsible numbered source list and real favicons, for grounded AI answers. Free source, install with shadcn.",
  },
  "agent-activity": {
    title: "AI Agent Activity Feed for React",
    description:
      "React activity feed for AI agents showing reasoning, web searches, tool calls and traces in one stream that collapses when done. Free, open source.",
  },
  "loading-states": {
    title: "AI Loading States: Thinking Animations for React",
    description:
      "Three AI loading states for React: shimmering thinking text, live agent progress with a timer and cycling reasoning phrases. Free source, shadcn install.",
  },
  "ai-sidebar": {
    title: "AI Workspace Sidebar for React Chat Apps",
    description:
      "React sidebar for AI chat apps with folders, projects, files and bookmarks, drag to move, inline rename and keyboard control. Free, open source.",
  },
  "chat-app": {
    title: "React AI Chat App Template (shadcn)",
    description:
      "Complete React AI chat interface with sidebar, messages, streaming, planning, approvals, tool results, code, diffs and prompt input. Free source.",
  },

  // Blocks
  "infinite-masonry": {
    title: "React Masonry Grid with Infinite Scroll",
    description:
      "Virtualized React masonry layout with variable-height cards, responsive columns and infinite loading near the end. Free source, install with shadcn.",
  },
  "notification-stack": {
    title: "Stacked Notifications Component for React",
    description:
      "React notification stack that springs from a stacked summary into a readable list on hover, focus or tap. Framer Motion, free source, shadcn install.",
  },
  "project-folder": {
    title: "Animated Folder Component for React",
    description:
      "React project folder that fans out its files on hover, then expands into a focus-managed overlay and folds back on close. Free source, shadcn install.",
  },
  "card-folder": {
    title: "Animated Wallet Card Pocket for React",
    description:
      "React card folder where a card lifts out of a stitched pocket as the pocket compresses, with controlled open and detail states. Free, open source.",
  },
  "knockout-bracket": {
    title: "React Tournament Bracket and Fixtures Component",
    description:
      "Animated tournament bracket for React with round-by-round paging and a radial wheel layout, both from one rounds array. Free source, install with shadcn.",
  },
  "flight-seat-map": {
    title: "Flight Seat Selection Map for React",
    description:
      "React airline seat picker with rows, aisles, exit rows, taken, extra legroom and premium seats, multiple passengers and prices. Free, shadcn install.",
  },
  "availability-scheduler": {
    title: "Weekly Availability Scheduler for React",
    description:
      "React weekly availability editor with per-day toggles, time ranges, a time dropdown and copy hours to other days. Free source, install with shadcn.",
  },
  swap: {
    title: "Crypto Swap Widget for React (Multi Chain)",
    description:
      "Animated cross-chain token swap widget for React with chain and token selectors, morphing views, a flip button and quote. Free, open source.",
  },
  "dynamic-island": {
    title: "Dynamic Island Component for React (iOS Style)",
    description:
      "iPhone-style Dynamic Island for React that morphs between live activity views with a bouncy resize and blur cross-fade. Free source, shadcn install.",
  },
  "command-palette": {
    title: "React Command Palette (Cmd K Menu)",
    description:
      "Cmd K command palette for React with fuzzy search, a gliding active row, keyboard hints and a steady height as results filter. Free source, shadcn install.",
  },
  "morphing-search": {
    title: "Animated Search Bar for React with Results",
    description:
      "Two React search bars: one morphs into a results panel, one docks as a pill with chips, recents and suggestions. Keyboard accessible, free source.",
  },
  "expandable-action-bar": {
    title: "Expandable Icon Action Bar for React",
    description:
      "React toolbar whose icon buttons expand into labeled controls on hover or focus with shared layout motion. Free, open source, copy-paste or shadcn.",
  },
  "overflow-actions": {
    title: "Overflow Actions Menu Button for React",
    description:
      "Connected React pill rail for primary actions that springs open to reveal more controls. Framer Motion and Tailwind, free source, shadcn install.",
  },
  "ribbon-dock": {
    title: "Ribbon Dock Navigation for React",
    description:
      "Add a horizontal or vertical React dock with a dotted ribbon, a filter menu for each section and keyboard controls. Install with shadcn or copy the source.",
  },
  "expandable-tabs": {
    title: "Expandable Icon Tabs for React",
    description:
      "React icon tab bar where the active tab expands into a labeled pill and the panel above morphs height between views. Free source, shadcn install.",
  },
  "morphing-tabs": {
    title: "Morphing Tabs Component for React",
    description:
      "Reorderable React tabs whose selected tab grows into its content surface, with a gliding active shape and shared morphs. Free, open source.",
  },
  "swipe-deck": {
    title: "Swipe Card Deck for React",
    description:
      "Tinder-style swipe cards for React: drag or flick left and right, tilt and stamps, cards that lean forward, and undo. Free, shadcn install.",
  },
  "swipeable-list": {
    title: "React Swipeable List with Swipe Actions",
    description:
      "Mobile-style React list rows that swipe left or right to reveal action buttons like delete and archive. Touch and mouse, free source, shadcn install.",
  },
  "file-upload": {
    title: "React File Upload with Progress and Preview",
    description:
      "Two React file upload components: an attachment area with image previews and audio, and a progress queue with retry and remove. Free source.",
  },
  "prediction-market": {
    title: "Prediction Market UI Components for React",
    description:
      "React prediction market cards with outcome prices and probabilities, plus a buy and sell trade ticket with rolling amount entry. Free, open source.",
  },
  "wallet-card": {
    title: "Crypto Wallet Card Component for React",
    description:
      "React crypto wallet card with account switcher, search, animated balance, privacy toggle, copy address and send, swap and buy actions. Free source.",
  },
  "otp-input": {
    title: "Animated OTP Input for React (One Time Code)",
    description:
      "React OTP and verification code input with a gliding focus ring, rolling digits, error shake and success check. Paste support, free source, shadcn install.",
  },
  "signup-form": {
    title: "React Sign Up Form with Validation",
    description:
      "Animated React sign up form with on-blur validation, a password strength meter, password reveal and loading and success states. Free, open source.",
  },
  crash: {
    title: "Animated Crash Game for React",
    description:
      "React crash game: a multiplier climbs a live curve until it crashes. Cash out by hand or automatically, see what you missed. Framer Motion, install with shadcn.",
  },
  mines: {
    title: "Animated Mines Game Board for React",
    description:
      "React mines board: pick tiles for gems, watch the multiplier roll up, cash out before a mine. Ripple reveals and keyboard play. Framer Motion, install with shadcn.",
  },
  "slide-game": {
    title: "Animated Slide Casino Game for React",
    description:
      "React slide game: set a bet and target, watch 3D multiplier cards race past two center tabs to a server-decided result. Framer Motion, install with shadcn.",
  },
  // Micro interactions
  "like-button": {
    title: "React Like Button with Heart Animation",
    description:
      "Free React like button: the heart pops, throws a ring of sparks and rolls its count up. Controlled or uncontrolled, reduced-motion safe. Tailwind, shadcn install.",
  },
  "bookmark-button": {
    title: "React Bookmark Button, Animated Save",
    description:
      "Free React bookmark button: a filled ribbon drops into the icon, a check cuts in and Save morphs to Saved. Accessible toggle, shadcn install.",
  },
  "upvote-button": {
    title: "React Upvote Button with Rolling Count",
    description:
      "Free React upvote button: it fills from the bottom, the arrow shoots up, a +1 floats away and the count rolls. Vertical or pill layout, shadcn install.",
  },
  "copy-button": {
    title: "React Copy to Clipboard Button, Animated",
    description:
      "Free React copy button: copies text and swaps the icon to a check, announces Copied to screen readers, then settles back. Tailwind, shadcn install.",
  },
  "text-morph": {
    title: "React Text Morph Animation",
    description:
      "Free React text morph: letters two strings share glide into place while the rest shrink away or grow in. Built for button labels. shadcn install.",
  },
  "follow-button": {
    title: "React Follow Button with Unfollow Hover",
    description:
      "Free React follow button: the pill closes into a circle with a spinner, a check draws in, then it opens into Following. Accessible, shadcn install.",
  },
  "star-rating": {
    title: "React Star Rating Component, Animated",
    description:
      "Free React star rating: a new score waves down the row, stars hop and fill, the chosen one pops with sparks. Accessible radio group, shadcn install.",
  },
  "add-to-cart": {
    title: "React Add to Cart Button with Stepper",
    description:
      "Free React add to cart button that turns into a quantity stepper with a rolling count, and back on the last remove. Tailwind, shadcn install.",
  },
  "download-button": {
    title: "React Download Button with Progress Fill",
    description:
      "Free React download button where the button is the progress bar: colour sweeps across, the label inverts as it passes, then it folds into a check. shadcn install.",
  },
  "send-button": {
    title: "React Send Button with Paper Plane",
    description:
      "Free React send button: the paper plane takes off with a contrail, dots bounce, then a check as Send morphs to Sent. shadcn install.",
  },
  "refresh-button": {
    title: "React Refresh Button, Animated",
    description:
      "Free React refresh button: the arrows wind back, spin up, coast to land upright, then hand over to a check as Refresh morphs to Updated. shadcn install.",
  },
  "message-status": {
    title: "React Message Status Badges, Animated",
    description:
      "Free React chat delivery status: a progress ring closes into a check badge, a second slides out, both fill blue when read. Accessible, shadcn install.",
  },
  "notification-bell": {
    title: "React Notification Bell with Badge",
    description:
      "Free React notification bell: it swings with ring waves, the badge pops and bumps its count, and tucks away when read. Accessible, shadcn install.",
  },
  "reaction-picker": {
    title: "React Reaction Picker, Animated",
    description:
      "Free React reaction picker: a colourful tray grows out of the button and your pick arcs onto it with a burst as the count rolls. Keyboard ready, shadcn install.",
  },
  "share-button": {
    title: "React Share Button with Fan Out Menu",
    description:
      "Free React share button that fans its actions out on an arc, each springing out in turn, with names on hover and a check when chosen. shadcn install.",
  },
  "mute-toggle": {
    title: "React Mute Toggle with Animated Speaker",
    description:
      "Free React mute toggle: the waves fold into the speaker as a slash cuts through, and spring back out on unmute. Accessible toggle, shadcn install.",
  },
  "lock-toggle": {
    title: "React Lock Toggle with Padlock Animation",
    description:
      "Free React lock toggle: the shackle drops home with a knock, the body fills and the key turns, then it swings open on unlock. shadcn install.",
  },
  "poll-vote": {
    title: "React Poll Component with Animated Results",
    description:
      "Free React poll: your pick fills with a check, the bars fill in a wave and the percentages count up. Accessible, shadcn install.",
  },
  "status-icon": {
    title: "React Animated Status Icon: Sync to Success",
    description:
      "Free React status icon: a spinning sync arc closes into a ring as a check, exclamation or cross draws in. Accessible, reduced motion, shadcn install.",
  },
  "click-burst": {
    title: "React Click Burst: Sparkle Particles on Click",
    description:
      "Free React click burst: wrap a checkbox, like or save button and each click throws stars and dots from the click point. Reduced motion, shadcn install.",
  },
  "clap-button": {
    title: "React Clap Button with Streak Bubble",
    description:
      "Free React clap button: tap or hold to clap, a +N streak bubble, line burst, per-user cap and a rolling count. Framer Motion, shadcn install.",
  },
  "password-reveal": {
    title: "React Password Reveal Input with Eye Toggle",
    description:
      "Free React password input: a blinking eye toggle and dots that turn into letters one by one. Built with Framer Motion and Tailwind, shadcn install.",
  },
  "task-check": {
    title: "React Task Check: Animated To-do Checkbox",
    description:
      "Free React task check: a round checkbox that draws a check and strikes through the task text. Framer Motion, Tailwind, shadcn install.",
  },
  "resend-button": {
    title: "React Resend Code Button with Cooldown Timer",
    description:
      "Free React resend code button: the pill charges as the seconds roll down, then wakes up, sends and confirms. Tailwind, Framer Motion, shadcn install.",
  },
  "pin-button": {
    title: "React Pin Button: Animated Pin Toggle",
    description:
      "Free React pin button: the pin lifts, drops in with a bounce and fills, with a label morph and sound. Tailwind, Framer Motion, shadcn install.",
  },
  "back-to-top": {
    title: "React Back To Top Button with Scroll Progress",
    description:
      "Free React back to top button: a progress ring fills as you scroll, it fades in past a threshold and scrolls smoothly up. Framer Motion, shadcn install.",
  },
  confetti: {
    title: "React Confetti Burst for Success Moments",
    description:
      "Free React confetti: call confetti() from any handler for a burst from a button. One canvas only while it plays, respects reduced motion, shadcn install.",
  },
  "delete-button": {
    title: "React Delete Button with Confirm Animation",
    description:
      "Free React delete button with confirm: the bin opens into a cross and a tick, then a spinner and a drawn Deleted check. Accessible, shadcn install.",
  },
  plinko: {
    title: "Animated Plinko Board for React",
    description:
      "React Plinko board: balls bounce through pegs into scoring slots, pegs flash on hit and slots pulse on landing. Framer Motion, install with shadcn.",
  },
  "card-dealer": {
    title: "Animated Card Dealer and Card Hand for React",
    description:
      "React card table with a deck, fanned hand and discard pile. Cards arc across the table, flip in flight and hop when sorted. Framer Motion, install with shadcn.",
  },
  "bloom-menu": {
    title: "Animated Bloom Menu Button for React",
    description:
      "React button that morphs into a menu and blooms open from its center with radially staggered items. Framer Motion, free source, install with shadcn.",
  },
  "receipt-printer": {
    title: "React Receipt Printer Animation for Checkout",
    description:
      "Free React receipt component: the paper feeds out, curls and sways, then tears off when you pull it. Sound, reduced motion, shadcn install.",
  },
  "liquid-action-menu": {
    title: "Gooey Floating Action Menu for React",
    description:
      "React floating action button whose actions bud off as liquid drops through an SVG goo filter and spread into pills. Framer Motion, install with shadcn.",
  },
  "feedback-widget": {
    title: "Feedback Widget Component for React",
    description:
      "React feedback widget that morphs from a corner button into a form, with sending, success and retry states. Free source, install with the shadcn CLI.",
  },
  "not-found": {
    title: "Animated 404 Page Templates for React",
    description:
      "Five animated 404 pages for React and Next.js: glitch, magnetic digits, cursor spotlight, card stack and terminal. Free source, install with shadcn.",
  },
  // Sounds
  "sound-kit": {
    title: "UI Sound Effects for React, Web Audio Kit",
    description:
      "48 interface sounds for React, synthesized live with Web Audio: tap, press, toggle, success, error, notify, bell and more. No audio files. Install with shadcn.",
  },
  "tap-sound": {
    title: "Tap Sound Effect for React UI",
    description:
      "A light glass tap sound for React clicks, synthesized with Web Audio. No audio file, a useSound hook and app-wide mute. Install with shadcn.",
  },
  "press-sound": {
    title: "Button Press Sound Effect for React",
    description:
      "A soft button press sound for React: a low thump with a bright click, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "type-sound": {
    title: "Keyboard Typing Sound Effect for React",
    description:
      "A keystroke sound for React inputs with random pitch per key, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "select-sound": {
    title: "Select and Tab Switch Sound for React",
    description:
      "A crisp select sound for React tabs, menus and segmented controls, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "toggle-sound": {
    title: "Toggle Switch Sound Effect for React",
    description:
      "On and off toggle sounds for React switches and checkboxes, a rising and falling snap made with Web Audio. No audio file. Install with shadcn.",
  },
  "open-sound": {
    title: "Menu and Modal Open Sound for React",
    description:
      "A short rising swish for React menus, popovers and dialogs opening, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "close-sound": {
    title: "Menu and Modal Close Sound for React",
    description:
      "A quick falling swish for React menus, dialogs and toasts closing, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "navigate-sound": {
    title: "Page Transition Swish Sound for React",
    description:
      "An airy swish for moving between pages, steps and slides in React, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "success-sound": {
    title: "Success Chime Sound Effect for React",
    description:
      "A two-note success chime for saves and completed tasks in React, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "error-sound": {
    title: "Error Sound Effect for React UI",
    description:
      "A soft two-note error sound for failed actions in React, synthesized with Web Audio. Clear, not harsh, no audio file. Install with shadcn.",
  },
  "warning-sound": {
    title: "Warning Alert Sound Effect for React",
    description:
      "A calm two-note warning sound for React alerts and confirmations, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "notify-sound": {
    title: "Notification Bell Sound for React",
    description:
      "A small bell notification sound for React toasts and messages, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "copy-sound": {
    title: "Copy to Clipboard Sound Effect for React",
    description:
      "Two quick rising ticks for copy buttons in React, synthesized with Web Audio. No audio file, app-wide mute. Install with shadcn.",
  },
  "delete-sound": {
    title: "Delete and Trash Sound Effect for React",
    description:
      "A short crumple sound for deleting items in React, synthesized with Web Audio. No audio file, app-wide mute. Install with shadcn.",
  },
  "drop-sound": {
    title: "Drag and Drop Sound Effect for React",
    description:
      "A soft thud with a small bounce for drag and drop in React, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "tick-sound": {
    title: "Slider and Picker Tick Sound for React",
    description:
      "A tiny tick for React sliders, pickers, counters and loading steps, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "bell-sound": {
    title: "Bell Chime Sound Effect for React UI",
    description:
      "A resonant brass bell chime for React timers, alarms and reminders, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "bubble-sound": {
    title: "Bubble Pop Sound Effect for React Chat",
    description:
      "A liquid bubble pop sound for React messages, comments and reactions, synthesized live with Web Audio. No audio file. Install with shadcn.",
  },
  "burst-sound": {
    title: "Celebration Burst Sound Effect for React",
    description:
      "A celebratory triple-pop sparkle for React rewards and confetti animations, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "buzz-sound": {
    title: "Haptic Buzz Error Sound Effect for React",
    description:
      "A subtle low haptic buzz sound for React form errors and boundary collision feedback, made with Web Audio. No audio file. Install with shadcn.",
  },
  "camera-sound": {
    title: "Camera Shutter Sound Effect for React",
    description:
      "A mechanical two-stroke camera shutter click for React photo and capture flows, made with Web Audio. No audio file. Install with shadcn.",
  },
  "check-sound": {
    title: "Task Checkmark Sound Effect for React Todo Lists",
    description:
      "A satisfying tactile checkmark stroke and knock for React task completion, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "chime-sound": {
    title: "Chime Arpeggio Sound Effect for React",
    description:
      "A three-note ascending bell chime arpeggio for React milestones and achievements, made with Web Audio. No audio file. Install with shadcn.",
  },
  "coin-sound": {
    title: "Coin Ring Sound Effect for React Games and Rewards",
    description:
      "A bright metallic coin ring sound for React transactions, game rewards and coins, made with Web Audio. No audio file. Install with shadcn.",
  },
  "collapse-sound": {
    title: "Collapse Panel Sound Effect for React Accordions",
    description:
      "An inward folding acoustic tone for React panels and accordions closing, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "connect-sound": {
    title: "Device and Integration Connect Sound for React",
    description:
      "A positive connection chord for React wallets, integrations and bluetooth devices, made with Web Audio. No audio file. Install with shadcn.",
  },
  "disconnect-sound": {
    title: "Disconnect and Unlink Sound Effect for React",
    description:
      "A gentle downward release pop for React disconnect flows and unlinking accounts, made with Web Audio. No audio file. Install with shadcn.",
  },
  "dismiss-sound": {
    title: "Dismiss Toast Sound Effect for React",
    description:
      "A quick airy flick sound for dismissing React toasts, banners and notifications, made with Web Audio. No audio file. Install with shadcn.",
  },
  "dock-sound": {
    title: "Magnetic Dock Sound Effect for React Windows",
    description:
      "A cushioned magnetic dock thump for React sidebars, toolbars and panels, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "expand-sound": {
    title: "Expand Accordion Sound Effect for React",
    description:
      "A gentle blooming whoosh sound for React expanding accordions, drawers and sheets, made with Web Audio. No audio file. Install with shadcn.",
  },
  "heart-sound": {
    title: "Heart Like Sound Effect for React Favorites",
    description:
      "A warm two-beat acoustic pulse for React like buttons, favorites and bookmark reactions, made with Web Audio. No audio file. Install with shadcn.",
  },
  "lift-sound": {
    title: "Drag and Drop Lift Sound Effect for React",
    description:
      "A light surface separation click for picking up and dragging React items, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "lock-sound": {
    title: "Mechanical Lock Sound Effect for React",
    description:
      "A solid mechanical latch click and tumbler thud for React security and lock toggles, made with Web Audio. No audio file. Install with shadcn.",
  },
  "ping-sound": {
    title: "High Bell Ping Sound Effect for React Notifications",
    description:
      "A crystalline high bell ping for React user mentions, badges and live alerts, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "pop-sound": {
    title: "Pop Sound Effect for React Badges and Chips",
    description:
      "A rounded bubbly pop sound for React tags, chips, badges and tooltips, synthesized live with Web Audio. No audio file. Install with shadcn.",
  },
  "receive-sound": {
    title: "Incoming Message Sound Effect for React Chat",
    description:
      "Two soft descending mallet notes for incoming React chat messages and direct replies, made with Web Audio. No audio file. Install with shadcn.",
  },
  "refresh-sound": {
    title: "Pull to Refresh Sound Effect for React Feeds",
    description:
      "A springy upward swirl with a release chime for React pull-to-refresh feeds, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "reveal-sound": {
    title: "Reveal Content Sound Effect for React Passwords",
    description:
      "A soft upward glass flourish for revealing React hidden passwords and secret keys, made with Web Audio. No audio file. Install with shadcn.",
  },
  "send-sound": {
    title: "Send Message Sound Effect for React Chat",
    description:
      "An airy upward whoosh with a release tap for sending React messages and emails, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "shutter-sound": {
    title: "Camera Shutter Snap Sound Effect for React",
    description:
      "A rapid mechanical aperture leaf snap for React camera snapshots and photo captures, made with Web Audio. No audio file. Install with shadcn.",
  },
  "snap-sound": {
    title: "Magnetic Snap Sound Effect for React UI",
    description:
      "A sharp mechanical latch click for React magnetic grids, docking and snapping, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "star-sound": {
    title: "Star and Bookmark Sound Effect for React",
    description:
      "A bright crystalline sparkle chime for starring React items, projects and bookmarks, made with Web Audio. No audio file. Install with shadcn.",
  },
  "swipe-sound": {
    title: "Swipe Gesture Sound Effect for React Carousels",
    description:
      "An airy whoosh with subtle friction contact for React card swipes and carousels, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "switch-sound": {
    title: "Rocker Switch Sound Effect for React Toggles",
    description:
      "A tactile hardware rocker switch click for React toggle switches and settings, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "timer-sound": {
    title: "Woodblock Timer Sound Effect for React Countdowns",
    description:
      "A dry hollow woodblock pulse for React countdown timers, metronomes and intervals, made with Web Audio. No audio file. Install with shadcn.",
  },
  "trash-sound": {
    title: "Trash and Discard Sound Effect for React",
    description:
      "A wooden-metallic drop with a textured rustle for discarding React items, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "unlock-sound": {
    title: "Unlock Latch Sound Effect for React",
    description:
      "Two rising metallic clicks for React unlock flows and releasing locked states, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
  "whisper-sound": {
    title: "Subtle Tooltip Sound Effect for React Hover Hints",
    description:
      "An ultra-soft acoustic puff for subtle React hover hints, tooltips and badges, synthesized with Web Audio. No audio file. Install with shadcn.",
  },
};
