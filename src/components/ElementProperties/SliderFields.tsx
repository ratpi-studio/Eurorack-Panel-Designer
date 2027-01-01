import { RotateCcw } from "lucide-react";
import React from "react";

import { useI18n } from "@i18n/I18nContext";
import { formatDimensionMm } from "@lib/canvas/elementDimensions";
import { applySliderPart, matchesSliderPart } from "@lib/elementParts";
import type { SliderElementProperties } from "@lib/panelTypes";
import { SLIDER_PARTS, getSliderPart, isSliderPartId } from "@lib/parts";

import * as styles from "./ElementProperties.css";

interface SliderFieldsProps {
  properties: SliderElementProperties;
  onChange: (properties: SliderElementProperties) => void;
}

type SizeField = "widthMm" | "heightMm" | "screwSpacingMm" | "screwDiameterMm";

const CUSTOM = "custom";

/** The part of a slider, the opening of its lever and its screws. */
export function SliderFields({ properties, onChange }: SliderFieldsProps) {
  const t = useI18n();
  // What the user is typing, until the field loses focus; otherwise the slider's value shows.
  const [draft, setDraft] = React.useState<{ field: SizeField; value: string } | null>(null);
  const part = properties.partId ? getSliderPart(properties.partId) : null;

  const handlePartChange = (value: string) => {
    if (isSliderPartId(value)) {
      onChange(applySliderPart(value, properties.label));
      return;
    }
    const next = { ...properties };
    delete next.partId;
    onChange(next);
  };

  const handleSizeChange = (field: SizeField, value: string) => {
    setDraft({ field, value });
    const parsed = Number.parseFloat(value);
    if (Number.isFinite(parsed)) {
      onChange({ ...properties, [field]: Math.max(0, parsed) });
    }
  };

  const renderSize = (field: SizeField, label: string) => (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        className={styles.input}
        type="number"
        min={0}
        step={0.1}
        value={draft?.field === field ? draft.value : properties[field].toString()}
        onChange={(event) => handleSizeChange(field, event.target.value)}
        onBlur={() => setDraft(null)}
      />
    </label>
  );

  return (
    <>
      <label className={styles.fieldWide}>
        <span className={styles.label}>{t.properties.part}</span>
        <select
          className={styles.select}
          value={properties.partId ?? CUSTOM}
          onChange={(event) => handlePartChange(event.target.value)}
        >
          {SLIDER_PARTS.map((option) => (
            <option key={option.id} value={option.id}>
              {t.properties.sliderPartOptions[option.id]}
            </option>
          ))}
          <option value={CUSTOM}>{t.properties.customSlider}</option>
        </select>
      </label>
      {part ? (
        <div className={styles.partHint}>
          <span>
            {t.properties.sliderPartHint(
              formatDimensionMm(part.openingWidthMm),
              formatDimensionMm(part.openingLengthMm),
              formatDimensionMm(part.screwDiameterMm),
              formatDimensionMm(part.screwSpacingMm),
            )}
          </span>
          {!matchesSliderPart(properties) ? (
            <button
              type="button"
              className={styles.inlineButton}
              onClick={() =>
                onChange({
                  ...applySliderPart(part.id, properties.label),
                  screwHoles: properties.screwHoles,
                })
              }
            >
              <RotateCcw size={12} />
              {t.properties.useRecommendedSizes}
            </button>
          ) : null}
        </div>
      ) : null}
      {renderSize("widthMm", t.properties.openingWidth)}
      {renderSize("heightMm", t.properties.openingLength)}
      <label className={styles.checkboxRow}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={properties.screwHoles}
          onChange={(event) => onChange({ ...properties, screwHoles: event.target.checked })}
        />
        <span>{t.properties.screwHoles}</span>
      </label>
      {properties.screwHoles ? (
        <>
          {renderSize("screwSpacingMm", t.properties.screwSpacing)}
          {renderSize("screwDiameterMm", t.properties.screwDiameter)}
        </>
      ) : null}
    </>
  );
}
