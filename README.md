# statewalker-shell-react

## What it is

React views of the statewalker integration fragments: a file explorer, viewers
for images, Markdown, PDF and video, the workspace header items, the web-app
frame and the AI settings tabs. Each package here is the view half of a logic
package: the logic package (for example `@statewalker/explorer.core`) holds
state, commands and slots with no React, and the package here
(`@statewalker/explorer.view.react`) renders them. All packages are published
to npm under `@statewalker/*`.

The core views (`shell.view.react`, `ui.view.react`, `ui.view.shadcn`,
`render.view.react`, `settings.view.react`, `inline.view.react`) moved to
[statewalker-platform](https://github.com/statewalker/statewalker-platform)'s
`packages-react/` with their names (statewalker/statewalker-root#245), and
are released from there. The packages here use their npm releases. This
repository is archived once the integration views have a home
(statewalker/statewalker-root#210).

## The shape: nine view packages, no apps

```
packages/
  workspace.view.react      workspace label header item, switch-workspace button
  explorer.view.react       file-explorer panels (list, breadcrumbs, filter, drag and drop)
  mime.view.image           image/* viewer
  mime.view.markdown        text/markdown viewer and a reusable <Markdown> component
  mime.view.pdf             application/pdf viewer (browser built-in PDF viewer)
  mime.view.video           video/* viewer
  ai-config.view.react      "Remote Models" settings tab
  ai-local-models.view.react "Local Models" settings tab
  webapp.view.react         <SiteFrame>: iframe dock panel for a web app hosted from the workspace
```

| Package | npm |
| --- | --- |
| [`@statewalker/workspace.view.react`](packages/workspace.view.react) | [npm](https://www.npmjs.com/package/@statewalker/workspace.view.react) |
| [`@statewalker/explorer.view.react`](packages/explorer.view.react) | [npm](https://www.npmjs.com/package/@statewalker/explorer.view.react) |
| [`@statewalker/mime.view.image`](packages/mime.view.image) | [npm](https://www.npmjs.com/package/@statewalker/mime.view.image) |
| [`@statewalker/mime.view.markdown`](packages/mime.view.markdown) | [npm](https://www.npmjs.com/package/@statewalker/mime.view.markdown) |
| [`@statewalker/mime.view.pdf`](packages/mime.view.pdf) | [npm](https://www.npmjs.com/package/@statewalker/mime.view.pdf) |
| [`@statewalker/mime.view.video`](packages/mime.view.video) | [npm](https://www.npmjs.com/package/@statewalker/mime.view.video) |
| [`@statewalker/ai-config.view.react`](packages/ai-config.view.react) | [npm](https://www.npmjs.com/package/@statewalker/ai-config.view.react) |
| [`@statewalker/ai-local-models.view.react`](packages/ai-local-models.view.react) | [npm](https://www.npmjs.com/package/@statewalker/ai-local-models.view.react) |
| [`@statewalker/webapp.view.react`](packages/webapp.view.react) | [npm](https://www.npmjs.com/package/@statewalker/webapp.view.react) |

Most packages share one source layout:

```
src/
  index.ts      re-exports public/index.ts and the default init
  fragment.ts   re-exports the default init
  public/       exported components, slots, catalogs, init
  internal/     implementation and tests; not reachable through exports
  styles.css    Tailwind v4 @source globs (ui.view.react also defines the theme)
```

Each package exports `.` and `./fragment` from `dist/` (JS and `.d.ts`) and,
when it has a stylesheet, `./styles` from `src/styles.css`.
`webapp.view.react` has no `./styles` and keeps its sources directly in `src/`. Packages ship both `dist/` and `src/`.

The packages use these `@statewalker` packages from npm: the core views
above, `shell.core`,
`workspace.core`, `workspace.browser`, `render.core`, `mime.core`,
`explorer.core`, `inline.core`, `settings.core`, `webapp.browser`,
`ai-config.core`, `ai-local-models.core`, `shared-baseclass`,
`shared-commands`, `shared-registry`, `shared-slots`, `webrun-files` and (in
tests) `webrun-files-mem`.

## How to run it

1. Install Node.js 24.
2. Enable corepack so the pinned pnpm 10 is used: `corepack enable`.
3. Install: `pnpm install`.
4. Build every package: `pnpm build`.
5. Run the tests: `pnpm test`.

There is no app in this repository to start. The packages are activated by a
host app; see "How a host app wires the packages" below.

## Why it is the way it is

### Logic and view live in separate packages

A `*.view.*` package is the only kind of package allowed to import a UI
library (React, shadcn, the json-render React bindings). The logic packages
stay React-free, so they can be tested without a DOM and a different renderer
could replace these packages. Values that cross from logic to view are data:
a logic package names a component by a string `viewKey`, and the view
package registers the component under that key in the `core:views` slot.

### How a host app wires the packages

Every package with a `./fragment` export has a default export
`init(ctx) => cleanup`. It reads the `Workspace` from `ctx`, registers
components into slots, and returns a function that removes them.

```
host boot
  create Workspace, put it into ctx
  init logic fragments      (shell.core, settings.core, explorer.core, ...)
  init view fragments       (ui.view.react, shell.view.react, settings.view.react, ...)
                            ui.view.react: createRoot(#app).render(<AppRoot/>)
  import each package's ./styles once
```

`ui.view.react` renders whatever is registered under `shell:root` in
`core:views`; `shell.view.react` registers `MainShell` there. Neither imports
the other's components.

### Dependency specifiers

Packages inside this repository depend on each other with `workspace:^`.
Everything else, the core views included, comes from the pnpm catalog in
`pnpm-workspace.yaml` (`catalog:`); `react` and `react-dom` are peers
(`catalog:peers`, `>=18`). The two AI views use the `ai-legacy` catalog: their
logic packages (`ai-config.core`, `ai-local-models.core`) are no longer
released and stay on `workspace.core` 0.8, so these views keep the core views'
0.8-line releases until #53 removes them.

## What will surprise you

- **Components render without colors or spacing.** The host did not import
  `@statewalker/ui.view.react/styles` (theme variables) or a package's
  `./styles` (Tailwind `@source` globs), so Tailwind did not emit its classes.
- **`useAppWorkspace must be used inside <AppWorkspaceProvider>.`** A
  component that uses the workspace hooks was rendered outside `<AppRoot>`.
- **`No adapter registered for ...`** at fragment init. A view fragment ran
  before the logic fragment that installs the adapter it needs (for example
  `SpecStore`, `LayoutStore`, `DockHost`).
- **A dock tab shows "Spec ... is missing." or "Catalog ... is not
  registered."** The panel was restored from the saved layout, but no
  fragment created its spec or registered its catalog.
- **The page stays empty and nothing is logged.** There is no element with
  `id="app"`; `ui.view.react`'s init then skips the mount silently.
- **Nothing renders after the folder is opened.** No component is registered
  under `shell:root`: `shell.view.react`'s fragment was not activated.
- **Cleanup functions return promises.** Most `init` functions return
  `() => Promise<void>`; await them when tearing down.

## Reference

### Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm build` | Build every package with tsdown |
| `pnpm test` | Run every package's vitest suite |
| `pnpm typecheck` | Type-check every package |
| `pnpm lint` / `pnpm lint:check` | Biome check, with or without fixes |
| `pnpm format` / `pnpm format:check` | Biome format, with or without writes |
| `pnpm changeset` | Add a changeset to pick a version bump and changelog text |

### Releases

Packages are published to npm from CI with changesets. After CI passes on
`main`, a job adds a patch changeset for each package whose packed contents
differ from npm and opens a "chore: version packages" pull request; merging it
publishes. Add your own changeset with `pnpm changeset` to choose the bump or
the changelog text. Dependency updates come from Renovate.

### License

MIT. See [LICENSE](LICENSE).
