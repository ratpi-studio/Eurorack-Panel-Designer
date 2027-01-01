import { KOSMO_FORMAT_SPEC, KOSMO_RAIL_ALLOWANCE_MM, MM_PER_CM } from "@lib/panelFormat";
import { DEFAULT_MOUNTING_HOLE_CONFIG } from "@lib/panelTypes";

import { DataTable } from "../components/DataTable";
import { Faq } from "../components/Faq";
import { Prose } from "../components/Prose";
import { Section } from "../components/Section";
import { TEMPLATE_COLUMNS } from "../components/templateColumns";
import { TemplateFigure } from "../components/TemplateFigure";
import { KOSMO_TEMPLATE_WIDTHS_MM, PAGE_PATHS } from "../paths";
import { KOSMO_TEMPLATES, TEMPLATE_THICKNESS_MM } from "../templates";
import type { ContentPage, FaqEntry } from "../types";
import { KOSMO_SPEC_URL, KOSMO_URL, mm } from "./shared";

const kosmo = KOSMO_FORMAT_SPEC;
const stepCm = mm(kosmo.widthStepMm / MM_PER_CM, 1);
const heightMm = mm(kosmo.heightMm, 0);
const narrowestMm = Math.min(...KOSMO_TEMPLATE_WIDTHS_MM);
const widestMm = Math.max(...KOSMO_TEMPLATE_WIDTHS_MM);
const holeDiameterMm = DEFAULT_MOUNTING_HOLE_CONFIG.diameterMm;
const figure = KOSMO_TEMPLATES.find((template) => template.widthMm === 100);

const FAQ: FaqEntry[] = [
  {
    question: "What size is a Kosmo panel?",
    answer: `${heightMm} mm high, and a multiple of ${stepCm} cm wide, cut at the full width: a two-step panel is ${mm(2 * kosmo.widthStepMm, 0)} mm wide.`,
  },
  {
    question: "Where do the mounting holes of a Kosmo panel go?",
    answer: `${kosmo.holeOffsetYMm} mm from the top and bottom and ${kosmo.holeOffsetXMm} mm from each side: one column per side, none in between. The templates drill them ${holeDiameterMm} mm across, for M3 screws.`,
  },
  {
    question: "Can a Kosmo panel mount in a Eurorack case?",
    answer: `No. A Kosmo panel is ${heightMm} mm high, taller than a 3U Eurorack row, and its widths in centimeters do not follow the threads of Eurorack rails.`,
  },
];

function Body() {
  return (
    <>
      <Section
        number="01"
        title={`Blank panels, ${narrowestMm} to ${widestMm} mm`}
        kicker="TABLE / KOSMO"
      >
        <DataTable
          title="KOSMO BLANK PANELS"
          meta={`${KOSMO_TEMPLATES.length} WIDTHS`}
          columns={TEMPLATE_COLUMNS}
          rows={[...KOSMO_TEMPLATES]}
          rowKey={(row) => row.width}
          minWidth="md"
          note={`Every panel is ${heightMm} mm high. The STL is ${TEMPLATE_THICKNESS_MM} mm thick.`}
        />
        {figure ? <TemplateFigure template={figure} /> : null}
      </Section>

      <Section number="02" title="Using the files" kicker="SVG · STL · KICAD">
        <Prose>
          <ul>
            <li>
              <strong>SVG</strong>: the outline and the holes in millimeters, as hairlines. Open it
              at 1:1 in a drawing program, or send it to a laser cutter.
            </li>
            <li>
              <strong>STL</strong>: the blank, {TEMPLATE_THICKNESS_MM} mm thick. Check that your
              printer&apos;s bed takes {heightMm} mm, and see the{" "}
              <a href={PAGE_PATHS.printing}>3D printing guide</a>. For another thickness, open the
              template in the editor and export the STL from there.
            </li>
            <li>
              <strong>KiCad</strong>: a <code>.kicad_pcb</code> with the outline and the holes on
              Edge.Cuts, to order the panel as a PCB; see the{" "}
              <a href={PAGE_PATHS.kicad}>KiCad guide</a>.
            </li>
          </ul>
          <p>
            <strong>Open</strong> starts the editor on the same panel, where new jacks start as 1/4
            in jacks. The rails take {KOSMO_RAIL_ALLOWANCE_MM} mm at the top and at the bottom: keep
            the parts between them. The <a href={PAGE_PATHS.drillSizes}>drill sizes</a> page gives
            the holes of 1/4 in jacks and banana sockets.
          </p>
          <p>
            For Eurorack, see the <a href={PAGE_PATHS.templates}>3U blank panels</a> and the{" "}
            <a href={PAGE_PATHS.templates1u}>1U blank panels</a>.
          </p>
        </Prose>
      </Section>

      <Section number="03" title="Questions" kicker="FAQ">
        <Faq entries={FAQ} />
      </Section>

      <Section number="04" title="Sources" kicker="REFERENCES">
        <Prose small>
          <p>
            Kosmo has no formal specification. The height, the width steps and the room for the
            rails come from the <a href={KOSMO_URL}>Look Mum No Computer criteria</a>, and the hole
            positions from the <a href={KOSMO_SPEC_URL}>community specification</a>.
          </p>
        </Prose>
      </Section>
    </>
  );
}

export const templatesKosmoPage: ContentPage = {
  path: PAGE_PATHS.templatesKosmo,
  label: "Kosmo panel templates",
  group: "templates",
  parent: { path: PAGE_PATHS.templates, label: "Panel templates" },
  title: "Kosmo blank panel templates: free SVG, STL and KiCad",
  heading: "Kosmo blank panel templates",
  description:
    `Free Kosmo blank panels, ${heightMm} mm high and ${narrowestMm} to ${widestMm} mm wide: SVG ` +
    `outline, STL to 3D print and KiCad Edge.Cuts, holes ${kosmo.holeOffsetYMm} mm from every edge.`,
  kicker: "TEMPLATES / KOSMO",
  lead: (
    <>
      A blank Kosmo panel for every width from{" "}
      <strong>
        {narrowestMm} to {widestMm} mm
      </strong>
      , in steps of {stepCm} cm, to download as an SVG outline, an STL or a KiCad board outline, or
      to open in the editor. Each is {heightMm} mm high, with its mounting holes{" "}
      {kosmo.holeOffsetYMm} mm from every edge.
    </>
  ),
  facts: [
    { label: "WIDTHS", value: `${narrowestMm}–${widestMm}`, unit: "mm" },
    { label: "HEIGHT", value: mm(kosmo.heightMm), unit: "mm" },
    { label: "STL THICKNESS", value: mm(TEMPLATE_THICKNESS_MM), unit: "mm" },
    { label: "FILES", value: "SVG · STL · KICAD" },
  ],
  faq: FAQ,
  Body,
};
