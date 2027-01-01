import { describe, expect, it } from "vite-plus/test";

import { alignElements, distributeElements, nudgeElements } from "../elementAlignment";
import { createPanelElement } from "../elements";
import { PanelElementType, type PanelElement } from "../panelTypes";

/** A 12 × 20 mm rectangle. */
const rectangle = (id: string, x: number, y: number): PanelElement => ({
  ...createPanelElement(PanelElementType.Rectangle, { x, y }),
  id,
});
/** A 6 mm hole. */
const jack = (id: string, x: number, y: number): PanelElement => ({
  ...createPanelElement(PanelElementType.Jack, { x, y }),
  id,
});

describe("alignElements", () => {
  const box = rectangle("box", 20, 40);
  const hole = jack("hole", 33, 70);

  it("lines up edges on the box around the elements", () => {
    expect(alignElements([box, hole], "left")).toEqual([
      { id: "hole", positionMm: { x: 17, y: 70 } },
    ]);
    expect(alignElements([box, hole], "right")).toEqual([
      { id: "box", positionMm: { x: 30, y: 40 } },
    ]);
    expect(alignElements([box, hole], "top")).toEqual([
      { id: "hole", positionMm: { x: 33, y: 33 } },
    ]);
    expect(alignElements([box, hole], "bottom")).toEqual([
      { id: "box", positionMm: { x: 20, y: 63 } },
    ]);
  });

  it("lines up centers on the middle of that box", () => {
    expect(alignElements([box, hole], "centerX").map((move) => move.positionMm)).toEqual([
      { x: 25, y: 40 },
      { x: 25, y: 70 },
    ]);
    expect(alignElements([box, hole], "centerY").map((move) => move.positionMm)).toEqual([
      { x: 20, y: 51.5 },
      { x: 33, y: 51.5 },
    ]);
  });

  it("aligns a rotated element on what it really takes up", () => {
    const turned = { ...box, rotationDeg: 90 };

    // 20 mm wide once turned: its left edge is at 10.
    expect(alignElements([turned, hole], "left")).toEqual([
      { id: "hole", positionMm: { x: 13, y: 70 } },
    ]);
  });

  it("centers a single element on a frame, and does nothing without one", () => {
    const panel = { minX: 0, maxX: 40.3, minY: 0, maxY: 128.5 };

    expect(alignElements([hole], "centerX", panel)).toEqual([
      { id: "hole", positionMm: { x: 20.15, y: 70 } },
    ]);
    expect(alignElements([hole], "centerY", panel)).toEqual([
      { id: "hole", positionMm: { x: 33, y: 64.25 } },
    ]);
    expect(alignElements([hole], "centerX")).toEqual([]);
    expect(alignElements([], "left", panel)).toEqual([]);
  });
});

describe("distributeElements", () => {
  it("spaces the centers evenly between the outermost elements, which stay put", () => {
    const elements = [jack("last", 50, 10), jack("first", 10, 30), jack("middle", 15, 20)];

    expect(distributeElements(elements, "horizontal")).toEqual([
      { id: "middle", positionMm: { x: 30, y: 20 } },
    ]);
    expect(distributeElements(elements, "vertical")).toEqual([]);
  });

  it("needs three elements", () => {
    expect(distributeElements([jack("a", 10, 10), jack("b", 40, 10)], "horizontal")).toEqual([]);
  });
});

describe("nudgeElements", () => {
  it("moves every element, without piling up rounding errors", () => {
    let element = jack("a", 10, 20);
    for (let step = 0; step < 10; step += 1) {
      const [move] = nudgeElements([element], { x: 0.1, y: 0 });
      element = { ...element, positionMm: move.positionMm };
    }

    expect(element.positionMm).toEqual({ x: 11, y: 20 });
  });
});
