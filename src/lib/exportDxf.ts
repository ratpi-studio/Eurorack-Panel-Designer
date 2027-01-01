import { formatNumber, planCuts } from "@lib/cutPlan";
import { elementPointToPanel, type CutoutShape, type SizedCutoutShape } from "@lib/panelSurface";
import type { MountingHole, PanelModel, Vector2 } from "@lib/panelTypes";

/**
 * DXF of the cuts of a panel, for laser cutters, CNC routers and CAD programs. Written as DXF R12,
 * the version every one of them reads: circles stay circles and slots keep true arcs, ovals become
 * polygons, since R12 has no ellipse.
 *
 * Units are millimeters. DXF drawings have their Y axis pointing up, so the origin is the bottom
 * left corner of the front of the panel, seen from the front.
 */

const OUTLINE_LAYER = "OUTLINE";
const CUTOUTS_LAYER = "CUTOUTS";
/** AutoCAD color numbers, to tell the layers apart: 7 is white or black, 1 red. */
const LAYER_COLORS = { [OUTLINE_LAYER]: 7, [CUTOUTS_LAYER]: 1 };
/** Millimeters, in the numbering of $INSUNITS. */
const MILLIMETERS = 4;
const OVAL_SEGMENTS = 96;
/** Bulge of a half circle: the tangent of a quarter of its angle. */
const HALF_CIRCLE_BULGE = 1;

interface DxfVertex {
  /** On the panel, Y pointing down like on the canvas. */
  point: Vector2;
  /** Turns the side that starts here into an arc: negative runs clockwise, seen on the panel. */
  bulge?: number;
}

type DxfPair = [code: number, value: string | number];

function pairs(...entries: DxfPair[]): string[] {
  return entries.flatMap(([code, value]) => [
    String(code).padStart(3),
    typeof value === "number" ? formatNumber(value) : value,
  ]);
}

function polyline(layer: string, vertices: DxfVertex[], panelHeightMm: number): string[] {
  return [
    ...pairs([0, "POLYLINE"], [8, layer], [66, 1], [10, 0], [20, 0], [30, 0], [70, 1]),
    ...vertices.flatMap(({ point, bulge }) =>
      pairs(
        [0, "VERTEX"],
        [8, layer],
        [10, point.x],
        [20, panelHeightMm - point.y],
        [30, 0],
        ...(bulge ? [[42, bulge] satisfies DxfPair] : []),
      ),
    ),
    ...pairs([0, "SEQEND"], [8, layer]),
  ];
}

function circle(center: Vector2, radius: number, panelHeightMm: number): string[] {
  return pairs(
    [0, "CIRCLE"],
    [8, CUTOUTS_LAYER],
    [10, center.x],
    [20, panelHeightMm - center.y],
    [30, 0],
    [40, radius],
  );
}

/** Corners of a cut-out around its center, before rotation. */
function localVertices({ kind, widthMm, heightMm }: SizedCutoutShape): DxfVertex[] {
  const x = widthMm / 2;
  const y = heightMm / 2;
  switch (kind) {
    case "rectangle":
      return [
        { point: { x: -x, y: -y } },
        { point: { x, y: -y } },
        { point: { x, y } },
        { point: { x: -x, y } },
      ];
    case "triangle":
      return [{ point: { x: 0, y: -y } }, { point: { x, y } }, { point: { x: -x, y } }];
    case "slot": {
      const straight = x - y;
      // Along the top to the right, then around each end: clockwise once Y points up.
      return [
        { point: { x: -straight, y: -y } },
        { point: { x: straight, y: -y }, bulge: -HALF_CIRCLE_BULGE },
        { point: { x: straight, y } },
        { point: { x: -straight, y }, bulge: -HALF_CIRCLE_BULGE },
      ];
    }
    case "oval":
      return Array.from({ length: OVAL_SEGMENTS }, (_, index) => {
        const angle = (index / OVAL_SEGMENTS) * Math.PI * 2;
        return { point: { x: x * Math.cos(angle), y: y * Math.sin(angle) } };
      });
  }
}

function cutout(shape: CutoutShape, panelHeightMm: number): string[] {
  if (shape.kind === "circle") {
    return circle(shape.center, shape.diameterMm / 2, panelHeightMm);
  }
  // A slot no longer than it is wide is a round hole.
  if (shape.kind === "slot" && shape.widthMm <= shape.heightMm) {
    return circle(shape.center, shape.widthMm / 2, panelHeightMm);
  }
  return polyline(
    CUTOUTS_LAYER,
    localVertices(shape).map(({ point, bulge }) => ({
      point: elementPointToPanel(point, shape.center, shape.rotationDeg),
      bulge,
    })),
    panelHeightMm,
  );
}

function buildHeader({ widthMm, heightMm }: PanelModel["dimensions"]): string[] {
  return pairs(
    [0, "SECTION"],
    [2, "HEADER"],
    [9, "$ACADVER"],
    [1, "AC1009"],
    [9, "$MEASUREMENT"],
    [70, 1],
    [9, "$INSUNITS"],
    [70, MILLIMETERS],
    [9, "$EXTMIN"],
    [10, 0],
    [20, 0],
    [30, 0],
    [9, "$EXTMAX"],
    [10, widthMm],
    [20, heightMm],
    [30, 0],
    [0, "ENDSEC"],
  );
}

function buildTables(): string[] {
  const layers = Object.entries(LAYER_COLORS);
  return [
    ...pairs(
      [0, "SECTION"],
      [2, "TABLES"],
      [0, "TABLE"],
      [2, "LTYPE"],
      [70, 1],
      [0, "LTYPE"],
      [2, "CONTINUOUS"],
      [70, 0],
      [3, "Solid line"],
      [72, 65],
      [73, 0],
      [40, 0],
      [0, "ENDTAB"],
      [0, "TABLE"],
      [2, "LAYER"],
      [70, layers.length],
    ),
    ...layers.flatMap(([name, color]) =>
      pairs([0, "LAYER"], [2, name], [70, 0], [62, color], [6, "CONTINUOUS"]),
    ),
    ...pairs([0, "ENDTAB"], [0, "ENDSEC"]),
  ];
}

export function buildPanelDxf(model: PanelModel, mountingHoles: MountingHole[]): string {
  const { widthMm, heightMm } = model.dimensions;
  const plan = planCuts(model, mountingHoles);
  const outline = plan.mergedPolygons ?? [
    [
      [
        { x: 0, y: 0 },
        { x: widthMm, y: 0 },
        { x: widthMm, y: heightMm },
        { x: 0, y: heightMm },
      ],
    ],
  ];

  const lines = [
    ...buildHeader(model.dimensions),
    ...buildTables(),
    ...pairs([0, "SECTION"], [2, "ENTITIES"]),
    ...outline.flatMap((rings) =>
      rings.flatMap((ring, index) =>
        polyline(
          index === 0 ? OUTLINE_LAYER : CUTOUTS_LAYER,
          ring.map((point) => ({ point })),
          heightMm,
        ),
      ),
    ),
    ...plan.shapes.flatMap((shape) => cutout(shape, heightMm)),
    ...pairs([0, "ENDSEC"], [0, "EOF"]),
  ];
  return `${lines.join("\r\n")}\r\n`;
}
