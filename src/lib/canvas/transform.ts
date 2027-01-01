import type { Vector2 } from "@lib/panelTypes";

export interface CanvasTransform {
  origin: Vector2;
  scale: number;
  panelSizePx: Vector2;
}

interface CanvasTransformInput {
  canvasSizePx: Vector2;
  panelSizeMm: Vector2;
  zoom: number;
  pan: Vector2;
  /** Kept free on each side of the panel, at 100% zoom. */
  paddingPx: Vector2;
}

const MIN_CANVAS_DIMENSION = 1;

export function computeCanvasTransform({
  canvasSizePx,
  panelSizeMm,
  zoom,
  pan,
  paddingPx,
}: CanvasTransformInput): CanvasTransform {
  const panelWidthMm = Math.max(panelSizeMm.x, MIN_CANVAS_DIMENSION);
  const panelHeightMm = Math.max(panelSizeMm.y, MIN_CANVAS_DIMENSION);
  const usableWidth = Math.max(canvasSizePx.x - paddingPx.x * 2, MIN_CANVAS_DIMENSION);
  const usableHeight = Math.max(canvasSizePx.y - paddingPx.y * 2, MIN_CANVAS_DIMENSION);
  const baseScale = Math.min(usableWidth / panelWidthMm, usableHeight / panelHeightMm);
  const safeZoom = Number.isFinite(zoom) ? zoom : 1;
  const scale = baseScale * safeZoom;
  const panelWidthPx = panelWidthMm * scale;
  const panelHeightPx = panelHeightMm * scale;

  const origin = {
    x: (canvasSizePx.x - panelWidthPx) / 2 + pan.x,
    y: (canvasSizePx.y - panelHeightPx) / 2 + pan.y,
  };

  return {
    origin,
    scale,
    panelSizePx: { x: panelWidthPx, y: panelHeightPx },
  };
}

interface AnchoredPanInput {
  /** The point of the panel to hold still. */
  anchorMm: Vector2;
  /** Where it goes on the canvas. */
  anchorPx: Vector2;
  /** The scale the panel is about to be drawn at. */
  scale: number;
  canvasSizePx: Vector2;
  panelSizeMm: Vector2;
}

/**
 * The pan that shows a point of the panel at a point of the canvas, once at the new scale: zooming
 * then happens around the pointer, or between two fingers.
 */
export function computeAnchoredPan({
  anchorMm,
  anchorPx,
  scale,
  canvasSizePx,
  panelSizeMm,
}: AnchoredPanInput): Vector2 {
  return {
    x: anchorPx.x - anchorMm.x * scale - (canvasSizePx.x - panelSizeMm.x * scale) / 2,
    y: anchorPx.y - anchorMm.y * scale - (canvasSizePx.y - panelSizeMm.y * scale) / 2,
  };
}

export function projectPanelPoint(pointMm: Vector2, transform: CanvasTransform): Vector2 {
  return {
    x: transform.origin.x + pointMm.x * transform.scale,
    y: transform.origin.y + pointMm.y * transform.scale,
  };
}

export function screenPointToPanel(pointPx: Vector2, transform: CanvasTransform): Vector2 | null {
  if (transform.scale === 0) {
    return null;
  }

  return {
    x: (pointPx.x - transform.origin.x) / transform.scale,
    y: (pointPx.y - transform.origin.y) / transform.scale,
  };
}
