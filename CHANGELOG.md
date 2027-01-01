# Changelog

## 0.21.1 - 2027-01-01

- A lighter look for the editor: fewer frames and shadows, one set of dark tones, softer highlights on what is selected, and labels in sentence case.
- The changelog in the editor no longer shows the marks of its bold words.

## 0.21.0 - 2026-12-31

- New **Slider** element, for slide pots and slide switches: a slot for the lever and the two screw holes past its ends, which move and turn together. The Part menu has slide pots of 20, 30, 45 and 60 mm of travel (Bourns PTL and PTA, Alpha) and SPDT and DPDT slide switches (E-Switch 500, the size of the Salecom TS-13 and TS-11). The canvas outlines what the cap covers over its travel, in red where it runs into another component. Turn the screw holes off for sliders held by their circuit board.
- New **DXF** export, for laser cutters and CNC routers: the outline of the panel and its cut-outs in millimeters, on two layers.
- New **drilling table** export (CSV): the position and size of every hole, from the top left corner of the panel.
- The **KiCad PCB** export puts the texts and SVG patterns on the front silkscreen.
- New blank panel templates for **1U** (Intellijel and Pulp Logic), at /eurorack-1u-panel-templates/, and for **Kosmo**, at /kosmo-panel-templates/, with the same files and the same **Open** link as the 3U ones.
- Align elements by their edges or their centers, space them evenly, or center one on the panel, from the **Copy, align & pattern** box. The arrow keys move the selection by 1 mm, or 0.1 mm with `Shift`.
- The canvas takes the whole height of the window, under a thinner header. The keyboard shortcuts now open from a button above it, next to new undo, redo and reset view buttons.
- The editor is now set in Geist, the font of the reference pages.
- On touch screens, pinch to zoom and drag with two fingers to move the view.
- Share a design by link, from the share button of the project panel. This has been available since October 2026 and was missing from this list. The Terms of use now say what a shared link stores.
- Fixed: Delete and Backspace removed the selected element behind an open dialog, Escape did not close the order dialog, and dragging the bottom clearance line quickly moved the top one.

## 0.20.2 - 2026-12-30

- The editor records counts for key actions and measures how long exports take. The Terms of use describe the usage metrics sent to Sentry.

## 0.20.1 - 2026-12-30

- Updated the app's dependencies and kept custom text rendering and exports working with the new version of Three.js.

## 0.20.0 - 2026-11-11

- New **blank panel templates**, at /eurorack-panel-templates/: a blank 3U Eurorack panel for every width from 1 to 42 HP, to download as an SVG outline, an STL (2 mm thick) or a KiCad board outline. They are cut at the widths Doepfer publishes, with their mounting holes on the grid of the rails, and are the very files the editor exports for a blank panel. The most common widths, such as 4, 8 or 12 HP, also have a page of their own, with the panel drawn to scale, its dimensions and the position of each hole.
- **Open** on a template starts the editor on a blank panel of that width. The address `/?hp=12` does the same for any width: the design in progress is saved as a project first, as **New project** does.
- The editor's header has a new **Tools, templates and guides** menu (the book button), which links the calculator, the templates and the reference pages.

## 0.19.0 - 2026-10-15

- New **Terms of use** page (`/terms/`), linked from the scale button in the editor's header, under the export formats, and at the foot of every content page. The editor stays free for personal use, but the files it exports, and panels or other objects made from them, may not be sold; panels ordered from the editor are made and sold by the RatpiSynth shop on Etsy. The page also says what data leaves the browser (hosting, visit counts, error reports, orders), and holds the legal notice.

## 0.18.0 - 2026-10-03

- Copy, cut and paste placed elements with `Ctrl/Cmd + C`, `X` and `V`, or duplicate them with `Ctrl/Cmd + D`. Each paste lands a little further down and to the right (one grid step when the grid snaps, 5 mm otherwise), and the copies stay on hand when you open another design, so you can carry elements from one panel to the next. Copies come unlocked.
- New **Mirror**, **Rectangular pattern** and **Circular pattern** commands, which work like Fusion's: they apply to the selection, show their result on the canvas as you change them, and only change the design on **OK** (or Enter), in one step to undo. Esc or **Cancel** leaves the design as it was.
  - **Mirror**: click the panel where the mirror line goes, vertical or horizontal. It snaps to the middle of the panel and to the centers of the other elements, and can be dragged afterward. Keep the original to add a mirrored copy, or not to move the selection across. Slots, rectangles and triangles turn into their mirror image, and the holes around an element follow; texts and SVG patterns keep reading the right way and only move.
  - **Rectangular pattern**: drag the two arrows on the canvas to set the spacing (snapped to the grid, 10.16 mm, 2 HP, across by default), and set the number of columns and rows.
  - **Circular pattern**: click the panel to place the center (it snaps to other elements, for a ring of LEDs around a knob), drag the arrow to set the diameter, and set how many elements, over what angle, turned with the circle or not.
- Right-click an element on the canvas for a menu with cut, copy, paste, duplicate, the three commands, and delete. A right drag still pans the view.
- The **Copy, mirror & pattern** box sits at the top of the properties of a selection.

## 0.17.0 - 2026-09-30

- Reference images can be calibrated from two points, like the canvases of Fusion: select the image, click the ruler button in its properties, click the two ends of a length you know on the image (the holes of a panel you measured, a ruler in the photo), then enter that length in millimeters. The image scales to it, keeping its proportions and its rotation, and the first point stays where it was. Clicking again picks another pair of points, and Esc cancels.

## 0.16.0 - 2026-09-26

- New Kosmo format, the large format started by Look Mum No Computer, picked in the Format bar next to 1U to 4U. Kosmo panels are 200 mm high, and their width comes in steps of 2.5 cm, set in centimeters or millimeters and cut at the full width. Their mounting holes sit 3 mm from the top, the bottom and each side, one column per side: Kosmo widths leave the 5.08 mm grid of Eurorack rails, and Kosmo cases hold panels with sliding nuts or wood screws anywhere along the rails. A slot, if you pick one, runs inward from there so it stays off the edge.
- Switching a design to Kosmo keeps its elements where they are and its width to the nearest 2.5 cm, and switching back finds the Eurorack row picked before. The canvas and the width box leave HP out on Kosmo panels.
- New parts in the Part menu of jacks: Switchcraft (112A, 11, 12A) and Rean (NYS229, NYS230) 1/4 in jacks, and Johnson (108-09xx) and Tayda (J072, which also stands for the Hirschmann BIL 20) 4 mm banana sockets, each with the hole its datasheet calls for, and its nut, washer or insulated head outlined on the canvas. Thonkiconn jacks now say they are 3.5 mm.
- New jacks placed on a Kosmo panel start as Rean 1/4 in jacks, in the 10 mm hole Kosmo builders drill. On Eurorack panels they still start as Thonkiconns.
- Kosmo panels cannot be ordered on Etsy, like every format but 3U.
- The panel dimensions page now covers Kosmo, and the drill sizes page the 1/4 in jacks and banana sockets.

## 0.15.0 - 2026-09-25

- New HP and U calculator, at /eurorack-hp-calculator/: convert HP to millimeters and back, with the width each panel is cut at, get the height of 1U (Intellijel or Pulp Logic), 2U, 3U and 4U panels, see the panel drawn to scale with the mounting holes the editor gives it, and work out the height of a case from its rows (a 19-inch rack row holds 84 HP).
- The reference pages (HP to mm, panel dimensions, drill sizes, 3D printing a panel, KiCad export) have a new look, from the UIPIRATE design system, and a navigation bar that links them all. Their frequently asked questions are now shown on the page too.
- A turning wireframe sphere now shows while things load: when the editor or an order page opens, while an order's design is fetched, and while the 3D view and the STL preview load.
- Moving from one reference page to another, or to the editor, cross-fades over their dark background instead of flashing white, in the browsers that can. The reference pages still run no script, apart from the calculator's.

## 0.14.0 - 2026-09-21

- The project panel is tidier: the project name with a dot for unsaved changes, then one row of file actions (new, save, import a JSON design, import a reference image) with the export button on its right, then the saved projects with their open and delete buttons. The export button shows the format it exports to, and its menu now closes on Escape or on a click elsewhere.
- Buttons show their icon alone, and say what they do in a tooltip when hovered or focused with the keyboard: the header, the 2D and 3D view buttons, the tabs of the right panel, the palette, the component list, the properties, the mounting holes and the reference image. The order button, menus, dialogs, and the buttons of small screens keep their text, as touch screens have no tooltips.
- The Display tab turns its checkboxes into a row of toggle buttons (grid, snapping, mounting holes, dimensions, knobs and nuts), next to the reset view button.
- The palette's clear button is greyed out when no element is picked.

## 0.13.0 - 2026-09-21

- Panels can now be 1U, 2U, 3U, or 4U high, picked in the new Format bar of the width box. 3U stays the default, at 128.5 mm.
- 1U comes in its two standards, which do not fit each other's cases: Intellijel (39.65 mm high) and Pulp Logic tiles (43.18 mm high, in multiples of 6 HP, with their mounting holes 5.08 mm from the edge instead of 7.5 mm). Picking a format moves the mounting holes where its drawing puts them.
- No brand publishes 2U or 4U panels: they take the rack unit less the rail lips, as 3U does (84.05 mm and 172.95 mm high), and the width box says so.
- Check "Custom size" to give the panel any width and height in millimeters, from 5 to 1000 mm. Unchecking it brings back the format picked before. Custom panels keep their mounting holes on the rail grid.
- Changing the format keeps the elements where they are, and the width in HP where the format allows it.
- Only 3U panels can be ordered on Etsy for now: the order dialog says so for the other formats.
- The canvas shows panel sizes to two decimals, as 1U heights need them.

## 0.12.1 - 2026-09-20

- Panels are now as wide as they should be cut. A panel used to be exactly its width in HP times 5.08 mm, the pitch of the rack grid, which leaves nothing to assemble modules side by side: a 6 HP panel came out at 30.48 mm instead of the 30.00 mm Doepfer publishes. Panels now follow the widths of the A-100 construction details, and the widths that table leaves out are cut 0.35 mm under the grid. Designs saved before open at their corrected width, and their elements keep their position.
- Mounting holes now land where a rail can take them. Their first column is 7.5 mm from the left edge of the panel and every other column a whole number of HP from it, as the A-100 front panel drawing has it, so the screws meet the threads of the rails whatever the width. Before, the columns were placed from each edge and ended up a fraction of an HP off. Wide panels take a column every 10 HP and always one at each end, instead of a pair of columns every 10 HP: a 42 HP panel goes from 18 holes to 10, and a panel of 11, 21 or 31 HP no longer gets a hole 2 mm from its right edge.
- The width box now says that panels are 128.5 mm high (3U), which no screen mentioned before.

## 0.12.0 - 2026-09-19

- Jacks, knobs, switches, and LEDs can now stand for a real part, picked from the new Part menu in their properties: Thonkiconn jacks, Alpha 9 mm pots, Bourns PEC11R encoders, Dailywell mini and sub-mini toggles, and 3 mm and 5 mm LEDs. The part sets the hole to drill for it, from its datasheet. You can still change the diameter, for instance to leave some play in a 3D print, and "Use Ø… mm" brings back the recommended one.
- Knobs also get the knob that goes on them: Davies 1900H clone, Rogan PT-1PS, PT-2PS, or PT-3PS, or the Thonk Tall Trimmer Topper.
- The canvas outlines the knob, nut, or washer of each part, and turns it red when it runs into another component, such as two knobs too close together or a knob over an LED. The properties of the element say so too, and so does the order dialog. Hide the outlines with "Knobs and nuts" in the Display tab; they are only a guide, and the exports leave them out.
- New elements start as the most common part: Thonkiconn jacks (6 mm hole instead of 8 mm), Alpha 9 mm pots with a Davies knob (7 mm instead of 10 mm), sub-mini toggles (a 5 mm round hole instead of an 8 × 16 mm rectangle), and 3 mm LEDs. Elements already placed keep their size.
- Switches can have a round hole, as toggles need, or a rectangular one: pick "Custom round hole" or "Custom rectangular hole" in their Part menu. The 3D view and every export cut round switches as circles.
- The palette gives each element an icon of its own, so jacks, knobs, switches, and LEDs no longer look alike, and describes it on hover. Buttons, tabs, menus, and dialogs have icons too.

## 0.11.1 - 2026-09-19

- Clicking on the canvas now picks what you see under the pointer, even when it lies under a bigger element. Cut-outs (jacks, knobs, and the other holes) come first, as they show through texts and SVG patterns, then the smallest element. An SVG pattern over the whole panel no longer hides the elements placed before it: click them to select or drag them, and click where nothing else is to select the pattern. Mounting holes can be clicked through patterns and texts too.
- With an element picked in the palette, clicking on a text or an SVG pattern now places the element there instead of selecting the pattern. The element you just placed can still be dragged.

## 0.11.0 - 2026-09-18

- The right panel now has three tabs under the project controls: Display, Properties, and Components. Selecting something on the canvas opens Properties, and the open tab is remembered.
- The new Components tab lists every placed element. Click to select (Shift-click to add), double-click a name to rename it, and hide, lock, or delete elements from the list. Hidden elements stay in the project but are left out of the canvas, the 3D view, the exports, and orders, and the order dialog tells you about them. Locked elements can no longer be picked or moved on the canvas.
- The properties of the selected element now show its name, as in the Components tab, and its type in plain words.

## 0.10.1 - 2026-09-18

- Fixed the app not starting since 0.10.0: the page stayed blank, with the error "t is not a function" in the console.
- Errors that stop the app from starting are now reported, so such a failure no longer goes unnoticed.

## 0.10.0 - 2026-09-18

- Text now prints: it is part of the STL export and of the 3D view, raised like the SVG patterns, at the same height and in the design color. Where text lies over a cut-out, it is cut away like the patterns.
- Pick the font of each text among five bundled fonts chosen to print well at small sizes: Roboto Bold, Barlow Condensed Bold, JetBrains Mono Bold, Michroma, and Orbitron Bold (all under the SIL Open Font License). The canvas, PNG, SVG, and STL all draw the same outlines, and the SVG export turns text into paths, so it no longer depends on the fonts installed where the file is opened.
- Choose what text does over an SVG pattern: clear the pattern around it (the default, with an adjustable clearance, 1 mm by default), or merge into the pattern at the same height.
- The text's color is the design color, now also editable from the text's properties: it applies to every text and SVG pattern, since panels print in two colors.
- The relief thickness and penetration are now set once for the whole panel and shared by every text and SVG pattern, from the properties of either. Designs saved before keep the tallest relief of their SVG artwork.
- A warning appears in the properties of text that is likely too small to print (under 6 pt, or strokes under about 0.4 mm), or that uses characters its font does not have.
- The SVG export now fills SVG patterns and text with the design color, as they print.
- Added ordering your panel 3D printed on Etsy. "Order this panel" shows the print preview in the filament colors you pick (white, black, or sky blue), the price (9 € plus 1 € per HP, up to 42 HP), and anything to check, then gives you a design code. The code's page shows the design, copies the code, and opens the Etsy listing, where you choose the width and paste the code in the personalization field.

## 0.9.0 - 2026-09-18

- Added a live 3D view of the panel as it will be exported to STL. Switch the render area between 2D, 3D, and 2D + 3D with the buttons above it; the choice is remembered. The model follows every edit and uses the panel and design colors, with the SVG relief on the front and inserts on the back. Drag to rotate, right-drag to pan, and scroll to zoom; "Reset view" reframes both views. The STL export dialog shows the same 3D view, and the 2D canvas now fills the whole render area.
- Overlapping cut-outs, such as two jacks or a screw hole touching a jack, are now merged into a single opening, and cut-outs that cross the panel edge open onto it, in every export and on the canvas. Before, the STL could keep walls inside the opening, KiCad exports had crossing Edge.Cuts lines that KiCad rejects, and the SVG export filled the overlap with the panel color again.
- Rotated cut-outs now come out rotated in the STL, SVG, and KiCad exports, turned the same way as on the canvas; rotated text too in the SVG export.
- Inserts are now built on the back of the panel, opposite the SVG relief, and no longer fill the cut-outs next to them.
- Fixed slots having their rounded ends curved inward in the STL export.
- Fixed STL files having their faces turned inside out.
- SVG artwork relief is built more reliably, stroked lines included. When part of it still cannot be built, the STL export keeps the rest and warns you, instead of silently dropping the whole relief.
- New designs start with a brighter blue panel.
- The app loads less code at startup: the SVG and KiCad export code now loads only when needed.

## 0.8.1 - 2026-09-18

- Fixed the editor breaking and autosave silently stopping once browser storage was full, typically after importing a large reference image. The design keeps being saved (without the image when it does not fit), and a message explains what happened.
- Large reference images are now downscaled on import (2048 px max) so they fit in browser storage.
- Saving a project now shows an error when browser storage is full instead of failing silently.
- The GitHub Pages address now redirects to eurorack-panel-designer-oss8.vercel.app and brings along the designs and projects saved there.
- Error reports no longer include IP addresses. When an error occurs, a replay of the session is attached to help fix it; form inputs stay masked.

## 0.8.0 - 2026-09-18

- Placed elements are now tinted with their palette color (translucent fill, solid outline), so cut-outs are easy to tell apart. Text and SVG artwork keep the design color, and exports still use the panel and design colors.
- Added measurements on the canvas: diameters inside round holes, width × height inside other shapes, and dimension lines along the sides of the selected element. Toggle them with the new "Dimensions" display option.
- Added resize handles on the selected element: round holes grow around their center, other shapes keep the opposite side in place (even when rotated), and text scales its font size. Sizes snap to 0.5 mm steps; hold Shift to resize freely.
- Fixed SVG artwork getting deselected after dragging one of its handles.
- Fixed a crash on the canvas when the browser automatically translated the page. The page is now declared as English, and the error screen is in English too.

## 0.7.0 - 2026-05-08

- Added per-panel color selection: pick a panel substrate color and a separate design color from four presets (white, black, red, sky blue). The whole canvas, PNG export, and SVG export reflect the choices.
- Added an "Order on Etsy" entry to the export menu: serializes the current design + a thumbnail PNG to Vercel Blob, redirects to a recap page at `/order/<id>`, and points to a configurable Etsy listing for checkout. Buyers paste the design ID in the Etsy personalization note.
- New serverless functions under `api/order` (POST upload + GET resolver). Configure `VITE_ETSY_LISTING_URL`, `VITE_PRICE_BASE_EUR`, `VITE_PRICE_PER_HP_EUR`, and enable Vercel Blob to use them.

## 0.6.0 - 2026-05-08

- Added an "SVG artwork" element: drop your own SVG files onto the panel or pick from a built-in library of 10 seamless patterns, with adjustable size, color, and 3D relief depth.
- SVG artwork now renders correctly in the 3D STL export, including `<pattern>` tilings and stroked paths.
- STL export is dramatically faster (~100× on panels with SVG artwork) thanks to a new polygon-clipping pipeline that replaces the previous rasterized height-map.
- Fixed bundled SVG patterns appearing transparent in the editor by preserving local `url(#…)` paint references through the masking step.

## 0.5.1 - 2026-01-24

- STL export dialog now supports a custom file name.
- Fixed the export dialog closing when releasing a text selection outside the modal.

## 0.5.0 - 2025-12-13

- Added insert item for pcb mount

## 0.4.1 - 2025-12-12

- Added live distance guides from the element being placed to its nearest neighbours to help fine-tune spacing.

## 0.4.0 - 2025-12-12

- Added a global “Image” button in Projects to import a reference image layer at any time.
- Reference images now render on the canvas with selection/drag support and dedicated controls.

## 0.3.0 - 2025-12-11

- Added draggable clearance guide lines with live distance labels to top/bottom edges.
- Mounting holes are now enabled per-element instead of globally, keeping other elements untouched.
- PNG export now crops to just the panel area (no surrounding workspace).
- General polish and version bump.

## 0.2.0 - 2024-12-29

- Added automatic “mounting holes” controls inside the element properties panel with snap-aware rotation slider.
- Sidebars now scroll independently while the main canvas stays fixed.
- Introduced optional per-element screw-hole generation plus updated exports/rendering to match.

## 0.1.1 - 2024-12-29

- Added mounting-hole configuration panel in the UI to tweak diameter and switch between round and slotted hardware.
- Fixed mounting holes overflowing at narrow widths by clamping offsets and enforcing a minimum spacing between columns.
- Updated SVG/KiCad/STL exports so slotted mounting holes are represented correctly.
- Introduced this changelog modal content and bumped the package version.

## 0.1.0 - 2024-12-10

- Initial public release.
