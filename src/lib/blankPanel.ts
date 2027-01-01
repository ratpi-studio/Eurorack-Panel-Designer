import { generateMountingHoles } from "./mountingHoles";
import { CUSTOM_SIZE_MAX_MM, DEFAULT_PANEL_FORMAT, type PanelFormat } from "./panelFormat";
import { setPanelFormat, setPanelWidthHp, setPanelWidthMm } from "./panelSize";
import {
  DEFAULT_CLEARANCE_CONFIG,
  DEFAULT_DESIGN_COLOR,
  DEFAULT_DESIGN_RELIEF,
  DEFAULT_ELEMENT_MOUNTING_HOLE_CONFIG,
  DEFAULT_MOUNTING_HOLE_CONFIG,
  DEFAULT_PANEL_COLOR,
  DEFAULT_PANEL_OPTIONS,
  type MountingHole,
  type PanelModel,
} from "./panelTypes";
import { CALCULATOR_MAX_HP } from "./rackCalculator";
import { panelDimensionsFromHp } from "./units";

/** Width of the panel a new design starts from. */
export const DEFAULT_BLANK_PANEL_HP = 20;

/** A 3U Eurorack panel with nothing on it, as a new design starts. */
export function createBlankPanelModel(widthHp: number = DEFAULT_BLANK_PANEL_HP): PanelModel {
  return {
    dimensions: panelDimensionsFromHp(widthHp),
    elements: [],
    options: { ...DEFAULT_PANEL_OPTIONS },
    mountingHoleConfig: { ...DEFAULT_MOUNTING_HOLE_CONFIG },
    elementHoleConfig: { ...DEFAULT_ELEMENT_MOUNTING_HOLE_CONFIG },
    clearance: { ...DEFAULT_CLEARANCE_CONFIG },
    panelColor: DEFAULT_PANEL_COLOR,
    designColor: DEFAULT_DESIGN_COLOR,
    designRelief: { ...DEFAULT_DESIGN_RELIEF },
    format: { ...DEFAULT_PANEL_FORMAT },
  };
}

/** The mounting holes of a panel, as the editor generates them from its settings. */
export function panelMountingHoles(model: PanelModel): MountingHole[] {
  return generateMountingHoles({
    widthHp: model.dimensions.widthHp,
    widthMm: model.dimensions.widthMm,
    heightMm: model.dimensions.heightMm,
    config: model.mountingHoleConfig,
    system: model.format.system,
  });
}

/**
 * The other formats blank panels are published in, as addresses name them. Their widths are in HP
 * on the 1U rows, and in millimeters on Kosmo.
 */
const BLANK_FORMATS = {
  "1u-intellijel": { rackUnits: 1, oneUSpec: "intellijel" },
  "1u-pulp-logic": { rackUnits: 1, oneUSpec: "pulpLogic" },
  kosmo: { system: "kosmo" },
} satisfies Record<string, Partial<PanelFormat>>;

export type BlankFormatId = keyof typeof BLANK_FORMATS;

function isBlankFormatId(value: string): value is BlankFormatId {
  return Object.hasOwn(BLANK_FORMATS, value);
}

/** A blank 1U or Kosmo panel, as the editor makes it from a new design switched to that format. */
export function createBlankFormatModel(formatId: BlankFormatId, width: number): PanelModel {
  const format = { ...DEFAULT_PANEL_FORMAT, ...BLANK_FORMATS[formatId] };
  const model = setPanelFormat(createBlankPanelModel(), format);
  return formatId === "kosmo" ? setPanelWidthMm(model, width) : setPanelWidthHp(model, width);
}

/**
 * The editor starts a blank panel of the width these query parameters give, then drops them from
 * the address: `hp` alone for a 3U panel, with `format` for a 1U one, and `mm` with `format=kosmo`.
 * The panel templates of the content pages link to them.
 */
const OPEN_WIDTH_PARAM = "hp";
const OPEN_WIDTH_MM_PARAM = "mm";
const OPEN_FORMAT_PARAM = "format";
export const OPEN_PANEL_PARAMS = [
  OPEN_WIDTH_PARAM,
  OPEN_WIDTH_MM_PARAM,
  OPEN_FORMAT_PARAM,
] as const;

/** Widest panel a link may ask for: the widest row the calculator counts. */
export const OPEN_WIDTH_MAX_HP = CALCULATOR_MAX_HP;

function readWholeNumber(value: string | null, max: number): number | null {
  const text = value?.trim();
  if (!text || !/^\d+$/.test(text)) {
    return null;
  }
  const number = Number(text);
  return number >= 1 && number <= max ? number : null;
}

/** The blank panel the editor was asked to start from, or null. */
export function readOpenPanel(search: string): PanelModel | null {
  const params = new URLSearchParams(search);
  const formatId = params.get(OPEN_FORMAT_PARAM);
  if (formatId === null) {
    const widthHp = readWholeNumber(params.get(OPEN_WIDTH_PARAM), OPEN_WIDTH_MAX_HP);
    return widthHp === null ? null : createBlankPanelModel(widthHp);
  }
  if (!isBlankFormatId(formatId)) {
    return null;
  }
  const width =
    formatId === "kosmo"
      ? readWholeNumber(params.get(OPEN_WIDTH_MM_PARAM), CUSTOM_SIZE_MAX_MM)
      : readWholeNumber(params.get(OPEN_WIDTH_PARAM), OPEN_WIDTH_MAX_HP);
  return width === null ? null : createBlankFormatModel(formatId, width);
}

/** Where the editor starts a blank 3U panel of `widthHp` HP. */
export function openWidthUrl(widthHp: number): string {
  return `/?${OPEN_WIDTH_PARAM}=${widthHp}`;
}

/** Where the editor starts a blank 1U or Kosmo panel. */
export function openFormatUrl(formatId: BlankFormatId, width: number): string {
  const widthParam = formatId === "kosmo" ? OPEN_WIDTH_MM_PARAM : OPEN_WIDTH_PARAM;
  return `/?${widthParam}=${width}&${OPEN_FORMAT_PARAM}=${formatId}`;
}
