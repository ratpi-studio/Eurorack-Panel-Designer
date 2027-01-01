import {
  formatNumber,
  isCircle,
  isSizedShape,
  planCuts,
  roundRing,
  type CutPlan,
} from "@lib/cutPlan";
import {
  elementPointToPanel,
  type CircularCutoutShape,
  type SizedCutoutShape,
  type SurfaceMultiPolygon,
} from "@lib/panelSurface";
import type { MountingHole, PanelModel, Vector2 } from "@lib/panelTypes";
import { fracturePolygon } from "@lib/polygonFracture";

const SVG_STROKE = "black";
const SVG_STROKE_WIDTH = 0.1;
const EDGE_CUT_WIDTH = 0.15;
const MIN_CIRCLE_SEGMENTS = 32;
const PCB_VERSION = 20231126;
const PCB_GENERATOR = "eurorack-panel-designer";

interface EdgeCuts {
  mergedRings: Vector2[][] | null;
  circles: CircularCutoutShape[];
  rectangles: SizedCutoutShape[];
  ovals: SizedCutoutShape[];
  slots: SizedCutoutShape[];
  triangles: SizedCutoutShape[];
}

function sortCuts({ mergedPolygons, shapes }: CutPlan): EdgeCuts {
  return {
    mergedRings: mergedPolygons?.flat() ?? null,
    circles: shapes.filter(isCircle),
    rectangles: shapes.filter(isSizedShape("rectangle")),
    ovals: shapes.filter(isSizedShape("oval")),
    slots: shapes.filter(isSizedShape("slot")),
    triangles: shapes.filter(isSizedShape("triangle")),
  };
}

/** SVG transform turning a cut-out around its center like on the canvas; empty when unrotated. */
function rotationTransform(hole: SizedCutoutShape): string {
  if (!hole.rotationDeg) {
    return "";
  }
  return ` transform="rotate(${formatNumber(hole.rotationDeg)} ${formatNumber(hole.center.x)} ${formatNumber(
    hole.center.y,
  )})"`;
}

/** Places points given around the cut-out center, before rotation, on the panel. */
function placeCutoutPoints(hole: SizedCutoutShape, localPoints: Vector2[]): Vector2[] {
  return localPoints.map((point) => elementPointToPanel(point, hole.center, hole.rotationDeg));
}

export function buildKicadEdgeCutsSvg(model: PanelModel, mountingHoles: MountingHole[]): string {
  const width = formatNumber(model.dimensions.widthMm);
  const height = formatNumber(model.dimensions.heightMm);
  const edgeCuts = sortCuts(planCuts(model, mountingHoles));

  const outlineSvg = edgeCuts.mergedRings
    ? edgeCuts.mergedRings
        .map(
          (ring) =>
            `  <path d="${ringPath(ring)}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none" />`,
        )
        .join("\n")
    : `  <rect x="0" y="0" width="${width}" height="${height}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none" />`;

  const circularSvgs = edgeCuts.circles
    .map(
      (hole) =>
        `  <circle cx="${formatNumber(hole.center.x)}" cy="${formatNumber(
          hole.center.y,
        )}" r="${formatNumber(hole.diameterMm / 2)}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none" />`,
    )
    .join("\n");

  const rectangularSvgs = edgeCuts.rectangles
    .map(
      (hole) =>
        `  <rect x="${formatNumber(hole.center.x - hole.widthMm / 2)}" y="${formatNumber(
          hole.center.y - hole.heightMm / 2,
        )}" width="${formatNumber(hole.widthMm)}" height="${formatNumber(
          hole.heightMm,
        )}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none"${rotationTransform(hole)} />`,
    )
    .join("\n");

  const ovalSvgs = edgeCuts.ovals
    .map(
      (hole) =>
        `  <ellipse cx="${formatNumber(hole.center.x)}" cy="${formatNumber(
          hole.center.y,
        )}" rx="${formatNumber(hole.widthMm / 2)}" ry="${formatNumber(
          hole.heightMm / 2,
        )}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none"${rotationTransform(hole)} />`,
    )
    .join("\n");

  const slotSvgs = edgeCuts.slots
    .map(
      (hole) =>
        `  <path d="${slotPath(
          hole.center.x,
          hole.center.y,
          hole.widthMm,
          hole.heightMm,
        )}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none"${rotationTransform(hole)} />`,
    )
    .join("\n");

  const triangleSvgs = edgeCuts.triangles
    .map(
      (hole) =>
        `  <path d="${trianglePath(
          hole.center.x,
          hole.center.y,
          hole.widthMm,
          hole.heightMm,
        )}" stroke="${SVG_STROKE}" stroke-width="${SVG_STROKE_WIDTH}" fill="none"${rotationTransform(hole)} />`,
    )
    .join("\n");

  const holeLines = [circularSvgs, rectangularSvgs, ovalSvgs, slotSvgs, triangleSvgs]
    .filter(Boolean)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">
${outlineSvg}${holeLines ? `\n${holeLines}` : ""}
</svg>`;
}

function grLine(startX: number, startY: number, endX: number, endY: number): string {
  return `(gr_line (start ${formatNumber(startX)} ${formatNumber(
    startY,
  )}) (end ${formatNumber(endX)} ${formatNumber(endY)}) (layer "Edge.Cuts") (width ${EDGE_CUT_WIDTH}))`;
}

function rectangleLines(x: number, y: number, width: number, height: number): string[] {
  const left = x;
  const right = x + width;
  const top = y;
  const bottom = y + height;

  return [
    grLine(left, top, right, top),
    grLine(right, top, right, bottom),
    grLine(right, bottom, left, bottom),
    grLine(left, bottom, left, top),
  ];
}

function circleLines(
  cx: number,
  cy: number,
  radius: number,
  segments = MIN_CIRCLE_SEGMENTS,
): string[] {
  return closedShapeLines(
    ellipsePoints(radius, radius, segments).map(({ x, y }) => ({
      x: cx + x,
      y: cy + y,
    })),
  );
}

function ellipsePoints(
  radiusX: number,
  radiusY: number,
  segments = MIN_CIRCLE_SEGMENTS,
): Vector2[] {
  const segmentCount = Math.max(MIN_CIRCLE_SEGMENTS, segments);
  const points: Vector2[] = [];

  for (let i = 0; i < segmentCount; i += 1) {
    const angle = (i / segmentCount) * Math.PI * 2;
    points.push({
      x: radiusX * Math.cos(angle),
      y: radiusY * Math.sin(angle),
    });
  }

  return points;
}

function rectangleCutoutLines(hole: SizedCutoutShape): string[] {
  const halfWidth = hole.widthMm / 2;
  const halfHeight = hole.heightMm / 2;
  return closedShapeLines(
    placeCutoutPoints(hole, [
      { x: -halfWidth, y: -halfHeight },
      { x: halfWidth, y: -halfHeight },
      { x: halfWidth, y: halfHeight },
      { x: -halfWidth, y: halfHeight },
    ]),
  );
}

function ovalCutoutLines(hole: SizedCutoutShape): string[] {
  return closedShapeLines(
    placeCutoutPoints(hole, ellipsePoints(hole.widthMm / 2, hole.heightMm / 2)),
  );
}

function slotCutoutLines(hole: SizedCutoutShape, segments = MIN_CIRCLE_SEGMENTS / 2): string[] {
  const radius = Math.min(hole.widthMm / 2, hole.heightMm / 2);
  const straightHalf = Math.max(hole.widthMm / 2 - radius, 0);
  const arcSegments = Math.max(8, Math.round(segments));
  const points: Vector2[] = [];

  for (let i = 0; i <= arcSegments; i += 1) {
    const angle = -Math.PI / 2 + (i / arcSegments) * Math.PI;
    points.push({
      x: straightHalf + radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
  }

  for (let i = 0; i <= arcSegments; i += 1) {
    const angle = Math.PI / 2 + (i / arcSegments) * Math.PI;
    points.push({
      x: -straightHalf + radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
  }

  return closedShapeLines(placeCutoutPoints(hole, points));
}

function triangleCutoutLines(hole: SizedCutoutShape): string[] {
  const halfWidth = hole.widthMm / 2;
  const halfHeight = hole.heightMm / 2;
  return closedShapeLines(
    placeCutoutPoints(hole, [
      { x: 0, y: -halfHeight },
      { x: halfWidth, y: halfHeight },
      { x: -halfWidth, y: halfHeight },
    ]),
  );
}

function closedShapeLines(points: Vector2[]): string[] {
  const lines: string[] = [];
  for (let i = 0; i < points.length; i += 1) {
    const current = points[i];
    const next = points[(i + 1) % points.length];
    lines.push(grLine(current.x, current.y, next.x, next.y));
  }
  return lines;
}

function slotPath(cx: number, cy: number, width: number, height: number): string {
  const radius = Math.min(width / 2, height / 2);
  const straightHalf = Math.max(width / 2 - radius, 0);
  const left = cx - straightHalf;
  const right = cx + straightHalf;
  const top = cy - radius;
  const bottom = cy + radius;
  return `M ${formatNumber(left)} ${formatNumber(top)} H ${formatNumber(
    right,
  )} A ${formatNumber(radius)} ${formatNumber(radius)} 0 0 1 ${formatNumber(right)} ${formatNumber(
    bottom,
  )} H ${formatNumber(left)} A ${formatNumber(radius)} ${formatNumber(
    radius,
  )} 0 0 1 ${formatNumber(left)} ${formatNumber(top)} Z`;
}

function ringPath(points: Vector2[]): string {
  const [first, ...rest] = points;
  return [
    `M ${formatNumber(first.x)} ${formatNumber(first.y)}`,
    ...rest.map((point) => `L ${formatNumber(point.x)} ${formatNumber(point.y)}`),
    "Z",
  ].join(" ");
}

function trianglePath(cx: number, cy: number, width: number, height: number): string {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  return `M ${formatNumber(cx)} ${formatNumber(
    cy - halfHeight,
  )} L ${formatNumber(cx + halfWidth)} ${formatNumber(
    cy + halfHeight,
  )} L ${formatNumber(cx - halfWidth)} ${formatNumber(cy + halfHeight)} Z`;
}

/** A filled polygon on the front silkscreen, its holes joined to its outline: KiCad's have none. */
function silkscreenPolygon(polygon: SurfaceMultiPolygon[number]): string | null {
  const points = roundRing(fracturePolygon(polygon));
  if (points.length < 3) {
    return null;
  }
  const corners = points.map(({ x, y }) => `(xy ${formatNumber(x)} ${formatNumber(y)})`).join(" ");
  return `(gr_poly (pts ${corners}) (stroke (width 0) (type solid)) (fill solid) (layer "F.SilkS"))`;
}

/**
 * The panel as a KiCad board: its cuts on Edge.Cuts, and `silkscreen`, the texts and SVG patterns
 * as `buildDesignSilkscreen` (`exportStl.ts`) traces them, on the front silkscreen. Boards without
 * any have no silkscreen layer.
 */
export function buildKicadPcbFile(
  model: PanelModel,
  mountingHoles: MountingHole[],
  silkscreen: SurfaceMultiPolygon = [],
): string {
  const width = model.dimensions.widthMm;
  const height = model.dimensions.heightMm;
  const edgeCuts = sortCuts(planCuts(model, mountingHoles));

  const outlineLines = edgeCuts.mergedRings
    ? edgeCuts.mergedRings.flatMap(closedShapeLines)
    : rectangleLines(0, 0, width, height);
  const holeLines = [
    ...edgeCuts.rectangles.flatMap(rectangleCutoutLines),
    ...edgeCuts.circles.flatMap((hole) =>
      circleLines(hole.center.x, hole.center.y, hole.diameterMm / 2),
    ),
    ...edgeCuts.ovals.flatMap(ovalCutoutLines),
    ...edgeCuts.slots.flatMap((hole) => slotCutoutLines(hole)),
    ...edgeCuts.triangles.flatMap(triangleCutoutLines),
  ];

  const silkscreenPolygons = silkscreen
    .map(silkscreenPolygon)
    .filter((polygon): polygon is string => polygon !== null);

  const allLines = [...outlineLines, ...holeLines, ...silkscreenPolygons].map(
    (line) => `  ${line}`,
  );
  const silkscreenLayer = silkscreenPolygons.length
    ? `\n    (37 "F.SilkS" user "F.Silkscreen")`
    : "";

  return `(kicad_pcb (version ${PCB_VERSION}) (generator "${PCB_GENERATOR}")
  (general)
  (paper "A4")
  (layers
    (0 "F.Cu" signal)
    (31 "B.Cu" signal)
    (32 "Edge.Cuts" user)${silkscreenLayer}
  )
${allLines.join("\n")}
)`;
}
