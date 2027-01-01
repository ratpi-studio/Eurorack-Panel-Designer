import type { Column } from "@salnika/uipirate";

import {
  getKnob,
  getPart,
  getSliderPart,
  PANEL_KNOBS,
  PANEL_PARTS,
  SLIDER_PARTS,
  type KnobId,
  type PanelKnob,
  type PanelPart,
  type PartId,
  type SliderPart,
  type SliderPartId,
} from "@lib/parts";

import { DataTable } from "../components/DataTable";
import { Faq } from "../components/Faq";
import { Prose } from "../components/Prose";
import { Section } from "../components/Section";
import { REPO_URL } from "../site";
import { PAGE_PATHS } from "../paths";
import type { ContentPage, FaqEntry } from "../types";
import { mm } from "./shared";

/** Display names and datasheets. A new part or knob fails to compile until it is listed here. */
const PART_LABELS: Record<PartId, { name: string; kind: string; source: string }> = {
  thonkiconn: { name: "Thonkiconn jack", kind: "3.5 mm jack", source: "QingPu PJ398SM / WQP518MA" },
  switchcraft112a: {
    name: "Switchcraft 1/4 in jack",
    kind: "6.35 mm (1/4 in) jack",
    source: "Switchcraft 112A / 11 / 12A",
  },
  reanNys229: {
    name: "Rean 1/4 in jack",
    kind: "6.35 mm (1/4 in) jack",
    source: "Rean NYS229 / NYS230",
  },
  johnsonBanana: {
    name: "Johnson banana socket",
    kind: "4 mm banana socket",
    source: "Johnson (Cinch) 108-0902-001",
  },
  taydaBanana: {
    name: "Tayda banana socket",
    kind: "4 mm banana socket",
    source: "Tayda J072 / Hirschmann BIL 20",
  },
  alpha9mm: { name: "Alpha 9 mm potentiometer", kind: "Potentiometer", source: "Alpha RD901F-40" },
  bournsPec11r: { name: "Bourns PEC11R encoder", kind: "Rotary encoder", source: "Bourns PEC11R" },
  dailywellSubMiniToggle: {
    name: "Dailywell sub-mini toggle",
    kind: "Toggle switch",
    source: "Dailywell 2MS",
  },
  dailywellMiniToggle: {
    name: "Dailywell mini toggle",
    kind: "Toggle switch",
    source: "Dailywell 1MS",
  },
  led3mm: { name: "LED, 3 mm", kind: "LED", source: "T-1 body" },
  led5mm: { name: "LED, 5 mm", kind: "LED", source: "T-1¾ body" },
};

const KNOB_LABELS: Record<KnobId, string> = {
  thonkTallTrimmerTopper: "Thonk Tall Trimmer Topper",
  davies1900h: "Davies 1900H clone (Tayda)",
  roganPt1ps: "Rogan PT-1PS",
  roganPt2ps: "Rogan PT-2PS",
  roganPt3ps: "Rogan PT-3PS",
};

const SLIDER_LABELS: Record<SliderPartId, { name: string; source: string }> = {
  slidePot20: { name: "Slide pot, 20 mm travel", source: "Bourns PTL / PTA, Alpha RA2045F" },
  slidePot30: { name: "Slide pot, 30 mm travel", source: "Bourns PTL / PTA, Alpha RA3045F" },
  slidePot45: { name: "Slide pot, 45 mm travel", source: "Bourns PTL / PTA, Alpha RA4545F" },
  slidePot60: { name: "Slide pot, 60 mm travel", source: "Bourns PTL / PTA, Alpha RA6043F" },
  slideSwitchSpdt: { name: "Slide switch, SPDT", source: "E-Switch 500" },
  slideSwitchDpdt: { name: "Slide switch, DPDT", source: "E-Switch 500" },
};

const PART_COLUMNS: Column<PanelPart>[] = [
  { key: "part", header: "PART", variant: "id", render: (part) => PART_LABELS[part.id].name },
  { key: "type", header: "TYPE", variant: "text", render: (part) => PART_LABELS[part.id].kind },
  {
    key: "hole",
    header: "HOLE Ø (MM)",
    variant: "value",
    render: (part) => mm(part.holeDiameterMm),
  },
  {
    key: "hardware",
    header: "HARDWARE Ø (MM)",
    variant: "value",
    render: (part) => (part.hardwareDiameterMm ? mm(part.hardwareDiameterMm) : "—"),
  },
  {
    key: "datasheet",
    header: "DATASHEET",
    variant: "text",
    render: (part) => PART_LABELS[part.id].source,
  },
];

const SLIDER_COLUMNS: Column<SliderPart>[] = [
  { key: "part", header: "PART", variant: "id", render: (part) => SLIDER_LABELS[part.id].name },
  {
    key: "opening",
    header: "OPENING (MM)",
    variant: "value",
    render: (part) => `${mm(part.openingWidthMm)} × ${mm(part.openingLengthMm)}`,
  },
  {
    key: "screws",
    header: "SCREW HOLES Ø (MM)",
    variant: "value",
    render: (part) => mm(part.screwDiameterMm),
  },
  {
    key: "spacing",
    header: "SCREW SPACING (MM)",
    variant: "value",
    render: (part) => mm(part.screwSpacingMm),
  },
  {
    key: "datasheet",
    header: "DATASHEET",
    variant: "text",
    render: (part) => SLIDER_LABELS[part.id].source,
  },
];

const KNOB_COLUMNS: Column<PanelKnob>[] = [
  { key: "knob", header: "KNOB", variant: "id", render: (knob) => KNOB_LABELS[knob.id] },
  {
    key: "diameter",
    header: "WIDEST Ø (MM)",
    variant: "value",
    render: (knob) => mm(knob.diameterMm),
  },
];

const thonkiconn = getPart("thonkiconn");
const switchcraft = getPart("switchcraft112a");
const rean = getPart("reanNys229");
const johnsonBanana = getPart("johnsonBanana");
const taydaBanana = getPart("taydaBanana");
const alpha9mm = getPart("alpha9mm");
const subMiniToggle = getPart("dailywellSubMiniToggle");
const miniToggle = getPart("dailywellMiniToggle");
const led3mm = getPart("led3mm");
const led5mm = getPart("led5mm");
const davies = getKnob("davies1900h");
const slidePot20 = getSliderPart("slidePot20");
const slidePot30 = getSliderPart("slidePot30");
const slidePot60 = getSliderPart("slidePot60");

const FAQ: FaqEntry[] = [
  {
    question: "What size hole does a Thonkiconn jack need?",
    answer: `${mm(thonkiconn.holeDiameterMm, 0)} mm. The bushing of the QingPu PJ398SM is ${mm(thonkiconn.holeDiameterMm, 0)} mm across, and its knurled nut covers ${mm(thonkiconn.hardwareDiameterMm ?? thonkiconn.holeDiameterMm, 1)} mm on the front of the panel.`,
  },
  {
    question: "What size hole does a 1/4 inch jack need?",
    answer: `${mm(switchcraft.holeDiameterMm)} mm (3/8 in) for Switchcraft jacks, whose 3/8-32 bushing takes a nut and a ${mm(switchcraft.hardwareDiameterMm ?? switchcraft.holeDiameterMm)} mm washer on the front, and ${mm(rean.holeDiameterMm, 0)} mm for Rean NYS229 and NYS230 jacks. ${mm(rean.holeDiameterMm, 0)} mm is also the hole Kosmo builders drill for their 1/4 in jacks.`,
  },
  {
    question: "What size hole does a 4 mm banana socket need?",
    answer: `${mm(johnsonBanana.holeDiameterMm)} mm for Johnson (Cinch) sockets, sold for Buchla and Serge builds, and ${mm(taydaBanana.holeDiameterMm, 0)} mm for Tayda J072 and Hirschmann BIL 20 sockets. Their insulated head covers ${mm(johnsonBanana.hardwareDiameterMm ?? johnsonBanana.holeDiameterMm)} and ${mm(taydaBanana.hardwareDiameterMm ?? taydaBanana.holeDiameterMm)} mm on the front of the panel.`,
  },
  {
    question: "What hole do Alpha 9 mm potentiometers need?",
    answer: `${mm(alpha9mm.holeDiameterMm, 0)} mm, for the M7 × 0.75 bushing. The nut and washer cover ${mm(alpha9mm.hardwareDiameterMm ?? alpha9mm.holeDiameterMm, 0)} mm on the front, so two pots need at least that much space between centres before their knobs are considered.`,
  },
  {
    question: "What size slot does a slide potentiometer need?",
    answer: `A 30 mm slide pot takes a slot of ${mm(slidePot30.openingWidthMm)} × ${mm(slidePot30.openingLengthMm, 0)} mm, the one its own housing opens for the lever, and two M2 screws ${mm(slidePot30.screwSpacingMm, 0)} mm apart. From 20 to 60 mm of travel, the slot is 7 mm longer than the travel and the screws are 11 mm further apart than the travel.`,
  },
];

function Body() {
  return (
    <>
      <Section number="01" title="Panel holes" kicker={`TABLE / ${PANEL_PARTS.length} PARTS`}>
        <DataTable
          title="PANEL HOLES"
          meta="Ø MM"
          columns={PART_COLUMNS}
          rows={[...PANEL_PARTS]}
          rowKey={(part) => part.id}
          minWidth="lg"
          note="Hardware diameter is the widest part on the front of the panel: nut, washer, or the head of a banana socket."
        />
        <Prose>
          <p>
            Drill the hole named above and open it up slightly if the part needs play; going under
            it means the bushing will not pass. On a{" "}
            <a href={PAGE_PATHS.printing}>3D printed panel</a>, print a test piece first: holes
            usually come out a little under their nominal size.
          </p>
        </Prose>
      </Section>

      <Section
        number="02"
        title="Sliders and slide switches"
        kicker={`TABLE / ${SLIDER_PARTS.length} PARTS`}
      >
        <DataTable
          title="SLIDER OPENINGS"
          meta="WIDTH × LENGTH, MM"
          columns={SLIDER_COLUMNS}
          rows={[...SLIDER_PARTS]}
          rowKey={(part) => part.id}
          minWidth="lg"
          note="The length runs along the travel, and the two screws stand on the axis of the opening, at equal distances from its centre."
        />
        <Prose>
          <p>
            The Bourns and Alpha datasheets give no panel cut-out for their slide pots. The openings
            above, from {mm(slidePot20.openingLengthMm, 0)} to {mm(slidePot60.openingLengthMm, 0)}{" "}
            mm long, repeat the slot of the Bourns PTL housing, and the screw holes clear an M2
            screw. The slide switches follow the panel mounting drawing of the E-Switch 500 series;
            the Salecom TS-13 and TS-11 share its frame and its screw spacing.
          </p>
        </Prose>
      </Section>

      <Section number="03" title="Knob diameters" kicker={`TABLE / ${PANEL_KNOBS.length} KNOBS`}>
        <Prose>
          <p>
            The hole is only half of the spacing problem. A knob has to clear its neighbours, and
            the skirt is wider than the shaft.
          </p>
        </Prose>
        <DataTable
          title="KNOBS"
          meta="Ø MM"
          columns={KNOB_COLUMNS}
          rows={[...PANEL_KNOBS]}
          rowKey={(knob) => knob.id}
        />
        <Prose>
          <p>
            Two Davies 1900H knobs need at least {mm(davies.diameterMm)} mm between centres to
            touch, and more to be comfortable. The editor outlines every knob, nut and washer on the
            canvas, with the travel of slider caps, and turns the outline red where two of them
            overlap.
          </p>
        </Prose>
      </Section>

      <Section number="04" title="Questions" kicker="FAQ">
        <Faq entries={FAQ} />
      </Section>

      <Section number="05" title="Sources" kicker="DATASHEETS">
        <Prose small>
          <p>
            Thonkiconn from the QingPu PJ398SM and WQP518MA datasheets; the 1/4 in jacks from the
            Switchcraft catalog and the Rean NYS229 drawing; the banana sockets from the Johnson
            108-0902-001, Tayda J072 and Hirschmann BIL 20 drawings; Alpha 9 mm from the RD901F-40
            datasheet; the encoder from the Bourns PEC11R datasheet; the toggles from the Dailywell
            1MS and 2MS datasheets; the slide pots from the Bourns PTL and PTA and Alpha RAxx43F and
            RAxx45F datasheets; the slide switches from the E-Switch 500 datasheet. The editor
            applies them in{" "}
            <a href={`${REPO_URL}/blob/master/src/lib/parts.ts`}>
              <code>parts.ts</code>
            </a>
            .
          </p>
        </Prose>
      </Section>
    </>
  );
}

export const drillSizesPage: ContentPage = {
  path: PAGE_PATHS.drillSizes,
  label: "Drill sizes",
  group: "reference",
  title: "Drill sizes for Eurorack panel parts",
  description:
    "Panel hole diameters for Thonkiconn, 1/4 in and banana jacks, Alpha 9 mm pots, Bourns " +
    "PEC11R encoders, Dailywell toggles and LEDs, from each part's datasheet.",
  kicker: "REFERENCE / PARTS",
  lead: (
    <>
      A Thonkiconn jack needs a <strong>{mm(thonkiconn.holeDiameterMm, 0)} mm</strong> hole, a 1/4
      in jack <strong>{mm(switchcraft.holeDiameterMm)}</strong> or{" "}
      <strong>{mm(rean.holeDiameterMm, 0)} mm</strong>, a 4 mm banana socket{" "}
      <strong>{mm(taydaBanana.holeDiameterMm, 0)}</strong> or{" "}
      <strong>{mm(johnsonBanana.holeDiameterMm)} mm</strong>, an Alpha 9 mm pot and a Bourns PEC11R
      encoder <strong>{mm(alpha9mm.holeDiameterMm, 0)} mm</strong>, a Dailywell sub-mini toggle{" "}
      <strong>{mm(subMiniToggle.holeDiameterMm, 0)} mm</strong>, a mini toggle{" "}
      <strong>{mm(miniToggle.holeDiameterMm)} mm</strong>, and LEDs{" "}
      <strong>{mm(led3mm.holeDiameterMm, 0)}</strong> or{" "}
      <strong>{mm(led5mm.holeDiameterMm, 0)} mm</strong>.
    </>
  ),
  facts: [
    { label: "THONKICONN", value: mm(thonkiconn.holeDiameterMm), unit: "mm" },
    { label: "ALPHA 9 MM POT", value: mm(alpha9mm.holeDiameterMm), unit: "mm" },
    {
      label: "1/4 IN JACK",
      value: `${mm(switchcraft.holeDiameterMm)} / ${mm(rean.holeDiameterMm, 0)}`,
      unit: "mm",
    },
    {
      label: "LED",
      value: `${mm(led3mm.holeDiameterMm, 0)} / ${mm(led5mm.holeDiameterMm, 0)}`,
      unit: "mm",
    },
  ],
  faq: FAQ,
  Body,
};
