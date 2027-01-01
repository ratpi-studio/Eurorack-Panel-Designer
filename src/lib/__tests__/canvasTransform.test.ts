import { describe, expect, it } from "vite-plus/test";

import {
  computeAnchoredPan,
  computeCanvasTransform,
  projectPanelPoint,
  screenPointToPanel,
} from "../canvas/transform";

const canvasSizePx = { x: 800, y: 600 };
const panelSizeMm = { x: 40, y: 128.5 };

describe("computeAnchoredPan", () => {
  it("keeps the point under the pointer in place when the zoom changes", () => {
    const before = computeCanvasTransform({
      canvasSizePx,
      panelSizeMm,
      zoom: 1,
      pan: { x: 12, y: -30 },
      paddingPx: { x: 40, y: 40 },
    });
    const pointerPx = { x: 430, y: 210 };
    const anchorMm = screenPointToPanel(pointerPx, before);
    if (!anchorMm) {
      throw new Error("The panel has no scale.");
    }

    const zoom = 2.5;
    const pan = computeAnchoredPan({
      anchorMm,
      anchorPx: pointerPx,
      scale: before.scale * zoom,
      canvasSizePx,
      panelSizeMm,
    });
    const after = computeCanvasTransform({
      canvasSizePx,
      panelSizeMm,
      zoom,
      pan,
      paddingPx: { x: 40, y: 40 },
    });
    const projected = projectPanelPoint(anchorMm, after);

    expect(projected.x).toBeCloseTo(pointerPx.x, 6);
    expect(projected.y).toBeCloseTo(pointerPx.y, 6);
  });
});
