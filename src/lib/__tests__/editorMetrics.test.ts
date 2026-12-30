// @vitest-environment jsdom

import * as Sentry from "@sentry/react";
import { afterEach, expect, it, vi } from "vite-plus/test";

import { filterEditorMetric, recordEditorAction, startEditorExport } from "@lib/editorMetrics";
import { PanelElementType } from "@lib/panelTypes";

afterEach(async () => {
  await Sentry.close();
  Sentry.setUser(null);
  Sentry.setAttribute("project.name", undefined);
});

it("sends action counters and export outcomes without user or project attributes", async () => {
  type Transport = ReturnType<NonNullable<Sentry.BrowserOptions["transport"]>>;
  const send = vi.fn<Transport["send"]>().mockResolvedValue({});
  Sentry.init({
    dsn: "https://test@example.invalid/1",
    tunnel: "/api/sentry-tunnel",
    environment: "metrics-test",
    defaultIntegrations: false,
    dataCollection: { userInfo: false },
    beforeSendMetric: filterEditorMetric,
    transport: () => ({ send, flush: async () => true }),
  });
  Sentry.setUser({ id: "local-browser-id" });
  Sentry.setAttribute("project.name", "Private project name");

  recordEditorAction({ action: "element.place", element_type: PanelElementType.Jack });
  const finishSvg = startEditorExport("svg");
  const finishStl = startEditorExport("stl");
  finishSvg("success");
  finishStl("failure");

  await Sentry.flush();
  const [header, items] = send.mock.calls[0]?.[0] ?? [];
  expect(header).toMatchObject({ dsn: "https://test@example.invalid/1" });
  const [itemHeader, payload] = items?.[0] ?? [];
  expect(itemHeader).toMatchObject({ type: "trace_metric" });
  expect(payload).toMatchObject({
    items: [
      {
        name: "editor.action",
        type: "counter",
        value: 1,
        attributes: {
          action: { value: "element.place" },
          element_type: { value: "jack" },
          "sentry.environment": { value: "metrics-test" },
        },
      },
      {
        name: "editor.export",
        attributes: { format: { value: "svg" }, outcome: { value: "started" } },
      },
      {
        name: "editor.export",
        attributes: { format: { value: "stl" }, outcome: { value: "started" } },
      },
      {
        name: "editor.export",
        attributes: { format: { value: "svg" }, outcome: { value: "success" } },
      },
      {
        name: "editor.export.duration",
        type: "distribution",
        unit: "millisecond",
        value: expect.any(Number),
        attributes: { format: { value: "svg" }, outcome: { value: "success" } },
      },
      {
        name: "editor.export",
        attributes: { format: { value: "stl" }, outcome: { value: "failure" } },
      },
      {
        name: "editor.export.duration",
        type: "distribution",
        unit: "millisecond",
        value: expect.any(Number),
        attributes: { format: { value: "stl" }, outcome: { value: "failure" } },
      },
    ],
  });
  expect(JSON.stringify(payload)).not.toMatch(/local-browser-id|Private project name/);
});
