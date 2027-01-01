/**
 * The blank panel templates the content pages publish: a panel per width, as the editor starts one,
 * with the mounting holes it gives it. The numbers the pages print and the files they link
 * (`templateFiles.ts`) both come from here, so they cannot disagree.
 */

import {
  createBlankFormatModel,
  createBlankPanelModel,
  openFormatUrl,
  openWidthUrl,
  panelMountingHoles,
} from "@lib/blankPanel";
import { ORDER_PANEL_THICKNESS_MM } from "@lib/orderCatalog";
import { DEFAULT_MM_PER_HP, isPublishedPanelWidth } from "@lib/panelFormat";
import type { MountingHole, PanelModel } from "@lib/panelTypes";

import {
  INTELLIJEL_TEMPLATE_WIDTHS_HP,
  intellijelFilePath,
  KOSMO_TEMPLATE_WIDTHS_MM,
  kosmoFilePath,
  PULP_LOGIC_TEMPLATE_WIDTHS_HP,
  pulpLogicFilePath,
  TEMPLATE_FILE_EXTENSIONS,
  TEMPLATE_PAGE_WIDTHS_HP,
  TEMPLATE_WIDTHS_HP,
  templateFilePath,
  templatePagePath,
  type TemplateFileExtension,
} from "./paths";

/** Thickness of the STL templates: the one panels are printed at. */
export const TEMPLATE_THICKNESS_MM = ORDER_PANEL_THICKNESS_MM;

/** A blank panel to download, in any format. */
export interface BlankTemplate {
  /** The width as its format counts it, for example "8 HP" or "50 mm". */
  width: string;
  /** The format, for example "3U". */
  format: string;
  /** What the panel is, for the links and drawings read aloud: "8 HP Eurorack blank panel". */
  name: string;
  model: PanelModel;
  holes: MountingHole[];
  widthMm: number;
  heightMm: number;
  /** Where the columns of mounting holes sit, from the left edge, in mm. */
  columnXs: number[];
  /** The page of this width, for the widths that have one. */
  pagePath: string | null;
  files: Record<TemplateFileExtension, string>;
  /** Where the editor starts from this panel. */
  editorUrl: string;
}

/** A blank 3U Eurorack panel. */
export interface PanelTemplate extends BlankTemplate {
  widthHp: number;
  /** The width the panel takes on the rails, which it is cut a little under. */
  pitchMm: number;
  /** Whether Doepfer's table gives this width, rather than the pitch less the clearance. */
  published: boolean;
}

function describeModel(
  model: PanelModel,
  filePath: (extension: TemplateFileExtension) => string,
): Pick<BlankTemplate, "model" | "holes" | "widthMm" | "heightMm" | "columnXs" | "files"> {
  const holes = panelMountingHoles(model);
  return {
    model,
    holes,
    widthMm: model.dimensions.widthMm,
    heightMm: model.dimensions.heightMm,
    columnXs: [...new Set(holes.map((hole) => hole.center.x))].sort((a, b) => a - b),
    files: Object.fromEntries(
      TEMPLATE_FILE_EXTENSIONS.map((extension) => [extension, filePath(extension)]),
    ) as Record<TemplateFileExtension, string>,
  };
}

/** Every 3U template, from the narrowest. */
export const PANEL_TEMPLATES: readonly PanelTemplate[] = TEMPLATE_WIDTHS_HP.map((widthHp) => ({
  ...describeModel(createBlankPanelModel(widthHp), (extension) =>
    templateFilePath(widthHp, extension),
  ),
  width: `${widthHp} HP`,
  format: "3U",
  name: `${widthHp} HP Eurorack blank panel`,
  widthHp,
  pitchMm: widthHp * DEFAULT_MM_PER_HP,
  published: isPublishedPanelWidth(widthHp),
  pagePath: TEMPLATE_PAGE_WIDTHS_HP.includes(widthHp) ? templatePagePath(widthHp) : null,
  editorUrl: openWidthUrl(widthHp),
}));

/** The Intellijel 1U templates, from the narrowest. */
export const INTELLIJEL_TEMPLATES: readonly BlankTemplate[] = INTELLIJEL_TEMPLATE_WIDTHS_HP.map(
  (widthHp) => ({
    ...describeModel(createBlankFormatModel("1u-intellijel", widthHp), (extension) =>
      intellijelFilePath(widthHp, extension),
    ),
    width: `${widthHp} HP`,
    format: "1U INTELLIJEL",
    name: `${widthHp} HP Intellijel 1U blank panel`,
    pagePath: null,
    editorUrl: openFormatUrl("1u-intellijel", widthHp),
  }),
);

/** The Pulp Logic 1U templates, from the narrowest. */
export const PULP_LOGIC_TEMPLATES: readonly BlankTemplate[] = PULP_LOGIC_TEMPLATE_WIDTHS_HP.map(
  (widthHp) => ({
    ...describeModel(createBlankFormatModel("1u-pulp-logic", widthHp), (extension) =>
      pulpLogicFilePath(widthHp, extension),
    ),
    width: `${widthHp} HP`,
    format: "1U PULP LOGIC",
    name: `${widthHp} HP Pulp Logic 1U blank tile`,
    pagePath: null,
    editorUrl: openFormatUrl("1u-pulp-logic", widthHp),
  }),
);

/** The Kosmo templates, from the narrowest. */
export const KOSMO_TEMPLATES: readonly BlankTemplate[] = KOSMO_TEMPLATE_WIDTHS_MM.map(
  (widthMm) => ({
    ...describeModel(createBlankFormatModel("kosmo", widthMm), (extension) =>
      kosmoFilePath(widthMm, extension),
    ),
    width: `${widthMm} mm`,
    format: "KOSMO",
    name: `${widthMm} mm Kosmo blank panel`,
    pagePath: null,
    editorUrl: openFormatUrl("kosmo", widthMm),
  }),
);

/** Every template, whatever its format. */
export const ALL_TEMPLATES: readonly BlankTemplate[] = [
  ...PANEL_TEMPLATES,
  ...INTELLIJEL_TEMPLATES,
  ...PULP_LOGIC_TEMPLATES,
  ...KOSMO_TEMPLATES,
];

export function getPanelTemplate(widthHp: number): PanelTemplate {
  const template = PANEL_TEMPLATES.find((candidate) => candidate.widthHp === widthHp);
  if (!template) {
    throw new Error(`No panel template is published at ${widthHp} HP.`);
  }
  return template;
}
