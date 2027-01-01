import { describe, expect, it } from "vite-plus/test";

import { createBlankPanelModel, panelMountingHoles } from "@lib/blankPanel";
import { buildPanelDxf } from "@lib/exportDxf";
import { PanelElementType, type PanelElement } from "@lib/panelTypes";

interface DxfEntity {
  type: string;
  layer: string;
  /** Values by group code, for circles. */
  values: Record<number, string>;
  vertices: Array<{ x: number; y: number; bulge: number }>;
}

function readPairs(dxf: string): Array<[number, string]> {
  const lines = dxf.trimEnd().split("\r\n");
  expect(lines.length % 2).toBe(0);
  return Array.from({ length: lines.length / 2 }, (_, index) => {
    const code = Number(lines[index * 2]);
    expect(Number.isInteger(code)).toBe(true);
    return [code, lines[index * 2 + 1]];
  });
}

/** Reads the entities back, with the vertices of each polyline. */
function readEntities(dxf: string): DxfEntity[] {
  const pairs = readPairs(dxf);
  const start = pairs.findIndex(([code, value]) => code === 2 && value === "ENTITIES");
  const records: Array<{ type: string; values: Record<number, string> }> = [];
  for (const [code, value] of pairs.slice(start + 1)) {
    if (code === 0) {
      if (value === "ENDSEC") {
        break;
      }
      records.push({ type: value, values: {} });
    } else {
      records[records.length - 1].values[code] = value;
    }
  }
  const entities: DxfEntity[] = [];
  for (const { type, values } of records) {
    if (type === "VERTEX") {
      entities[entities.length - 1].vertices.push({
        x: Number(values[10]),
        y: Number(values[20]),
        bulge: Number(values[42] ?? 0),
      });
    } else if (type !== "SEQEND") {
      entities.push({ type, layer: values[8], values, vertices: [] });
    }
  }
  return entities;
}

function modelWith(...elements: PanelElement[]) {
  return { ...createBlankPanelModel(10), elements };
}

describe("buildPanelDxf", () => {
  it("writes a DXF R12 file in millimeters, with the outline and round holes", () => {
    const model = modelWith({
      id: "jack",
      type: PanelElementType.Jack,
      positionMm: { x: 10, y: 20 },
      properties: { diameterMm: 6 },
    });
    const holes = panelMountingHoles(model);

    const dxf = buildPanelDxf(model, holes);
    const pairs = readPairs(dxf);
    const [outline, ...cutouts] = readEntities(dxf);

    expect(pairs[pairs.length - 1]).toEqual([0, "EOF"]);
    expect(pairs).toContainEqual([1, "AC1009"]);
    expect(pairs[pairs.findIndex(([, value]) => value === "$INSUNITS") + 1]).toEqual([70, "4"]);

    const { widthMm, heightMm } = model.dimensions;
    expect(outline).toMatchObject({ type: "POLYLINE", layer: "OUTLINE" });
    expect(outline.values[70]).toBe("1");
    expect(outline.vertices).toEqual([
      { x: 0, y: heightMm, bulge: 0 },
      { x: widthMm, y: heightMm, bulge: 0 },
      { x: widthMm, y: 0, bulge: 0 },
      { x: 0, y: 0, bulge: 0 },
    ]);

    expect(cutouts).toHaveLength(holes.length + 1);
    expect(cutouts.every((cutout) => cutout.type === "CIRCLE" && cutout.layer === "CUTOUTS")).toBe(
      true,
    );
    // The origin is the bottom left corner: Y points up.
    expect(cutouts[holes.length].values).toMatchObject({
      10: "10",
      20: String(heightMm - 20),
      40: "3",
    });
  });

  it("draws slots with true arcs, bulging outwards, and turns them", () => {
    const model = modelWith({
      id: "slot",
      type: PanelElementType.Slot,
      positionMm: { x: 20, y: 60 },
      rotationDeg: 90,
      properties: { widthMm: 30, heightMm: 4 },
    });
    const [, slot] = readEntities(buildPanelDxf(model, []));
    const y = model.dimensions.heightMm - 60;

    expect(slot.type).toBe("POLYLINE");
    expect(slot.vertices).toEqual([
      { x: 22, y: y + 13, bulge: 0 },
      { x: 22, y: y - 13, bulge: -1 },
      { x: 18, y: y - 13, bulge: 0 },
      { x: 18, y: y + 13, bulge: -1 },
    ]);

    // Middle of each arc: from the middle of its chord, half the chord away, to the right of the
    // way it runs when the bulge is positive.
    const arcMiddle = (index: number) => {
      const from = slot.vertices[index];
      const to = slot.vertices[(index + 1) % slot.vertices.length];
      return {
        x: (from.x + to.x) / 2 + (from.bulge * (to.y - from.y)) / 2,
        y: (from.y + to.y) / 2 - (from.bulge * (to.x - from.x)) / 2,
      };
    };
    expect(arcMiddle(1)).toEqual({ x: 20, y: y - 15 });
    expect(arcMiddle(3)).toEqual({ x: 20, y: y + 15 });
  });

  it("merges overlapping cut-outs into one opening, and keeps the others apart", () => {
    const jack = (id: string, x: number, y: number): PanelElement => ({
      id,
      type: PanelElementType.Jack,
      positionMm: { x, y },
      properties: { diameterMm: 6 },
    });
    const model = modelWith(jack("a", 15, 40), jack("b", 19, 40), jack("c", 15, 80));

    const entities = readEntities(buildPanelDxf(model, []));

    expect(entities.map(({ type, layer }) => `${type} ${layer}`)).toEqual([
      "POLYLINE OUTLINE",
      "POLYLINE CUTOUTS",
      "CIRCLE CUTOUTS",
    ]);
  });

  it("draws a slot no longer than it is wide as a round hole", () => {
    const model = modelWith({
      id: "slot",
      type: PanelElementType.Slot,
      positionMm: { x: 20, y: 60 },
      properties: { widthMm: 4, heightMm: 4 },
    });
    const [, hole] = readEntities(buildPanelDxf(model, []));
    expect(hole).toMatchObject({ type: "CIRCLE", values: { 40: "2" } });
  });
});
