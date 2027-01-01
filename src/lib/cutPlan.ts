// polygon-clipping stays out of the startup bundle: only modules loaded on demand import this one.
import { mergePanelSurface } from "@lib/mergedPanelSurface";
import {
  buildPanelCutouts,
  type CircularCutoutShape,
  type CutoutShape,
  type SizedCutoutShape,
  type SurfaceRing,
} from "@lib/panelSurface";
import type { MountingHole, PanelModel, Vector2 } from "@lib/panelTypes";

/** What a machine has to cut: shared by the KiCad and DXF exports, so they match. */
export interface CutPlan {
  /**
   * The panel once the cut-outs that overlap each other or its edge are merged: an outline then
   * its openings, for each piece left. Null when none do: the outline is the plain rectangle.
   */
  mergedPolygons: Vector2[][][] | null;
  /** The cut-outs that keep their own shape. */
  shapes: CutoutShape[];
}

/** A coordinate at the precision of the files: a tenth of a micron. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "0";
  }
  const fixed = Number.parseFloat(value.toFixed(4));
  return Object.is(fixed, -0) ? "0" : fixed.toString();
}

/** Ring corners at the precision of the file, without repeats that would make zero-length lines. */
export function roundRing(ring: SurfaceRing): Vector2[] {
  const points: Vector2[] = [];
  for (const [x, y] of ring) {
    const point = { x: Number(formatNumber(x)), y: Number(formatNumber(y)) };
    const previous = points[points.length - 1];
    if (!previous || previous.x !== point.x || previous.y !== point.y) {
      points.push(point);
    }
  }
  const first = points[0];
  const last = points[points.length - 1];
  if (points.length > 1 && first.x === last.x && first.y === last.y) {
    points.pop();
  }
  return points;
}

function hasSize(shape: CutoutShape): boolean {
  return shape.kind === "circle" ? shape.diameterMm > 0 : shape.widthMm > 0 && shape.heightMm > 0;
}

export function isCircle(shape: CutoutShape): shape is CircularCutoutShape {
  return shape.kind === "circle";
}

export function isSizedShape(
  kind: SizedCutoutShape["kind"],
): (shape: CutoutShape) => shape is SizedCutoutShape {
  return (shape): shape is SizedCutoutShape => shape.kind === kind;
}

/**
 * Merges cut-outs that overlap each other or cross the panel edge into the outline, like the STL:
 * cut one by one, their outlines would cross, which KiCad rejects as a board outline and a cutter
 * would follow twice. The other cut-outs keep their own shapes.
 */
export function planCuts(model: PanelModel, mountingHoles: MountingHole[]): CutPlan {
  const input = {
    panelSizeMm: { x: model.dimensions.widthMm, y: model.dimensions.heightMm },
    mountingHoles,
    elements: model.elements,
  };
  const merged = mergePanelSurface(input);
  const cutouts = merged ? merged.separateCutouts : buildPanelCutouts(input);
  return {
    mergedPolygons: merged
      ? merged.polygons
          .map((polygon) => polygon.map(roundRing))
          .filter(([outline]) => outline.length >= 3)
          .map((polygon) => polygon.filter((ring) => ring.length >= 3))
      : null,
    shapes: cutouts.map((cutout) => cutout.shape).filter(hasSize),
  };
}
