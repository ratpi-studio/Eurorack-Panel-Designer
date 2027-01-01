import { describe, expect, it } from "vite-plus/test";

import { getElementBounds, pickElementAtPoint } from "../canvas/elementGeometry";
import { resizeElementFromHandle } from "../canvas/elementHandles";
import { createBlankPanelModel } from "../blankPanel";
import { buildDrillingRows, type DrillingTableLabels } from "../drillingTable";
import {
  applySliderPart,
  findCrowdedElements,
  getFrontOutline,
  matchesSliderPart,
} from "../elementParts";
import { createPanelElement } from "../elements";
import { buildPanelDxf } from "../exportDxf";
import { buildPanelSvg } from "../exportSvg";
import { getElementCutoutShapes } from "../panelSurface";
import {
  PanelElementType,
  withElementProperties,
  type PanelElement,
  type PanelModel,
  type SliderElement,
  type SliderElementProperties,
  type Vector2,
} from "../panelTypes";
import { SLIDER_PARTS, getSliderPart } from "../parts";
import { deserializePanelModel, serializePanelModel } from "../serialization";

function slider(
  changes: Partial<SliderElementProperties> = {},
  position = { x: 30, y: 60 },
  rotationDeg = 0,
): SliderElement {
  const element = createPanelElement(PanelElementType.Slider, position) as SliderElement;
  return {
    ...element,
    id: `slider-${position.x}-${position.y}`,
    rotationDeg,
    properties: { ...element.properties, ...changes },
  };
}

function knob(x: number, y: number): PanelElement {
  return {
    ...createPanelElement(PanelElementType.Potentiometer, { x, y }),
    id: `knob-${x}-${y}`,
  };
}

function pickAt(point: Vector2, element: PanelElement) {
  const context = { isOverMountingHole: false, isPlacing: false, selectedIds: new Set<string>() };
  return pickElementAtPoint(point, [element], context)?.type;
}

function panelWith(...elements: PanelElement[]): PanelModel {
  return { ...createBlankPanelModel(12), elements };
}

describe("slider parts", () => {
  it("opens the slot of the Bourns PTL housing, between M2 screws", () => {
    // Datasheet: housing slot 27, 37, 52 and 67 mm long, screws 31, 41, 56 and 71 mm apart.
    const sizes = SLIDER_PARTS.filter((part) => part.id.startsWith("slidePot")).map((part) => [
      part.openingLengthMm,
      part.screwSpacingMm,
    ]);

    expect(sizes).toEqual([
      [27, 31],
      [37, 41],
      [52, 56],
      [67, 71],
    ]);
  });

  it("leaves some panel between the opening and the screw holes of every part", () => {
    for (const part of SLIDER_PARTS) {
      const wall = (part.screwSpacingMm - part.screwDiameterMm - part.openingLengthMm) / 2;
      expect(wall).toBeGreaterThan(0.5);
    }
  });

  it("knows when a slider left the sizes of its part", () => {
    expect(matchesSliderPart(applySliderPart("slidePot30"))).toBe(true);
    expect(matchesSliderPart({ ...applySliderPart("slidePot30"), heightMm: 40 })).toBe(false);
    expect(matchesSliderPart({ ...applySliderPart("slidePot30"), screwHoles: false })).toBe(true);
  });
});

describe("slider cut-outs", () => {
  it("cuts the opening and one screw hole past each end", () => {
    expect(getElementCutoutShapes(slider())).toMatchObject([
      { kind: "rectangle", center: { x: 30, y: 60 }, widthMm: 2.8, heightMm: 27 },
      { kind: "circle", center: { x: 30, y: 44.5 }, diameterMm: 2.4 },
      { kind: "circle", center: { x: 30, y: 75.5 }, diameterMm: 2.4 },
    ]);
  });

  it("turns the screws with the slider", () => {
    const screws = getElementCutoutShapes(slider({}, { x: 30, y: 60 }, 90)).slice(1);
    const xs = screws.map((screw) => screw.center.x).sort((a, b) => a - b);

    expect(xs[0]).toBeCloseTo(14.5);
    expect(xs[1]).toBeCloseTo(45.5);
    screws.forEach((screw) => expect(screw.center.y).toBeCloseTo(60));
  });

  it("cuts the opening alone without screws", () => {
    expect(getElementCutoutShapes(slider({ screwHoles: false }))).toHaveLength(1);
  });

  it("reaches the SVG, the DXF and the drilling table", () => {
    const model = panelWith(slider());
    const svg = buildPanelSvg(model, []);
    const dxf = buildPanelDxf(model, []);

    expect(svg).toContain('width="2.8" height="27"');
    expect(svg).toContain('cx="30" cy="44.5" r="1.2"');
    expect(svg).toContain('cx="30" cy="75.5" r="1.2"');
    expect(dxf.match(/\r?\nCIRCLE\r?\n/g)).toHaveLength(2);
    const labels = {
      types: { slider: "Slider" } as DrillingTableLabels["types"],
      mountingHole: "Mounting hole",
    };
    expect(buildDrillingRows(model, labels).filter((row) => row.type === "Slider")).toHaveLength(3);
  });
});

describe("slider on the canvas", () => {
  it("picks and bounds the slider with its screws", () => {
    const bounds = getElementBounds(slider());

    expect(bounds.minY).toBeCloseTo(60 - (31 + 2.4) / 2);
    expect(bounds.maxY).toBeCloseTo(60 + (31 + 2.4) / 2);
    expect(pickAt({ x: 30, y: 44.5 }, slider())).toBe(PanelElementType.Slider);
    expect(pickAt({ x: 30, y: 44.5 }, slider({ screwHoles: false }))).toBeUndefined();
  });

  it("keeps its screws and its part when resized", () => {
    const resized = resizeElementFromHandle(
      slider(),
      "bottom-right",
      { x: 1, y: 3 },
      { snap: false },
    ) as SliderElement;

    expect(resized.properties).toMatchObject({
      partId: "slidePot20",
      screwHoles: true,
      screwSpacingMm: 31,
      heightMm: 30,
    });
  });
});

describe("slider on the front", () => {
  it("outlines the travel of the cap of a slide pot", () => {
    const sweep = getSliderPart("slidePot20").capSweep;

    expect(getFrontOutline(slider())).toMatchObject({
      kind: "box",
      widthMm: sweep?.widthMm,
      heightMm: 34,
      hasHardware: true,
    });
    expect(getFrontOutline(slider(applySliderPart("slideSwitchSpdt")))).toMatchObject({
      hasHardware: false,
      heightMm: 17.53 + 2.39,
    });
  });

  it("finds a knob over the travel of a slider, and not beside it", () => {
    const pot = slider();
    // The knob is 12.7 mm wide and the cap 7.4 mm: they touch 10.05 mm apart.
    expect(findCrowdedElements([pot, knob(39.9, 60)])).toEqual(new Set([pot.id, "knob-39.9-60"]));
    expect(findCrowdedElements([pot, knob(40.1, 60)]).size).toBe(0);
    // Past the end of the travel, and off its corner.
    expect(findCrowdedElements([pot, knob(30, 60 + 17 + 6.4)]).size).toBe(0);
    expect(findCrowdedElements([pot, knob(30 + 3.7 + 4.6, 60 + 17 + 4.6)]).size).toBe(0);
    expect(findCrowdedElements([pot, knob(30 + 3.7 + 4.3, 60 + 17 + 4.3)]).size).toBe(2);
  });

  it("compares sliders as they are turned", () => {
    const upright = slider({}, { x: 30, y: 60 });
    const beside = slider({}, { x: 37.5, y: 60 });
    const across = slider({}, { x: 45, y: 60 }, 90);

    expect(findCrowdedElements([upright, beside]).size).toBe(0);
    expect(findCrowdedElements([upright, slider({}, { x: 37.3, y: 60 })]).size).toBe(2);
    expect(findCrowdedElements([upright, across]).size).toBe(2);
    expect(findCrowdedElements([upright, slider({}, { x: 50.8, y: 60 }, 90)]).size).toBe(0);
  });
});

describe("slider in saves", () => {
  it("comes back as it was saved", () => {
    const element = slider({ screwHoles: false }, { x: 30, y: 60 }, 90);
    const [restored] = deserializePanelModel(serializePanelModel(panelWith(element))).elements;

    expect(restored).toMatchObject({
      type: PanelElementType.Slider,
      rotationDeg: 90,
      properties: element.properties,
    });
  });

  it("drops unknown parts and fills in missing screws", () => {
    const edited = withElementProperties(slider(), {
      widthMm: 3,
      heightMm: 20,
      partId: "thonkiconn",
    } as unknown as PanelElement["properties"]);

    expect(edited.properties).toEqual({
      widthMm: 3,
      heightMm: 20,
      screwHoles: false,
      screwSpacingMm: 0,
      screwDiameterMm: 0,
    });
  });
});
