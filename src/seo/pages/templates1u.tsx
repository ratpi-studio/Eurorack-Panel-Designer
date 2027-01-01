import { DEFAULT_MM_PER_HP, getRackFormatSpec } from "@lib/panelFormat";
import { DEFAULT_MOUNTING_HOLE_CONFIG } from "@lib/panelTypes";

import { DataTable } from "../components/DataTable";
import { Faq } from "../components/Faq";
import { Prose } from "../components/Prose";
import { Section } from "../components/Section";
import { TEMPLATE_COLUMNS } from "../components/templateColumns";
import { TemplateFigure } from "../components/TemplateFigure";
import { PAGE_PATHS } from "../paths";
import { INTELLIJEL_TEMPLATES, PULP_LOGIC_TEMPLATES, TEMPLATE_THICKNESS_MM } from "../templates";
import type { ContentPage, FaqEntry } from "../types";
import { INTELLIJEL_URL, mm, PULP_LOGIC_URL } from "./shared";

const intellijel = getRackFormatSpec({ rackUnits: 1, oneUSpec: "intellijel" });
const pulpLogic = getRackFormatSpec({ rackUnits: 1, oneUSpec: "pulpLogic" });
const holeDiameterMm = DEFAULT_MOUNTING_HOLE_CONFIG.diameterMm;
const intellijelWidest = INTELLIJEL_TEMPLATES[INTELLIJEL_TEMPLATES.length - 1];
const pulpLogicNarrowest = PULP_LOGIC_TEMPLATES[0];
const pulpLogicWidest = PULP_LOGIC_TEMPLATES[PULP_LOGIC_TEMPLATES.length - 1];
const figure = INTELLIJEL_TEMPLATES.find((template) => template.width === "14 HP");

const FAQ: FaqEntry[] = [
  {
    question: "How tall is a 1U Eurorack panel?",
    answer: `${mm(intellijel.heightMm)} mm on the Intellijel standard, and ${mm(pulpLogic.heightMm)} mm for Pulp Logic tiles. The two do not fit each other's rows: check which one your case takes before you cut a panel.`,
  },
  {
    question: "How wide are 1U panels?",
    answer: `As wide as 3U panels of the same HP: 1 HP is ${DEFAULT_MM_PER_HP} mm of rail, and the panel is cut a few tenths of a millimeter under that. Intellijel panels take any width in HP; Pulp Logic tiles come in multiples of ${pulpLogic.widthStepHp} HP.`,
  },
  {
    question: "Where do the mounting holes of a 1U panel go?",
    answer: `${mm(intellijel.holeOffsetXMm, 1)} mm from the left edge and ${intellijel.holeOffsetYMm} mm from the top and bottom on Intellijel panels, ${mm(pulpLogic.holeOffsetXMm)} mm from the left edge and ${pulpLogic.holeOffsetYMm} mm from the top and bottom on Pulp Logic tiles. The templates drill them ${holeDiameterMm} mm across, for M3 screws.`,
  },
];

function Body() {
  return (
    <>
      <Section number="01" title="Intellijel 1U" kicker={`TABLE / ${mm(intellijel.heightMm)} MM`}>
        <DataTable
          title="INTELLIJEL 1U BLANK PANELS"
          meta={`${INTELLIJEL_TEMPLATES.length} WIDTHS`}
          columns={TEMPLATE_COLUMNS}
          rows={[...INTELLIJEL_TEMPLATES]}
          rowKey={(row) => row.width}
          minWidth="md"
          note={`Every panel is ${mm(intellijel.heightMm)} mm high. The STL is ${TEMPLATE_THICKNESS_MM} mm thick.`}
        />
        {figure ? <TemplateFigure template={figure} /> : null}
      </Section>

      <Section
        number="02"
        title="Pulp Logic 1U tiles"
        kicker={`TABLE / ${mm(pulpLogic.heightMm)} MM`}
      >
        <DataTable
          title="PULP LOGIC 1U BLANK TILES"
          meta={`${PULP_LOGIC_TEMPLATES.length} WIDTHS`}
          columns={TEMPLATE_COLUMNS}
          rows={[...PULP_LOGIC_TEMPLATES]}
          rowKey={(row) => row.width}
          minWidth="md"
          note={`Every tile is ${mm(pulpLogic.heightMm)} mm high. The STL is ${TEMPLATE_THICKNESS_MM} mm thick.`}
        />
      </Section>

      <Section number="03" title="Which 1U do you have?" kicker="INTELLIJEL · PULP LOGIC">
        <Prose>
          <p>
            Two standards share the name. Intellijel 1U panels are {mm(intellijel.heightMm)} mm high
            and Pulp Logic tiles {mm(pulpLogic.heightMm)} mm, a difference of{" "}
            {mm(pulpLogic.heightMm - intellijel.heightMm)} mm, so a panel made for one does not
            mount in a row made for the other. Measure the distance between the rails, or look at
            what the maker of your case names.
          </p>
          <p>
            <strong>SVG</strong> is the outline and the holes in millimeters, for a drawing program
            or a laser cutter; <strong>STL</strong> is the panel ready to slice, as the{" "}
            <a href={PAGE_PATHS.printing}>3D printing guide</a> describes; <strong>KiCad</strong> is
            a board with the outline and the holes on Edge.Cuts, as the{" "}
            <a href={PAGE_PATHS.kicad}>KiCad guide</a> explains. <strong>Open</strong> starts the
            editor on the same panel, to add jacks and text to it. For a width that is not listed,
            open the nearest one and change it there.
          </p>
          <p>
            Looking for full height? The <a href={PAGE_PATHS.templates}>3U blank panels</a> come in
            every width from 1 to 42 HP.
          </p>
        </Prose>
      </Section>

      <Section number="04" title="Questions" kicker="FAQ">
        <Faq entries={FAQ} />
      </Section>

      <Section number="05" title="Sources" kicker="REFERENCES">
        <Prose small>
          <p>
            Heights and hole positions come from the{" "}
            <a href={INTELLIJEL_URL}>Intellijel 1U specifications</a> and from{" "}
            <a href={PULP_LOGIC_URL}>Pulp Logic</a>; the{" "}
            <a href={PAGE_PATHS.dimensions}>panel dimensions</a> page compares them with the other
            formats.
          </p>
        </Prose>
      </Section>
    </>
  );
}

export const templates1uPage: ContentPage = {
  path: PAGE_PATHS.templates1u,
  label: "1U panel templates",
  group: "templates",
  parent: { path: PAGE_PATHS.templates, label: "Panel templates" },
  title: "1U Eurorack blank panel templates: Intellijel, Pulp Logic",
  heading: "1U Eurorack blank panel templates",
  description:
    `Free 1U blank panels as SVG, STL and KiCad files: Intellijel 1U, ${mm(intellijel.heightMm)} mm ` +
    `high, and Pulp Logic tiles, ${mm(pulpLogic.heightMm)} mm high, with their mounting holes.`,
  kicker: "TEMPLATES / 1U",
  lead: (
    <>
      Blank 1U panels to download as an SVG outline, an STL or a KiCad board outline, or to open in
      the editor: <strong>Intellijel 1U</strong>, {mm(intellijel.heightMm)} mm high, up to{" "}
      {intellijelWidest.width}, and <strong>Pulp Logic tiles</strong>, {mm(pulpLogic.heightMm)} mm
      high, from {pulpLogicNarrowest.width} to {pulpLogicWidest.width}.
    </>
  ),
  facts: [
    { label: "INTELLIJEL 1U", value: mm(intellijel.heightMm), unit: "mm" },
    { label: "PULP LOGIC 1U", value: mm(pulpLogic.heightMm), unit: "mm" },
    { label: "STL THICKNESS", value: mm(TEMPLATE_THICKNESS_MM), unit: "mm" },
    { label: "FILES", value: "SVG · STL · KICAD" },
  ],
  faq: FAQ,
  Body,
};
