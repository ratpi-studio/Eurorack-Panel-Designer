# AGENTS - eurorack_panel_designer

This file documents the conventions that match the project in its current form.

## 1. Project snapshot

- Single-page web app for designing Eurorack panels around a central canvas: 3U by default, 1U (Intellijel or Pulp Logic), 2U, 4U, Kosmo, or a custom size.
- The app is local-first: editor state is persisted in the browser, projects can be saved locally, and layouts can be imported/exported.
- Core user flows today include:
  - panel sizing in mm / HP
  - element placement and editing
  - mounting holes and clearance guides
  - reference image overlay
  - undo / redo
  - JSON, PNG, SVG, DXF, KiCad, and STL export, and a drilling table (CSV)
- Next to the editor, content pages for search engines and AI assistants (`src/seo/`): an HP and U calculator, blank panel templates to download, and reference tables and guides, built with the UIPIRATE UI kit.

Keep changes aligned with that product shape: practical, canvas-first, DIY-friendly, and export-oriented.

## 2. Current stack

- Framework: `React 19`
- Build tooling: `Vite` through `vite-plus`
- Language: strict `TypeScript`
- State: `zustand` for the main editor store, with dedicated hooks around history and project workflows
- Styling: `vanilla-extract` only
- UI kit, for the content pages only: `@salnika/uipirate` (UIPIRATE, React + vanilla-extract), vendored as a tarball in `vendor/`
- Notifications: `react-hot-toast`
- Icons: `lucide-react`
- 3D/STL preview and geometry helpers: `three`
- Monitoring / analytics: `@sentry/react` and `@vercel/analytics`
- Tests: `Vitest`
- Package manager: `pnpm`, typically invoked through `vp`

Prefer Vite+ commands when working in the repository:

- `vp install`
- `vp dev`
- `vp lint`
- `vp test`
- `vp check`
- `vp run build`

## 3. Architecture map

- `src/components/`
  - React UI and orchestration.
  - `PanelDesigner` is the main shell.
  - `RightPanel` keeps the project controls on top and three tabs below: Display, Properties, and Components (`ComponentList`). The open tab is a preference (`useRightPanelTab`); canvas selections open Properties unless Components is open.
  - `PanelCanvas` and its hooks handle canvas interaction and rendering orchestration.
  - `ResourcesMenu`, in the header, links the content pages. Its links stay in the DOM while the menu is closed (`hidden`), since search engines follow the links of the rendered editor, where React has replaced the static summary of `index.html`: keep them rendered, and add a link there with each new content page.
- `src/store/`
  - `panelStore.ts` is the main persisted Zustand store.
  - `usePanelHistory.ts` owns undo / redo behavior.
  - `useProjects.ts` owns save/load/import/export workflows and browser project management.
- `src/lib/`
  - Non-React model logic, geometry, unit conversion, serialization, storage helpers, export builders, and canvas drawing helpers.
  - `src/lib/canvas/` contains drawing and transform logic used by the canvas and PNG export path.
  - `src/lib/view3d/` contains the live 3D view: a `three` scene that renders the STL geometry from `exportStl.ts`, and camera framing math.
  - `elementTransforms.ts` builds copies, mirrors and grid or circular arrays of elements, with new ids. `patternTool.ts` runs them as Fusion-like commands (mirror, rectangular and circular patterns): their settings, the result to preview, the guides and handles the canvas draws (`src/lib/canvas/patternOverlay.ts`), and the snapping of their references. `usePatternCommand` (`src/components/PanelDesigner/`) holds the running command; the canvas renders its preview instead of the model while it runs, and only OK changes the design, in one undo step. `useElementClipboard` holds the in-memory clipboard, kept out of the persisted store. `elementAlignment.ts` aligns, spaces and nudges elements.
  - `blankPanel.ts` makes the panel a new design starts from (`createBlankPanelModel`) and its mounting holes, and reads the address that starts the editor on a blank panel (`readOpenPanel`: `?hp=<width>` in 3U, with `format` for 1U and Kosmo, whose width is in `mm`; `useProjects` saves the work in progress first). The panel templates link to it.
  - `parts.ts` is the catalog of real parts (the hole to drill for them, the nut or washer they show on the front) and of knobs, with the sources of their numbers. `elementParts.ts` applies a part to an element (`applyPartChoice`) and outlines the hardware on the front (`getFrontOutline`, `findCrowdedElements`).
  - `cutPlan.ts` sorts the cut-outs of a panel into merged polygons and plain shapes for the outputs that draw outlines: `exportKicad.ts` and `exportDxf.ts`. `drillingTable.ts` lists the holes one by one. `buildDesignSilkscreen` (`exportStl.ts`) gives the design layer as polygons to the KiCad silkscreen, whose polygons have no holes: `polygonFracture.ts` joins them to the outline.
  - `src/lib/text/` contains the text pipeline: the curated fonts (`textFonts.ts`, files and licenses in `public/fonts/`), on-demand font loading (`textFontLoader.ts`), the layout every output draws from (`textLayout.ts`), and the polygons the STL extrudes (`textPolygons.ts`).
- `src/i18n/`
  - User-facing copy lives here. The app currently ships with `en_US.ts`.
- `src/styles/`
  - Shared theme tokens and global styles via `vanilla-extract`.
- `src/seo/`
  - The content pages: React pages built with the UI kit, rendered to plain HTML at build time, since no major AI crawler runs JavaScript. `pages/index.ts` lists them (`CONTENT_PAGES`); each page module holds its metadata, FAQ and sections.
  - `render.tsx` is the server entry: it renders the pages, and `siteFiles.ts` the sitemap, `robots.txt` and `llms.txt`. `components/` holds the shared frame (`SeoLayout`, numbered `Section`, `DataTable`, `Faq`, `Prose`).
  - `pages/terms.tsx` holds the terms of use (group `legal`, linked from the footer, the editor's header and its export menu), with the privacy and legal notices. Keep its privacy section true to what leaves the browser: update it, its `TERMS_UPDATED` date and the changelog together when the app starts sending data somewhere new (a new analytics, monitoring or storage service, a new upload).
  - `templates.ts` holds the blank panel templates, one 3U panel per width from 1 to 42 HP, and `templateFiles.ts` writes their files (SVG outline, STL, `.kicad_pcb`) with the editor's export builders. `pages/templates.tsx` lists them all; `pages/templateWidth.tsx` makes the page of each width named in `TEMPLATE_PAGE_WIDTHS_HP` (`paths.ts`), in the group `templates`, which the navigation and the footer leave out. `pages/templates1u.tsx` and `pages/templatesKosmo.tsx`, in the same group, list the 1U and Kosmo ones. `paths.ts` lists every page and file path as plain values, for the build plugin: add a path there with its page. `vercel.json` serves the STL and `.kicad_pcb` files with `X-Robots-Tag: noindex`, since search engines would index them as pages of text; the SVG outlines stay indexable, as images.
  - `islands/` holds the parts that run in the browser, such as the calculator: the build renders each one on its own, and its client entry (listed in `islands/entries.ts`) hydrates that HTML.
- `scripts/`
  - Small maintenance scripts, such as the SVG library manifest generator.
  - `seo/plugin.ts` publishes the content pages: at build time it runs a client build (one stylesheet and the island scripts, in `assets/seo/`, apart from the editor's chunks) and a server build of `src/seo/render.tsx`, then adds the rendered pages to the output. The dev server serves the very same files, built on the first request and again after a source file changes.
- `vendor/`
  - The UI kit's package, as the tarball its repository publishes.
- `api/`
  - Vercel Functions: `sentry-tunnel.ts` relays error reports, and `order.ts` stores and serves the designs ordered on Etsy.
  - Ordering is behind the `VITE_ORDERING_ENABLED` flag, read at build time by the app (`isOrderingEnabled` in `src/lib/order.ts`) and at runtime by `api/order.ts`, which only gates new designs.
  - `order.ts` repeats the widths and filament ids of `src/lib/orderCatalog.ts` instead of importing app code; its tests check that both agree. Change them together, and mirror price or width changes on the Etsy listing.
- `github-pages/`
  - The page published on GitHub Pages. It redirects to the Vercel deployment and hands over the data saved in that origin's localStorage, which `src/lib/githubPagesMigration.ts` imports. Keep its storage keys in sync with the app.

## 4. Code conventions

- Always write application code in TypeScript (`.ts` / `.tsx`).
- Prefer named exports. The current app entry points already follow this pattern.
- Use `PascalCase` for React components and `camelCase` for utility / domain modules.
- Prefer path aliases for cross-folder imports:
  - `@components`
  - `@lib`
  - `@store`
  - `@i18n`
  - `@styles`
- Keep React components focused on rendering and orchestration.
- Move calculations, geometry, serialization, and export logic out of components and into `src/lib/`.
- Keep new user-facing copy in the i18n layer instead of hardcoding strings in components. The content pages are the exception: they are English content, written in their page module.
- Content pages use the UI kit's components (`@salnika/uipirate`) and its tokens (`vars`) in their `.css.ts`, not the editor's theme; the editor does not use the kit. Links that look like buttons go through `ButtonLink`, since the kit's `Button` only renders `<button>`.
- Take the editor's colors from `vars.color`, never as hard-coded shades: `surface` for panels and dialogs, `field` for form fields, quiet buttons and menus, `hover`, `selected` for the chosen option of a switch or a tab list, `accentSoft` behind what is switched on. Sections sit straight in their card: no card in a card, and shadows only under what floats (menus, dialogs, tooltips). Labels are in sentence case.
- The whole site is set in Geist and Geist Mono, declared in `src/styles/uiFonts.ts` and shared with the content pages. Take them from `vars.font` in the editor; the canvas labels use them through `themeValues.font`. Panel texts have their own fonts (`textFonts.ts`).
- Use `vanilla-extract` `.css.ts` files for styling. Do not introduce Tailwind, CSS modules, or CSS-in-JS.
- Show a page or a view that is loading with `SphereLoader` (`src/components/SphereLoader`), with a label saying what loads; `Sphere` is the drawing alone, sized and coloured by the variables of `Sphere.css.ts`. The boot splash of `index.html` draws the same sphere in plain CSS, since it shows before any script runs: change `src/lib/sphereGeometry.ts` and the splash together.
- Take icons from `lucide-react`, imported by name so only the icons used are bundled. `LucideProvider` in `App.tsx` sizes them to 16 px; pass `size` only to depart from it.
- Actions are icon-only buttons with a tooltip: use `IconButton` (`src/components/IconButton`), whose `label` is both the accessible name and the tooltip, with the `outline`, `ghost`, `primary` or `danger` variant, and `aria-pressed` for toggles. Anything else gets a tooltip from a `data-tooltip` attribute, and `iconLabelProps(label)` names an element that only shows an icon. `TooltipLayer`, mounted once in `App.tsx`, shows them on hover and keyboard focus, never on touch. Keep a text label only where it is needed: calls to action (order, buy, download), dialog buttons, menu items, buttons whose label carries a value ("Use Ø… mm"), and the toggles of the compact layout, since touch screens have no hover. An icon next to a label stays decorative (Lucide hides it from screen readers). Panel parts Lucide lacks (jack, knob, toggle, LED, insert, oval, slot) are drawn in `src/components/ElementTypeIcon/elementIcons.ts` with `createLucideIcon`, on Lucide's 24 px grid.

## 5. State and model rules

- `PanelModel` and related types in `src/lib/panelTypes.ts` are the source of truth for the editor data model.
- The canvas must remain a projection of store state, not an independent source of truth.
- Elements can be `hidden` or `locked`. Both stay in the model and in saves. Hidden elements are left out of everything that draws or builds the panel (canvas, 3D view, PNG/SVG/KiCad/STL exports, orders): go through `getVisibleElements` / `withoutHiddenElements` (`src/lib/elementVisibility.ts`) in any new output. Locked elements are only left out of canvas picking, moving, and resizing (`isElementInteractive`).
- Panels have a format (`PanelModel.format`): a system (`system`, Eurorack or Kosmo), a Eurorack row of 1U to 4U with a 1U standard, and `custom` for any size, which overrides the others and keeps them for when it is unchecked. `src/lib/panelFormat.ts` holds the geometry (HP pitch, rack unit, cut widths, format heights, Kosmo width steps, hole offsets, with their sources) and only imports types, so `panelTypes.ts` can import it. Read a format through `getFormatSpec` (`getRackFormatSpec` only knows the Eurorack rows). Change the size of a design through `src/lib/panelSize.ts` (`setPanelFormat`, `setPanelWidthHp`, `setPanelWidthMm`, `setPanelHeightMm`), and read dimensions from `resolvePanelDimensions`, which normalization also goes through: never set `dimensions` by hand. Only 3U panels can be ordered (`isEurorack3uFormat`).
- A panel is as wide as it is cut, not as wide as its pitch on the rack grid: take its width from `panelWidthMmForHp` (`panelFormat.ts`), or `panelWidthMmForKosmoSteps` on Kosmo, through `resolvePanelDimensions`, `createPanelDimensions` or `panelDimensionsFromHp`, never from `widthHp * DEFAULT_MM_PER_HP`. `hpToMm` is the grid pitch, which mounting holes and rails follow. Normalization recomputes the width from `widthHp`, so saved designs pick up any change to the table.
- Panel mounting holes sit on the rails, not on the panel: `buildColumnXs` (`mountingHoles.ts`) anchors the first column at `horizontalOffsetMm` from the left edge and puts every other one a whole number of `DEFAULT_MM_PER_HP` from it. Keep any new placement on that grid, and keep the drawing it comes from in the comment. Kosmo panels are the exception: their metric widths leave the grid, so `buildEdgeColumnXs` puts one column `horizontalOffsetMm` from each edge. Pass `format.system` to `generateMountingHoles` wherever panel holes are built.
- Jacks, knobs, switches and LEDs can stand for a real part (`partId`), and knobs name the knob that goes on them (`knobId`). Normalization drops the ids that do not exist or do not fit the element type. The part only sets the hole when it is picked: the element keeps its own `diameterMm`, which users may change. New elements start as the part `getDefaultPartId` gives for the panel's system (Kosmo takes 1/4 in jacks): pass `format.system` to `createPanelElement` wherever the palette creates one.
- Switches have a round hole (`diameterMm`, for toggles) or a rectangular one (`widthMm` × `heightMm`), so a switch is not always a box. Where a geometry depends on the hole shape, go through `hasRoundHole` (or `isCircularElementProperties` on the properties) rather than the element type.
- Sliders (`slider`) are the one element with several cut-outs: a rectangular slot, `heightMm` along the travel, and two screw holes on its axis (`src/lib/sliderGeometry.ts`). `getElementCutoutShapes` returns them all: build outputs from it, not from the type. Their parts are in a catalog of their own, `SLIDER_PARTS` in `parts.ts`, since `PANEL_PARTS` describes round holes.
- When changing the panel schema or element model, update all affected layers together:
  - `src/lib/panelTypes.ts`
  - normalization logic
  - serialization / deserialization
  - persisted Zustand migrations in `src/store/panelStore.ts`
  - local project storage compatibility
  - exports and geometry helpers
  - relevant tests
- Browser persistence matters in this project. Backward compatibility or explicit migration is required when saved data formats change.
- Browser storage is small (about 5 MB per origin, shared by the autosave and saved projects). The store persists through `createPanelStateStorage` (`src/lib/panelStateStorage.ts`), which never throws: when storage is full it keeps saving the design without the reference image and warns the user. Keep large payloads out of the persisted state, or downscale them like reference images.

## 6. Canvas, geometry, and export guidance

- Keep unit conversion (`cm`, `mm`, `HP`), mounting hole generation, clearance rules, and geometry helpers testable without React.
- Canvas interaction logic belongs in the dedicated canvas hooks and `src/lib/canvas/` helpers, not in unrelated UI components.
- Hover, click, and drag pick elements through `pickElementAtPoint` (`src/lib/canvas/elementGeometry.ts`): cut-outs before the design layer (`isDesignElement`), which is drawn around them, then the smallest element, then the one placed last. The design layer also gives way to mounting holes, and to placing from the palette, except for a selected element.
- Export logic belongs in `src/lib/` and supporting store hooks, not inline in presentation components.
- `three` is already part of the project for STL generation / preview. Reuse that stack for 3D-related work instead of adding another rendering solution.
- Cut-outs that overlap each other or cross the panel edge are merged into single openings in every output (STL, SVG, KiCad, canvas, PNG). `splitOverlappingCutouts` (`src/lib/panelSurface.ts`) finds them; `mergePanelSurface` (`src/lib/mergedPanelSurface.ts`) merges them with `polygon-clipping`. Designs without overlaps keep their exact previous output.
- `polygon-clipping` stays out of the startup bundle: only modules loaded on demand import it (`exportStl`, `exportSvg`, `exportKicad`, `mergedPanelSurface`, `text/textPolygons`), so Rolldown puts it in its own chunk. Load these modules with `import()`, like the export handlers in `useProjects.ts` and `loadPanelSurfaceMerge` for the canvas.
- Leave chunking to Rolldown: do not add `manualChunks` or `codeSplitting` groups. In 0.10.0, manual vendor chunks and Rolldown's runtime helpers imported each other in a cycle, and every page load crashed in production while the dev server worked. `chunkCycleGuardPlugin` (`scripts/chunkCycleGuard.ts`) now fails the build on any cycle between chunks, in the app's build and in the content pages' client build. After touching the build setup, load the production build (`vp build`, then `vp preview`), not only the dev server.
- Panels print in two colors: the panel body, and the design layer (SVG patterns and texts) raised on the front in `designColor`. The design layer shares one relief, `PanelModel.designRelief`: never give a pattern or a text a height of its own. `designLayer.ts` holds the helpers every output shares; the STL merges the layer into one extrusion (`buildDesignLayerPolygons`).
- Every output draws text from the same outlines: `getLabelTextLayout` (canvas and PNG through `Path2D`, SVG as paths, STL through `textPolygons`), so they match. Text over an SVG pattern either clears it (the knockout zone is the text's ink bounds grown by the padding, see `getLabelKnockoutRing`) or merges with it. Fonts load on demand with `loadTextFonts`: await it before a synchronous export builder, and re-render on `subscribeTextFonts` in live views. The `opentype.js` package is only loaded with `import()`, so it stays out of the startup bundle.
- New parts and knobs need numbers from a datasheet or the seller's page: add them to `PANEL_PARTS` or `PANEL_KNOBS` with their source in the comment of `parts.ts`, and a label in `properties.partOptions` or `properties.knobOptions`. `parts.ts` only imports types from `panelTypes.ts`, which imports it: keep it that way to avoid a module cycle.
- The knob, slider cap, nut and washer outlines are an editor overlay (`showHardware`), like the dimensions: never draw them in an export.
- New fonts must print well at small sizes and carry an SIL OFL or Apache 2.0 license: add the file and its license under `public/fonts/<folder>/`, an entry in `TEXT_FONTS` (with its measured stem width), and a label in `properties.fontOptions`.
- Content pages must read whole without JavaScript: render their text and tables in the page, and keep what needs the browser in an island. Read every number from `src/lib`, as the calculator reads `src/lib/rackCalculator.ts`, so a page never quotes a size the editor no longer applies. Show the FAQ a page describes in its JSON-LD on the page itself. Content pages load no script but their island's, and never get styles or content from a script: their styles are the stylesheet the build writes, and a few lines inline in the head (`CRITICAL_STYLES` in `document.ts`) paint the dark ground and opt into the browser's cross-fade between pages before it loads, so no white shows. `index.html` opts into that cross-fade too. `templateFiles.ts` imports the export builders, and `three` and `polygon-clipping` with them: only the server entry (`render.tsx`) may import it, never a page or an island. `src/seo/render.test.ts` checks one `h1` per page, title and description lengths, canonical URLs, internal links, JSON-LD, the scripts each page loads, and the inline styles.
- If you add a new element type, wire it through the full pipeline:
  - element type definitions
  - element factory / defaults
  - properties editor UI
  - canvas rendering
  - clearance / mounting-hole interactions if relevant
  - serialization
  - export logic
  - tests

## 7. Testing and quality

- Add or update Vitest coverage for non-trivial business logic, especially in:
  - units and conversions
  - hole generation
  - element geometry
  - serialization / migrations
  - storage
  - export helpers
- Keep tests under the existing `src/lib/**/*.test.ts` pattern; the content pages have theirs under `src/seo/**/*.test.ts`.
- Run `vp test`, `vp lint`, and `vp run build` after meaningful changes when feasible.

## 8. Documentation and repo-specific notes

- Keep documentation in English.
- Update `README.md` when user-facing behavior or setup changes materially.
- `CHANGELOG.md` is consumed by a virtual module in `vite.config.ts`. Keep the existing heading format (`## version - date`) unless you also update the parser.
- Keep this `AGENTS.md` file in sync when project conventions evolve.

## 9. Dependency policy

- Prefer the existing stack and patterns before adding new libraries.
- The UI kit is not on the public npm registry, so `package.json` points at `vendor/salnika-uipirate-<version>.tgz` and installs need no token. To update it, pack the new version in the kit's repository (`yarn pack`), replace the tarball, and run `pnpm add @salnika/uipirate@file:vendor/<tarball>`.
- Favor lightweight dependencies with a clear maintenance story.
- Do not introduce:
  - another frontend framework
  - another state manager unless the architecture is intentionally changed
  - another styling system

## 10. Monitoring

- Sentry is initialized in `src/instrument.ts`, which `src/main.tsx` imports first.
- Errors thrown before Sentry starts, such as a bundle that fails to load or evaluate, are sent by the inline script of `index.html` through the tunnel. It only needs the `VITE_SENTRY_*` values that `vite.config.ts` sets (the DSN included) and stays silent once `instrument.ts` sets `window.__sentryStarted`. Keep it free of imports.
- It only reports from official deployments: `vite.config.ts` sets the environment at build time (`vercel-<env>` on Vercel, `SENTRY_ENVIRONMENT` elsewhere). Local dev servers, local builds, and forks stay silent.
- Releases are named after the commit SHA; there is no release file to bump.
- When a user-facing flow catches an error to show its own message, also report it with `reportError` from `@lib/monitoring` (`reportDegradation` for fallbacks that return a degraded result).
- Session replay only records sessions that hit an error, and keeps form inputs masked.
- Usage counts and export durations go through `src/lib/editorMetrics.ts`. Record them from action handlers using fixed categories for actions, formats, and results. The metrics filter removes the user attributes that Sentry adds before sending.
