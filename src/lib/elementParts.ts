import {
  PanelElementType,
  hasRoundHole,
  isCircularElementProperties,
  type CircularElementProperties,
  type PanelElement,
  type SliderElement,
  type SliderElementProperties,
  type Vector2,
} from "./panelTypes";
import {
  getKnob,
  getPart,
  getPartsForType,
  getSliderPart,
  isPartId,
  type PartId,
  type SliderPartId,
} from "./parts";
import { getSliderFootprintMm } from "./sliderGeometry";

/**
 * What the part select of an element offers: one of its parts, or a hole of its own. Switches
 * pick the shape of their own hole, since their parts all mount through a round one.
 */
export type PartChoice = PartId | "custom" | "customRound" | "customRectangle";

export function isPartChoice(value: unknown): value is PartChoice {
  return (
    isPartId(value) || value === "custom" || value === "customRound" || value === "customRectangle"
  );
}

/** The choice the part select shows for an element; null for the types without parts. */
export function getPartChoice(element: PanelElement): PartChoice | null {
  if (getPartsForType(element.type).length === 0) {
    return null;
  }
  if (!hasRoundHole(element)) {
    return "customRectangle";
  }
  if (element.properties.partId) {
    return element.properties.partId;
  }
  return element.type === PanelElementType.Switch ? "customRound" : "custom";
}

/**
 * The properties of an element once a part is picked in its part select. A part brings its
 * recommended hole. A hole of its own keeps the current size, or turns a switch round (the circle
 * inside its rectangle) or rectangular (the square around its circle).
 */
export function applyPartChoice(
  element: PanelElement,
  choice: PartChoice,
): PanelElement["properties"] {
  const { properties } = element;
  if (!isCircularElementProperties(properties)) {
    if (choice === "customRectangle" || !("widthMm" in properties)) {
      return properties;
    }
    const round = {
      label: properties.label,
      diameterMm: Math.min(properties.widthMm, properties.heightMm),
    };
    return isPartId(choice)
      ? { ...round, diameterMm: getPart(choice).holeDiameterMm, partId: choice }
      : round;
  }
  if (choice === "customRectangle") {
    return {
      label: properties.label,
      widthMm: properties.diameterMm,
      heightMm: properties.diameterMm,
    };
  }
  const ownHole: CircularElementProperties = { ...properties };
  delete ownHole.partId;
  return isPartId(choice)
    ? { ...ownHole, diameterMm: getPart(choice).holeDiameterMm, partId: choice }
    : ownHole;
}

/** The properties of a slider once a part is picked: its opening and its screw holes. */
export function applySliderPart(partId: SliderPartId, label?: string): SliderElementProperties {
  const part = getSliderPart(partId);
  return {
    label,
    partId,
    widthMm: part.openingWidthMm,
    heightMm: part.openingLengthMm,
    screwHoles: true,
    screwSpacingMm: part.screwSpacingMm,
    screwDiameterMm: part.screwDiameterMm,
  };
}

// Sizes closer than this count as the same.
const SIZE_MATCH_TOLERANCE_MM = 0.001;

/** Whether a slider still has the opening and the screws of its part. */
export function matchesSliderPart(properties: SliderElementProperties): boolean {
  if (!properties.partId) {
    return true;
  }
  const recommended = applySliderPart(properties.partId);
  const keys = ["widthMm", "heightMm", "screwSpacingMm", "screwDiameterMm"] as const;
  return keys.every(
    (key) => Math.abs(properties[key] - recommended[key]) <= SIZE_MATCH_TOLERANCE_MM,
  );
}

interface FrontOutlineBase {
  elementId: string;
  center: Vector2;
  /** A knob, cap, nut or washer goes further than the hole. */
  hasHardware: boolean;
}

/** The knob, nut or washer around a round hole, and at least the hole. */
export interface RoundFrontOutline extends FrontOutlineBase {
  kind: "round";
  diameterMm: number;
}

/** What the cap of a slider covers over its travel, and at least its opening and screws. */
export interface BoxFrontOutline extends FrontOutlineBase {
  kind: "box";
  widthMm: number;
  heightMm: number;
  rotationDeg: number;
}

/** What an element takes on the front of the panel. */
export type FrontOutline = RoundFrontOutline | BoxFrontOutline;

// Outlines that only touch are fine: snapping often puts them exactly side by side.
const OVERLAP_TOLERANCE_MM = 0.01;

function getSliderOutline(element: SliderElement): BoxFrontOutline {
  const { properties } = element;
  const hole = getSliderFootprintMm(properties);
  const sweep = properties.partId ? getSliderPart(properties.partId).capSweep : undefined;
  return {
    kind: "box",
    elementId: element.id,
    center: element.positionMm,
    widthMm: Math.max(hole.widthMm, sweep?.widthMm ?? 0),
    heightMm: Math.max(hole.heightMm, sweep?.lengthMm ?? 0),
    rotationDeg: element.rotationDeg ?? 0,
    hasHardware: sweep !== undefined,
  };
}

/**
 * What a jack, knob, switch, LED or slider takes on the front, from its part and its knob. Null for
 * the elements that stand for no part.
 */
export function getFrontOutline(element: PanelElement): FrontOutline | null {
  if (element.type === PanelElementType.Slider) {
    return getSliderOutline(element);
  }
  if (!hasRoundHole(element)) {
    return null;
  }
  const { diameterMm, partId } = element.properties;
  const knobId =
    element.type === PanelElementType.Potentiometer ? element.properties.knobId : undefined;
  const hardwareMm = Math.max(
    partId ? (getPart(partId).hardwareDiameterMm ?? 0) : 0,
    knobId ? getKnob(knobId).diameterMm : 0,
  );
  return {
    kind: "round",
    elementId: element.id,
    center: element.positionMm,
    diameterMm: Math.max(diameterMm, hardwareMm),
    hasHardware: hardwareMm > diameterMm,
  };
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Half of what an outline spans along a direction, given as a unit vector. */
function halfSpan(outline: FrontOutline, axis: Vector2): number {
  if (outline.kind === "round") {
    return outline.diameterMm / 2;
  }
  const angle = toRadians(outline.rotationDeg);
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  return (
    (Math.abs(axis.x * along.x + axis.y * along.y) * outline.widthMm) / 2 +
    (Math.abs(axis.y * along.x - axis.x * along.y) * outline.heightMm) / 2
  );
}

/** How deep two outlines run into each other, zero or less when they stay apart. */
function outlineOverlapMm(a: FrontOutline, b: FrontOutline): number {
  const offset = { x: b.center.x - a.center.x, y: b.center.y - a.center.y };
  const axes: Vector2[] = [];
  for (const [outline, other] of [
    [a, b],
    [b, a],
  ]) {
    if (outline.kind === "round") {
      continue;
    }
    const angle = toRadians(outline.rotationDeg);
    const right = { x: Math.cos(angle), y: Math.sin(angle) };
    const down = { x: -right.y, y: right.x };
    axes.push(right, down);
    if (other.kind === "round") {
      // The nearest corner is the last direction that can tell a circle from a box.
      const local = {
        x:
          (other.center.x - outline.center.x) * right.x +
          (other.center.y - outline.center.y) * right.y,
        y:
          (other.center.x - outline.center.x) * down.x +
          (other.center.y - outline.center.y) * down.y,
      };
      const corner = {
        x: Math.abs(local.x) - outline.widthMm / 2,
        y: Math.abs(local.y) - outline.heightMm / 2,
      };
      if (corner.x > 0 && corner.y > 0) {
        return other.diameterMm / 2 - Math.hypot(corner.x, corner.y);
      }
    }
  }
  if (!axes.length) {
    return halfSpan(a, offset) + halfSpan(b, offset) - Math.hypot(offset.x, offset.y);
  }
  return Math.min(
    ...axes.map(
      (axis) =>
        halfSpan(a, axis) + halfSpan(b, axis) - Math.abs(offset.x * axis.x + offset.y * axis.y),
    ),
  );
}

/**
 * Elements whose knob, cap, nut or washer runs into another element's, or into its hole. Two bare
 * holes are left out: overlapping holes already merge into one opening.
 */
export function findCrowdedElements(elements: PanelElement[]): Set<string> {
  const outlines = elements.flatMap((element) => getFrontOutline(element) ?? []);
  const crowded = new Set<string>();
  outlines.forEach((outline, index) => {
    for (let otherIndex = index + 1; otherIndex < outlines.length; otherIndex += 1) {
      const other = outlines[otherIndex];
      if (!outline.hasHardware && !other.hasHardware) {
        continue;
      }
      if (outlineOverlapMm(outline, other) > OVERLAP_TOLERANCE_MM) {
        crowded.add(outline.elementId);
        crowded.add(other.elementId);
      }
    }
  });
  return crowded;
}
