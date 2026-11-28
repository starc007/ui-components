<p align="center">
  <a href="https://beui.dev">
    <img src="./public/beui-mark.png" alt="beUI logo" width="88" height="88" />
  </a>
</p>

<h1 align="center">beUI - Motion Component Library</h1>

<p align="center">
  Animated components for React, Next.js and React Native. Copy the source, own the code.
</p>

<p align="center">
  <a href="https://github.com/starc007/ui-components/blob/main/LICENSE"><img alt="License: MIT" src="https://img.shields.io/github/license/starc007/ui-components?color=000000&style=flat-square" /></a>
  <a href="https://github.com/starc007/ui-components/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/starc007/ui-components?color=000000&style=flat-square" /></a>
  <a href="https://github.com/starc007/ui-components/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/starc007/ui-components/ci.yml?branch=main&color=000000&style=flat-square" /></a>
  <a href="https://ui.shadcn.com/docs/registry"><img alt="shadcn compatible" src="https://img.shields.io/badge/shadcn-compatible-000000?style=flat-square" /></a>
</p>

<p align="center">
  <a href="https://beui.dev">Website</a>
  ·
  <a href="https://beui.dev/components/motion">Components</a>
  ·
  <a href="https://beui.dev/react-native">React Native</a>
  ·
  <a href="https://beui.dev/changelog">Changelog</a>
  ·
  <a href="https://beui.dev/llms.txt">llms.txt</a>
</p>

<p align="center">
  <a href="https://beui.dev">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./public/readme-preview-dark.png" />
      <img src="./public/readme-preview.png" alt="beUI components: pill tabs, a switch, an area line chart, an agent task list, chat messages with a prompt input, and the Slide casino game" width="960" />
    </picture>
  </a>
</p>

## Interfaces that move with intent

beUI brings motion to everyday product interfaces: buttons, navigation, menus, charts, AI conversations, and games. On the web it is built with React, TypeScript, Tailwind CSS, and Framer Motion. beUI Native brings the same components to React Native and Expo, built for touch with Reanimated, Gesture Handler, and Uniwind. Every component has a live preview and a copyable usage example.

- **Own the source.** Install individual components into your app and change them to fit your product.
- **Compose your interface.** Combine focused primitives or start with a complete block.
- **Make motion useful.** Springs, shared layouts, and press feedback communicate state and keep interactions connected.
- **Keep interaction in reach.** Components include keyboard behavior and reduced-motion support where applicable; the project maintains an accessibility test suite.

## Explore the library

| Collection | What you'll find |
| --- | --- |
| [Components](https://beui.dev/components/motion) | Animated breadcrumbs, color selectors, buttons, tabs, tooltips, and other primitives |
| [Blocks](https://beui.dev/components/blocks) | Command palettes, file uploads, signup forms, and composed widgets |
| [AI agents](https://beui.dev/components/agents) | Chat layouts, prompt inputs, messages, approvals, and tool results |
| [Charts](https://beui.dev/charts) | Composition, ranking, funnel, calendar, and financial visualizations |
| [Casino](https://beui.dev/casino) | Crash, Mines, Plinko, and Slide games with fair or server-decided outcomes |
| [Micro interactions](https://beui.dev/micro-interactions) | Like, bookmark, follow, copy, send, star rating, reactions, and other small animated controls |
| [Sounds](https://beui.dev/sounds) | Interface sounds made live with Web Audio, one file each or the full Sound Kit |
| [React Native](https://beui.dev/react-native) | 41 beUI Native components for Expo and React Native, from buttons, sheets and sliders to agent chat, each with a clip and an Expo Go preview |

## Install a component

In a project configured for [shadcn/ui](https://ui.shadcn.com/docs/installation), add a component using the `@beui` namespace:

```bash
npx shadcn@latest add @beui/animated-toast-stack
```

Direct URLs also work:

```bash
npx shadcn@latest add https://beui.dev/r/animated-toast-stack.json
```

Browse a component's page for its preview, usage example, and exact install command. Prefer a manual setup? Copy its source and supporting files from the page instead.

### React Native

After the one-time [setup](https://beui.dev/docs/native-setup), add a beUI Native component from your app's root:

```bash
npx beui-native add slide-button
```

It writes the component files and installs the libraries it needs. Source lives in [starc007/beui-native](https://github.com/starc007/beui-native), and agents can read the native registry at [`/native/r`](https://beui.dev/native/r).

## For AI agents

Connect your coding agent to the public MCP server to discover components and retrieve their source and usage examples. No license key is required:

```txt
https://mcp.beui.dev/mcp
```

See the [AI agents guide](https://beui.dev/docs/ai-agents) for client setup. You can also install the beUI skill to help your agent find and compose existing components:

```bash
npx skills add starc007/ui-components --skill beui
```

Agents working in a browser tab can use [WebMCP](https://beui.dev/docs/ai-agents#webmcp) instead of reading the page. Where the browser supports it, every page on beui.dev registers read-only tools on `document.modelContext`: `search_components`, `get_component_docs`, `get_install_command` and `read_page`.

For direct access without MCP:

| Endpoint | Contents |
| --- | --- |
| [`/llms.txt`](https://beui.dev/llms.txt) | Documentation index for agents |
| [`/r/registry.json`](https://beui.dev/r/registry.json) | Installable component catalog |
| `/r/{slug}.json` | shadcn-compatible registry item with source and dependencies |
| `/r/{slug}/raw` | Raw component source |
| `{page}.md` | Any docs page as Markdown, linked from the page |
| [`/.well-known/api-catalog`](https://beui.dev/.well-known/api-catalog) | API catalog (RFC 9727) |
| [`/.well-known/agent-skills/index.json`](https://beui.dev/.well-known/agent-skills/index.json) | Agent skill index |

## Run locally

To work on the library or documentation site, install [Bun](https://bun.sh) and clone the repository:

```bash
git clone https://github.com/starc007/ui-components.git
cd ui-components
bun install
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Checks

```bash
bun run check
bun test
```

`bun run check` runs TypeScript, Biome lint, registry source validation, and message validation. `bun test` runs the accessibility-only test suite. See [CONTRIBUTING.md](./CONTRIBUTING.md#testing-policy) for the testing policy.

## Contributing

Keep component source, previews, and catalog entries together when adding or changing a component:

| Location | Purpose |
| --- | --- |
| `components/motion/` | Motion primitives and blocks |
| `components/agents/` | AI agent interface components |
| `components/charts/` | Data visualization components |
| `components/previews/` | Demos and public usage examples |
| `lib/registry.ts` | Component catalog and install metadata |
| `lib/ease.ts` | Shared animation tokens |

Read [CONTRIBUTING.md](./CONTRIBUTING.md) for the contribution and testing workflow, and [AGENTS.md](./AGENTS.md) for component and motion conventions.

## Want complete pages and templates?

[beUI Pro](https://pro.beui.dev/?utm_source=github&utm_medium=referral&utm_campaign=free_to_pro&utm_content=readme_callout) includes premium animated sections and full Next.js templates with editable source and private registry access.

Pro customers can install the licensed block workflow:

```bash
npx skills add starc007/ui-components --skill beui-pro
```

## Star history

<a href="https://star-history.dera.page/#starc007/ui-components&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://star-history.dera.page/svg?repos=starc007/ui-components&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://star-history.dera.page/svg?repos=starc007/ui-components&type=Date" />
    <img alt="Star history chart for starc007/ui-components" src="https://star-history.dera.page/svg?repos=starc007/ui-components&type=Date" />
  </picture>
</a>

## Author

Saurabh Chauhan · [@saurra3h](https://x.com/saurra3h)

## License

[MIT](./LICENSE). Use and adapt beUI in personal and commercial projects.
