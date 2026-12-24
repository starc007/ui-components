# beUI MCP server

Remote [MCP](https://modelcontextprotocol.io) server for the beUI component registries, running on a Cloudflare Worker. It lets AI agents discover, inspect, and install both free beUI components and licensed beUI Pro blocks.

The free tools read the live `beui.dev/r/*` registry endpoints at runtime
(edge-cached), so new components appear without redeploying the worker. Each
request gets a fresh MCP server, with no persistent MCP session state.

## Connect

Add to your MCP client (Claude Desktop, Cursor, etc.):

```
https://mcp.beui.dev/mcp
```

Use Streamable HTTP. The legacy `/sse` endpoint and its message routes have been
removed and return `410`. Clients configured for SSE must switch their transport
to Streamable HTTP and use `/mcp`. Standalone GET streams at `/mcp` return `405`.

## Connect to beUI Pro

Paid users can connect Claude and other OAuth-capable clients directly to:

```
https://mcp.beui.dev/pro/mcp
```

The client opens a beUI Pro authorization page where the customer enters the
same license key they use as `BEUI_PRO_TOKEN`. Clients that support custom
headers can continue to configure that key directly:

```json
{
  "mcpServers": {
    "beui-pro": {
      "url": "https://mcp.beui.dev/pro/mcp",
      "headers": {
        "Authorization": "Bearer ${BEUI_PRO_TOKEN}"
      }
    }
  }
}
```

The Pro endpoint supports OAuth 2.1 discovery, dynamic client registration,
authorization-code flow with PKCE, rotating refresh tokens, and direct license
key bearer authentication. OAuth grants keep the license key encrypted and
forward it to the private registry only while serving authenticated tool calls.
The server does not accept tokens as tool arguments, include them in tool
results, or cache authenticated source responses.

## Tools

| tool | input | returns |
|---|---|---|
| `get_setup` | none | one-time project setup, including beUI's theme tokens |
| `list_components` | `category?` | components with their install slugs and variants |
| `search_components` | `query` | best matches: names and keywords first, descriptions as a fallback |
| `get_component_docs` | `slug` | the component's Markdown: install, usage, props, types, composition, accessibility |
| `get_component` | `slug` | description, dependencies, all source files, install command |
| `get_install_command` | `slug`, `packageManager?` | shadcn CLI command per package manager, for a checked install slug |
| `list_native_components` | `query?` | beUI Native (React Native) components, setup notes and the Expo Go showcase link |
| `get_native_component` | `slug` | install commands, setup notes and every file to copy (component, shared helpers, theme) |

The native tools read `beui.dev/native/r` and `beui.dev/native/r/{slug}`.

### beUI Icons

Both endpoints also carry the beUI Icons tools (`src/icons.ts`), so icons-only
buyers use the free endpoint and Pro users get them on the connection they
already have:

| tool | input | returns |
|---|---|---|
| `list_icon_styles` | none | every style with its icon and free counts, the `--stroke` options, the categories and the license rule |
| `search_icons` | `query?`, `category?`, `free_only?` | matching icon names (the same in every style) with category and free flag; `not_in_library` when nothing matches by name, pointing to `get_icon_draw_guide` |
| `get_icon_install` | `style`, `icons`, `stroke?`, `packageManager?` | the `beui-icons add` command, each icon's component, import and usage, and which icons need a license |
| `get_icon_draw_guide` | `icon?`, `styles?` | the license rule, the `beui-icons draw` steps (`--check`, then `--style … --preview preview.html`) and the drawing guide from `icons.beui.dev/r/draw-guide` |

They read the public catalog at `icons.beui.dev/r/index.json` and the public
draw guide at `icons.beui.dev/r/draw-guide` (set `ICONS_URL` to point
elsewhere, such as a local `http://localhost:3100`) and only return CLI
commands. The `beui-icons` CLI fetches each icon itself, with the user's own
key for licensed ones, and `npx beui-icons draw` downloads the licensed draw
kit and renders new icons on the user's machine, so no icon source or key
passes through this server and it never draws anything.

The Pro endpoint exposes `get_setup`, `list_components`, `search_components`,
`get_component_docs`, `get_component` and `get_install_command` against the
installable `@beui-pro` catalog. `get_component` returns the licensed source
files plus the item's `props` and `types` (each with a description) and its
docs URL. `get_component_docs` returns the public Markdown page from
`pro.beui.dev/components/{slug}.md`, or `components/mobile/{slug}.md` for a
React Native page, and also accepts an install slug (`native-<slug>` for React
Native), which it resolves through the licensed registry item. `get_setup` returns the
components.json registries and the `BEUI_PRO_TOKEN` variable. `get_install_command`
checks the slug against the license's catalog without loading source: a page
slug returns its variants' commands, and an unknown slug returns the closest
matches. Standalone templates that are not in the private shadcn index are
not exposed as installable components. List and search read the slim
`pro.beui.dev/r/catalog.json` (names and descriptions, no file lists) rather
than the full `registry.json`, and each result carries a `platform` of `web`
or `mobile`.

Pro also has `list_mobile_components` (`query?`, `kind?`), which reads
`pro.beui.dev/r` and lists the license's React Native blocks and screens with
their install slug (`native-<slug>`), kind, catalog page and Expo SDK. Licenses
without mobile access get an error naming the Mobile and Web + Mobile licenses.
Install a mobile item with `get_component` or `get_install_command`.

Pro also has the three beUI Icons tools above.

## Develop

```bash
bun install
bun run dev        # local worker at http://localhost:8787
bun run typecheck
```

## Deploy

Cloudflare Workers Builds deploys the `beui-mcp` worker when a push to `main` changes `mcp/` (root directory `mcp`, watch path `mcp/*`). The site worker excludes `mcp/*`, so each deploys only for its own changes. To deploy by hand:

```bash
bun run deploy
```

Requires `beui.dev` on Cloudflare. Wrangler provisions the `mcp.beui.dev` custom domain on first deploy (see `routes` in `wrangler.jsonc`). To point at a different registry, set the `REGISTRY_URL` var.

OAuth also requires the `OAUTH_KV` namespace configured in `wrangler.jsonc`.

## Historical session storage

The old `BeUiMcp` Durable Object namespace was retired by the
`v2-retire-session-storage` delete migration. Public MCP requests do not use
Durable Objects. Pro authentication continues to use the separate `OAUTH_KV`
namespace.
