import { describe, expect, it } from "vite-plus/test";

import { createBlankPanelModel, panelMountingHoles } from "@lib/blankPanel";
import {
  buildDrillingRows,
  buildDrillingTableCsv,
  type DrillingTableLabels,
} from "@lib/drillingTable";
import { enUS } from "@i18n/en_US";
import { getElementTypeLabels } from "@lib/componentList";
import { PanelElementType, type PanelElement, type PanelModel } from "@lib/panelTypes";

const LABELS: DrillingTableLabels = {
  types: getElementTypeLabels(enUS.palette.items),
  mountingHole: "Mounting hole",
};

function jack(id: string, overrides: Partial<PanelElement> = {}): PanelElement {
  return {
    id,
    type: PanelElementType.Jack,
    positionMm: { x: 10, y: 30 },
    properties: { diameterMm: 6.2 },
    ...overrides,
  } as PanelElement;
}

function withElements(model: PanelModel, ...elements: PanelElement[]): PanelModel {
  return { ...model, elements };
}

describe("buildDrillingRows", () => {
  it("lists the mounting holes as the editor generates them, very narrow panels included", () => {
    for (const widthHp of [1, 2, 4, 20]) {
      const model = createBlankPanelModel(widthHp);
      const rows = buildDrillingRows(model, LABELS);
      const holes = panelMountingHoles(model);

      expect(rows.length).toBeGreaterThan(0);
      expect(rows.map(({ xMm, yMm, diameterMm }) => ({ xMm, yMm, diameterMm }))).toEqual(
        holes.map((hole) => ({
          xMm: hole.center.x,
          yMm: hole.center.y,
          diameterMm: hole.diameterMm,
        })),
      );
    }
  });

  it("follows custom mounting holes, slots included", () => {
    const blank = createBlankPanelModel(12);
    const model: PanelModel = {
      ...blank,
      mountingHoleConfig: {
        ...blank.mountingHoleConfig,
        shape: "slot",
        diameterMm: 3.2,
        slotLengthMm: 7,
        verticalOffsetMm: 4,
      },
    };

    const [first] = buildDrillingRows(model, LABELS);

    expect(first).toEqual({
      name: "Mounting hole 1",
      type: "Mounting hole",
      shape: "slot",
      xMm: 7.5,
      yMm: 4,
      widthMm: 7,
      heightMm: 3.2,
      rotationDeg: 0,
    });
  });

  it("lists every element that makes a hole, and none that does not", () => {
    const model = withElements(
      createBlankPanelModel(20),
      jack("jack"),
      {
        id: "rectangle",
        type: PanelElementType.Rectangle,
        positionMm: { x: 40, y: 60 },
        rotationDeg: 45,
        properties: { widthMm: 20, heightMm: 10 },
      },
      {
        id: "text",
        type: PanelElementType.Label,
        positionMm: { x: 40, y: 90 },
        properties: {
          text: "VCO",
          fontSizePt: 10,
          fontId: "dinBold",
          patternOverlap: "knockout",
          knockoutPaddingMm: 1,
        },
      } as unknown as PanelElement,
    );
    const rows = buildDrillingRows(model, LABELS).filter((row) => row.type !== "Mounting hole");

    expect(rows).toEqual([
      expect.objectContaining({ shape: "circle", xMm: 10, yMm: 30, diameterMm: 6.2 }),
      expect.objectContaining({
        shape: "rectangle",
        xMm: 40,
        yMm: 60,
        widthMm: 20,
        heightMm: 10,
        rotationDeg: 45,
      }),
    ]);
  });

  it("leaves hidden elements out, but names the others like the components list", () => {
    const model = withElements(
      createBlankPanelModel(20),
      jack("a", { hidden: true }),
      jack("b", { positionMm: { x: 20, y: 30 } }),
    );
    const names = buildDrillingRows(model, LABELS)
      .filter((row) => row.type !== "Mounting hole")
      .map((row) => row.name);

    expect(names).toEqual([`${LABELS.types[PanelElementType.Jack]} 2`]);
  });

  it("adds the mounting holes around an element", () => {
    const blank = createBlankPanelModel(20);
    const model: PanelModel = {
      ...withElements(blank, jack("jack", { mountingHolesEnabled: true })),
      elementHoleConfig: { enabled: true, count: 2, diameterMm: 2.5, offsetMm: 3, rotationDeg: 0 },
    };
    const around = buildDrillingRows(model, LABELS).slice(panelMountingHoles(model).length + 1);

    expect(around.map((row) => [row.type, row.diameterMm])).toEqual([
      ["Mounting hole", 2.5],
      ["Mounting hole", 2.5],
    ]);
  });
});

describe("buildDrillingTableCsv", () => {
  it("starts with a header that names the origin and the units", () => {
    const [header, first] = buildDrillingTableCsv(createBlankPanelModel(4), LABELS).split("\r\n");

    expect(header).toBe(
      "name,type,shape,x_from_left_mm,y_from_top_mm,diameter_mm,width_mm,height_mm,rotation_deg",
    );
    expect(first).toBe("Mounting hole 1,Mounting hole,circle,7.5,3,3.4,,,0");
  });

  it("quotes names, and keeps spreadsheets from running them as formulas", () => {
    const named = (label: string) => jack(label, { properties: { diameterMm: 6, label } });
    const csv = buildDrillingTableCsv(
      withElements(createBlankPanelModel(4), named('Out, "L"'), named("=1+1")),
      LABELS,
    );

    expect(csv).toContain('\r\n"Out, ""L""",');
    expect(csv).toContain("\r\n'=1+1,");
  });
});
