import { panelMountingHoles } from "./blankPanel";
import { describeComponents } from "./componentList";
import { computeElementMountingHoles } from "./elementMountingHoles";
import { isElementHidden } from "./elementVisibility";
import { getElementCutoutShapes, getMountingHoleShape, type CutoutShape } from "./panelSurface";
import type { PanelElementType, PanelModel } from "./panelTypes";

export interface DrillingTableLabels {
  /** Name of each element type, as the components list shows it. */
  types: Record<PanelElementType, string>;
  mountingHole: string;
}

export interface DrillingTableRow {
  name: string;
  type: string;
  shape: CutoutShape["kind"];
  /** Center of the hole, from the left edge of the panel. */
  xMm: number;
  /** Center of the hole, from the top edge of the panel. */
  yMm: number;
  /** Round holes only. */
  diameterMm?: number;
  /** Other holes: their size before rotation. */
  widthMm?: number;
  heightMm?: number;
  /** Clockwise, seen from the front. */
  rotationDeg: number;
}

/** The columns carry the origin and the units, so the file reads without its documentation. */
const COLUMNS: ReadonlyArray<[header: string, key: keyof DrillingTableRow]> = [
  ["name", "name"],
  ["type", "type"],
  ["shape", "shape"],
  ["x_from_left_mm", "xMm"],
  ["y_from_top_mm", "yMm"],
  ["diameter_mm", "diameterMm"],
  ["width_mm", "widthMm"],
  ["height_mm", "heightMm"],
  ["rotation_deg", "rotationDeg"],
];

function toRow(name: string, type: string, shape: CutoutShape): DrillingTableRow {
  const place = { name, type, shape: shape.kind, xMm: shape.center.x, yMm: shape.center.y };
  return shape.kind === "circle"
    ? { ...place, diameterMm: shape.diameterMm, rotationDeg: 0 }
    : {
        ...place,
        widthMm: shape.widthMm,
        heightMm: shape.heightMm,
        rotationDeg: shape.rotationDeg,
      };
}

/**
 * Every hole to drill or cut, one row each: the panel mounting holes, then the holes of each
 * element with the mounting holes around it. Holes that overlap keep a row each, since they are
 * drilled one by one. Hidden elements are left out, but still count in the names, so the table
 * names elements like the components list.
 */
export function buildDrillingRows(
  model: PanelModel,
  labels: DrillingTableLabels,
): DrillingTableRow[] {
  const names = describeComponents(model.elements, labels.types);
  return [
    ...panelMountingHoles(model).map((hole, index) =>
      toRow(`${labels.mountingHole} ${index + 1}`, labels.mountingHole, getMountingHoleShape(hole)),
    ),
    ...model.elements.flatMap((element, index) => {
      if (isElementHidden(element)) {
        return [];
      }
      const { name } = names[index];
      return [
        ...getElementCutoutShapes(element).map((shape) =>
          toRow(name, labels.types[element.type], shape),
        ),
        ...computeElementMountingHoles([element], model.elementHoleConfig).map((hole) =>
          toRow(name, labels.mountingHole, getMountingHoleShape(hole)),
        ),
      ];
    }),
  ];
}

function formatCell(value: string | number | undefined): string {
  if (value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    return String(Number(value.toFixed(3)));
  }
  // Spreadsheets run cells that start like a formula, and shared designs carry other people's names.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** The drilling table as CSV: millimeters, from the top left corner of the front of the panel. */
export function buildDrillingTableCsv(model: PanelModel, labels: DrillingTableLabels): string {
  const lines = [
    COLUMNS.map(([header]) => header),
    ...buildDrillingRows(model, labels).map((row) =>
      COLUMNS.map(([, key]) => formatCell(row[key])),
    ),
  ];
  return `${lines.map((cells) => cells.join(",")).join("\r\n")}\r\n`;
}
