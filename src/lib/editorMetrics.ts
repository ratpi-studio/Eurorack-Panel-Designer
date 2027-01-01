import * as Sentry from "@sentry/react";

import type { PanelElementType } from "./panelTypes";
import type { PatternToolKind } from "./patternTool";
import type { ExportFormat, ViewMode } from "./preferences";

type Outcome = "started" | "success" | "failure";

type EditorAction =
  | { action: "palette.select" | "element.place"; element_type: PanelElementType }
  | { action: "view.select"; view_mode: ViewMode }
  | { action: "pattern.apply"; pattern: PatternToolKind }
  | { action: "share.create" | "order.create"; outcome: Outcome }
  | {
      action:
        | "selection.align"
        | "selection.distribute"
        | "project.new"
        | "project.save"
        | "project.open"
        | "project.import"
        | "reference.import"
        | "resources.open"
        | "share.open"
        | "order.open"
        | "order.etsy";
    };

export function recordEditorAction(attributes: EditorAction): void {
  Sentry.metrics.count("editor.action", 1, { attributes });
}

/** Times the export from request through file generation and the browser download handoff. */
export function startEditorExport(format: ExportFormat | "json") {
  const startedAt = performance.now();
  Sentry.metrics.count("editor.export", 1, { attributes: { format, outcome: "started" } });

  return (outcome: Exclude<Outcome, "started">) => {
    const attributes = { format, outcome };
    Sentry.metrics.count("editor.export", 1, { attributes });
    Sentry.metrics.distribution("editor.export.duration", performance.now() - startedAt, {
      unit: "millisecond",
      attributes,
    });
  };
}

const METRIC_ATTRIBUTES = new Set([
  "action",
  "element_type",
  "view_mode",
  "pattern",
  "format",
  "outcome",
  "sentry.environment",
  "sentry.release",
  "sentry.sdk.name",
  "sentry.sdk.version",
]);

/** Removes attributes added by the SDK, such as the pseudonymous ID used in error reports. */
export const filterEditorMetric: NonNullable<Sentry.BrowserOptions["beforeSendMetric"]> = (
  metric,
) => {
  if (!metric.name.startsWith("editor.")) {
    return metric;
  }
  return {
    ...metric,
    attributes: Object.fromEntries(
      Object.entries(metric.attributes ?? {}).filter(([key]) => METRIC_ATTRIBUTES.has(key)),
    ),
  };
};
