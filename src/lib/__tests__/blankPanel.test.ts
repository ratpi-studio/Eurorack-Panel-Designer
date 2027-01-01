import { describe, expect, it } from "vite-plus/test";

import {
  DEFAULT_BLANK_PANEL_HP,
  OPEN_WIDTH_MAX_HP,
  createBlankFormatModel,
  createBlankPanelModel,
  openFormatUrl,
  openWidthUrl,
  panelMountingHoles,
  readOpenPanel,
} from "@lib/blankPanel";
import { DEFAULT_PANEL_FORMAT, THREE_U_HEIGHT_MM } from "@lib/panelFormat";
import { DEFAULT_MOUNTING_HOLE_CONFIG } from "@lib/panelTypes";
import { deserializePanelModel, serializePanelModel } from "@lib/serialization";

describe("blank panel", () => {
  it("starts a 3U Eurorack panel at the width Doepfer publishes, with nothing on it", () => {
    const model = createBlankPanelModel(8);
    expect(model.dimensions).toMatchObject({
      widthMm: 40.3,
      widthHp: 8,
      heightMm: THREE_U_HEIGHT_MM,
    });
    expect(model.dimensions.widthCm).toBeCloseTo(4.03);
    expect(model.elements).toEqual([]);
    expect(model.format).toEqual(DEFAULT_PANEL_FORMAT);
  });

  it("starts at the default width when none is given", () => {
    expect(createBlankPanelModel().dimensions.widthHp).toBe(DEFAULT_BLANK_PANEL_HP);
  });

  it("gives every panel settings of its own", () => {
    const model = createBlankPanelModel(8);
    model.mountingHoleConfig.diameterMm = 9;
    expect(createBlankPanelModel(8).mountingHoleConfig).toEqual(DEFAULT_MOUNTING_HOLE_CONFIG);
  });

  it("survives a save unchanged", () => {
    const model = createBlankPanelModel(12);
    expect(deserializePanelModel(serializePanelModel(model))).toEqual(model);
  });

  it("puts the mounting holes where the editor does", () => {
    const holes = panelMountingHoles(createBlankPanelModel(8));
    expect(holes.map((hole) => [hole.center.x, hole.center.y])).toEqual([
      [7.5, 3],
      [7.5, 125.5],
      [32.9, 3],
      [32.9, 125.5],
    ]);
    expect(panelMountingHoles(createBlankPanelModel(4))).toHaveLength(2);
  });
});

describe("blank 1U and Kosmo panels", () => {
  it("follows the height, the width and the holes of the format", () => {
    const intellijel = createBlankFormatModel("1u-intellijel", 8);
    expect(intellijel.dimensions).toMatchObject({ widthMm: 40.3, heightMm: 39.65 });
    expect(panelMountingHoles(intellijel)[0].center).toEqual({ x: 7.5, y: 3 });

    const pulpLogic = createBlankFormatModel("1u-pulp-logic", 12);
    expect(pulpLogic.dimensions).toMatchObject({ widthMm: 60.6, heightMm: 43.18 });
    expect(panelMountingHoles(pulpLogic)[0].center).toEqual({ x: 5.08, y: 3 });

    const kosmo = createBlankFormatModel("kosmo", 50);
    expect(kosmo.dimensions).toMatchObject({ widthMm: 50, heightMm: 200 });
    expect(panelMountingHoles(kosmo).map((hole) => [hole.center.x, hole.center.y])).toEqual([
      [3, 3],
      [3, 197],
      [47, 3],
      [47, 197],
    ]);
  });
});

describe("opening the editor on a blank panel", () => {
  const widthHp = (search: string) => readOpenPanel(search)?.dimensions.widthHp;

  it("reads a whole width in HP from the query string", () => {
    expect(widthHp("?hp=8")).toBe(8);
    expect(widthHp("?design=7K3Q9XMB&hp=42")).toBe(42);
    expect(widthHp(`?hp=${OPEN_WIDTH_MAX_HP}`)).toBe(OPEN_WIDTH_MAX_HP);
  });

  it("ignores anything that is not a panel the editor can make", () => {
    const ignored = [
      "",
      "?hp=",
      "?hp=0",
      "?hp=1.5",
      "?hp=-4",
      "?hp=wide",
      `?hp=${OPEN_WIDTH_MAX_HP + 1}`,
      "?mm=50",
      "?format=kosmo",
      "?format=kosmo&hp=8",
      "?format=kosmo&mm=5000",
      "?format=toString&hp=8",
      "?format=5u&hp=8",
    ];
    expect(ignored.map(readOpenPanel)).toEqual(ignored.map(() => null));
  });

  it("builds the addresses its reader understands", () => {
    expect(openWidthUrl(8)).toBe("/?hp=8");
    expect(readOpenPanel(openWidthUrl(8).slice(1))).toEqual(createBlankPanelModel(8));

    expect(openFormatUrl("kosmo", 50)).toBe("/?mm=50&format=kosmo");
    for (const [format, width] of [
      ["1u-intellijel", 14],
      ["1u-pulp-logic", 6],
      ["kosmo", 75],
    ] as const) {
      expect(readOpenPanel(openFormatUrl(format, width).slice(1))).toEqual(
        createBlankFormatModel(format, width),
      );
    }
  });
});
