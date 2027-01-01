import type { Column } from "@salnika/uipirate";

import { mm } from "../pages/shared";
import type { BlankTemplate } from "../templates";

/** The columns of a table of templates: the size, the files to download and the way into the editor. */
export const TEMPLATE_COLUMNS: Column<BlankTemplate>[] = [
  {
    key: "width",
    header: "WIDTH",
    variant: "id",
    render: ({ width, pagePath }) => (pagePath ? <a href={pagePath}>{width}</a> : width),
  },
  { key: "panel", header: "PANEL (MM)", variant: "value", render: (row) => mm(row.widthMm) },
  { key: "holes", header: "HOLES", variant: "value", render: (row) => row.holes.length },
  {
    key: "files",
    header: "DOWNLOAD",
    variant: "text",
    render: ({ name, files }) => (
      <>
        <a href={files.svg} download aria-label={`${name}, SVG outline`}>
          SVG
        </a>
        {" · "}
        <a href={files.stl} download aria-label={`${name}, STL`}>
          STL
        </a>
        {" · "}
        <a href={files.kicad_pcb} download aria-label={`${name}, KiCad board`}>
          KiCad
        </a>
      </>
    ),
  },
  {
    key: "editor",
    header: "EDITOR",
    variant: "text",
    render: ({ name, editorUrl }) => (
      <a href={editorUrl} aria-label={`Open in the editor: ${name}`}>
        Open
      </a>
    ),
  },
];
