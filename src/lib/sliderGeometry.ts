import type { SliderElementProperties, Vector2 } from "./panelTypes";

interface SliderScrew {
  /** Around the center of the slider, before rotation. */
  center: Vector2;
  diameterMm: number;
}

/** The screw holes of a slider, one past each end of its opening; none when it has no screws. */
export function getSliderScrews(properties: SliderElementProperties): SliderScrew[] {
  const { screwHoles, screwSpacingMm, screwDiameterMm: diameterMm } = properties;
  if (!screwHoles || diameterMm <= 0) {
    return [];
  }
  return [
    { center: { x: 0, y: -screwSpacingMm / 2 }, diameterMm },
    { center: { x: 0, y: screwSpacingMm / 2 }, diameterMm },
  ];
}

/** The box around the opening of a slider and its screw holes, before rotation. */
export function getSliderFootprintMm(properties: SliderElementProperties): {
  widthMm: number;
  heightMm: number;
} {
  const { widthMm, heightMm, screwSpacingMm, screwDiameterMm } = properties;
  return getSliderScrews(properties).length
    ? {
        widthMm: Math.max(widthMm, screwDiameterMm),
        heightMm: Math.max(heightMm, screwSpacingMm + screwDiameterMm),
      }
    : { widthMm, heightMm };
}
