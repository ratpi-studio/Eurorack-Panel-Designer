// @vitest-environment jsdom

import { beforeAll, describe, expect, it } from "vite-plus/test";

import { createBlankPanelModel, panelMountingHoles } from "@lib/blankPanel";
import { createPanelElement } from "@lib/elements";
import { buildKicadPcbFile } from "@lib/exportKicad";
import { buildDesignSilkscreen } from "@lib/exportStl";
import { PanelElementType, withElementProperties, type PanelElement } from "@lib/panelTypes";

import { loadTestFont } from "./textFontFixtures";

type Point = [number, number];

function parseSilkscreen(pcb: string): Point[][] {
  return [...pcb.matchAll(/\(gr_poly \(pts (.*?)\) \(stroke .*?\(layer "F\.SilkS"\)\)/g)].map(
    ([, points]) =>
      [...points.matchAll(/\(xy (\S+) (\S+)\)/g)].map(([, x, y]): Point => [Number(x), Number(y)]),
  );
}

function isInside([x, y]: Point, ring: Point[]): boolean {
  let inside = false;
  ring.forEach(([ax, ay], index) => {
    const [bx, by] = ring[(index + 1) % ring.length];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  });
  return inside;
}

function label(text: string): PanelElement {
  const element = createPanelElement(PanelElementType.Label, { x: 50, y: 40 });
  return withElementProperties(element, {
    ...element.properties,
    text,
    fontSizePt: 40,
  } as PanelElement["properties"]);
}

function square(widthMm: number): PanelElement {
  return {
    id: "pattern",
    type: PanelElementType.SvgArtwork,
    positionMm: { x: 50, y: 90 },
    properties: {
      svgText: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#000"/></svg>`,
      viewBox: { minX: 0, minY: 0, width: 10, height: 10 },
      widthMm,
      heightMm: widthMm,
      color: "#ffffff",
    },
  };
}

describe("KiCad silkscreen", () => {
  beforeAll(async () => {
    await loadTestFont("roboto");
  });

  it("puts texts on the front silkscreen, with the counters of the letters empty", () => {
    const model = { ...createBlankPanelModel(20), elements: [label("O")] };
    const holes = panelMountingHoles(model);
    const { polygons, warnings } = buildDesignSilkscreen(model, holes);

    const pcb = buildKicadPcbFile(model, holes, polygons);
    const drawn = parseSilkscreen(pcb);

    expect(warnings).toEqual([]);
    expect(pcb).toContain('(37 "F.SilkS" user "F.Silkscreen")');
    expect(drawn).toHaveLength(1);
    // The middle of the O shows the board; its stroke, on the left, is printed.
    expect(isInside([50, 40], drawn[0])).toBe(false);
    const left = Math.min(...drawn[0].map(([x]) => x));
    expect(isInside([left + 0.4, 40.01], drawn[0])).toBe(true);
  });

  it("keeps patterns off the holes, and leaves the board cuts as they were", () => {
    const jack: PanelElement = {
      id: "jack",
      type: PanelElementType.Jack,
      positionMm: { x: 50, y: 90 },
      properties: { diameterMm: 6 },
    };
    const model = { ...createBlankPanelModel(20), elements: [square(20), jack] };
    const { polygons } = buildDesignSilkscreen(model, []);

    const pcb = buildKicadPcbFile(model, [], polygons);
    const [pattern] = parseSilkscreen(pcb);

    expect(isInside([50.1, 90.1], pattern)).toBe(false);
    expect(isInside([57, 97], pattern)).toBe(true);
    const cuts = (file: string) => file.split("\n").filter((line) => line.includes("gr_line"));
    expect(cuts(pcb)).toEqual(cuts(buildKicadPcbFile(model, [])));
  });

  it("writes no silkscreen layer without texts or patterns", () => {
    const pcb = buildKicadPcbFile(createBlankPanelModel(20), []);
    expect(pcb).not.toContain("SilkS");
  });
});
