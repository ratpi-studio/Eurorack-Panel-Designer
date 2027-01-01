import { getElementBounds, type ElementBounds } from "./canvas/elementGeometry";
import { roundPoint } from "./elementTransforms";
import type { PanelElement, Vector2 } from "./panelTypes";

/**
 * Alignment, distribution and nudging of elements. Every function returns the moves to apply and
 * leaves the elements untouched; the ones already in place are left out.
 */

export type ElementAlignment = "left" | "centerX" | "right" | "top" | "centerY" | "bottom";

/** `horizontal` spaces the elements from left to right, `vertical` from top to bottom. */
export type DistributionAxis = "horizontal" | "vertical";

export interface ElementMove {
  id: string;
  positionMm: Vector2;
}

/** Fewest elements each command needs to have an effect. */
export const MIN_ALIGN_COUNT = 2;
export const MIN_DISTRIBUTE_COUNT = 3;

function toMoves(
  elements: readonly PanelElement[],
  getPosition: (element: PanelElement, index: number) => Vector2,
): ElementMove[] {
  return elements.flatMap((element, index) => {
    const positionMm = roundPoint(getPosition(element, index));
    const { x, y } = element.positionMm;
    return positionMm.x === x && positionMm.y === y ? [] : [{ id: element.id, positionMm }];
  });
}

/** The box around the elements, as wide as their holes, texts and patterns. */
function getCommonBounds(elements: readonly PanelElement[]): ElementBounds {
  const bounds = elements.map(getElementBounds);
  return {
    minX: Math.min(...bounds.map((box) => box.minX)),
    maxX: Math.max(...bounds.map((box) => box.maxX)),
    minY: Math.min(...bounds.map((box) => box.minY)),
    maxY: Math.max(...bounds.map((box) => box.maxY)),
  };
}

function getAlignmentOffset(
  alignment: ElementAlignment,
  box: ElementBounds,
  frame: ElementBounds,
): Vector2 {
  switch (alignment) {
    case "left":
      return { x: frame.minX - box.minX, y: 0 };
    case "centerX":
      return { x: (frame.minX + frame.maxX - box.minX - box.maxX) / 2, y: 0 };
    case "right":
      return { x: frame.maxX - box.maxX, y: 0 };
    case "top":
      return { x: 0, y: frame.minY - box.minY };
    case "centerY":
      return { x: 0, y: (frame.minY + frame.maxY - box.minY - box.maxY) / 2 };
    case "bottom":
      return { x: 0, y: frame.maxY - box.maxY };
  }
}

/** Lines the elements up on an edge or a middle of the frame: by default, the box around them. */
export function alignElements(
  elements: readonly PanelElement[],
  alignment: ElementAlignment,
  frame?: ElementBounds,
): ElementMove[] {
  if (!elements.length || (!frame && elements.length < MIN_ALIGN_COUNT)) {
    return [];
  }
  const target = frame ?? getCommonBounds(elements);
  return toMoves(elements, (element) => {
    const offset = getAlignmentOffset(alignment, getElementBounds(element), target);
    return { x: element.positionMm.x + offset.x, y: element.positionMm.y + offset.y };
  });
}

/**
 * Spaces the centers of the elements evenly between the two outermost ones, which stay in place.
 * Elements keep their order; those at the same place keep the order they were given in.
 */
export function distributeElements(
  elements: readonly PanelElement[],
  axis: DistributionAxis,
): ElementMove[] {
  if (elements.length < MIN_DISTRIBUTE_COUNT) {
    return [];
  }
  const key = axis === "horizontal" ? "x" : "y";
  const sorted = [...elements].sort((a, b) => a.positionMm[key] - b.positionMm[key]);
  const start = sorted[0].positionMm[key];
  const step = (sorted[sorted.length - 1].positionMm[key] - start) / (sorted.length - 1);
  return toMoves(sorted, (element, index) => ({
    ...element.positionMm,
    [key]: start + step * index,
  }));
}

/** Moves the elements by the offset, as the arrow keys do. */
export function nudgeElements(elements: readonly PanelElement[], offsetMm: Vector2): ElementMove[] {
  return toMoves(elements, ({ positionMm }) => ({
    x: positionMm.x + offsetMm.x,
    y: positionMm.y + offsetMm.y,
  }));
}
