import React from "react";

import { useI18n } from "@i18n/I18nContext";
import { OPEN_PANEL_PARAMS, createBlankPanelModel, readOpenPanel } from "@lib/blankPanel";
import { type MountingHole, type PanelModel } from "@lib/panelTypes";
import { buildPanelPngDataUrl } from "@lib/canvas/exportPng";
import { getElementTypeLabels } from "@lib/componentList";
import { collectTextFontIds, hasDesignElements } from "@lib/designLayer";
import { recordEditorAction, startEditorExport } from "@lib/editorMetrics";
import {
  DEFAULT_EXPORT_FORMAT,
  getPreferredExportFormat,
  setPreferredExportFormat,
  type ExportFormat,
} from "@lib/preferences";
import {
  deleteProject,
  listProjects,
  loadProject,
  saveProject,
  type StoredProject,
} from "@lib/storage";
import { reportError } from "@lib/monitoring";
import { withoutHiddenElements } from "@lib/elementVisibility";
import { deserializePanelModel, serializePanelModel } from "@lib/serialization";
import { OPEN_DESIGN_PARAM, fetchSharedDesign, readOpenDesignParam } from "@lib/share";
import { loadTextFonts } from "@lib/text/textFontLoader";
import { usePanelStore } from "@store/panelStore";

interface UseProjectsArgs {
  mountingHoles: MountingHole[];
  resetView: () => void;
  clearHistory: () => void;
}

type StatusVariant = "success" | "error" | "info";

interface StatusMessage {
  message: string;
  variant: StatusVariant;
}

interface UseProjectsResult {
  projectName: string;
  setProjectName: React.Dispatch<React.SetStateAction<string>>;
  projects: StoredProject[];
  activeProjectName: string | null;
  hasUnsavedChanges: boolean;
  selectedSavedName: string;
  setSelectedSavedName: React.Dispatch<React.SetStateAction<string>>;
  statusMessage: StatusMessage | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  handleSaveProject: () => void;
  handleLoadProject: (name: string) => void;
  handleDeleteProject: (name: string) => void;
  handleUndoDeleteProject: () => boolean;
  handleExportJson: () => void;
  handleImportJson: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleExportPng: () => void;
  handleExportSvg: () => void;
  handleExportKicadSvg: () => void;
  handleExportKicadPcb: () => void;
  handleExportStl: (thicknessMm: number, fileName?: string) => void;
  handleExportDxf: () => void;
  handleExportDrillingTable: () => void;
  exportFormat: ExportFormat;
  setExportFormat: (format: ExportFormat) => void;
  handleReset: () => void;
}

function downloadFile(
  contents: string,
  mimeType: string,
  projectName: string,
  suffix: string,
): void {
  const url = URL.createObjectURL(new Blob([contents], { type: mimeType }));
  const link = document.createElement("a");
  const baseName = (projectName || "panel").trim().replace(/\s+/g, "-");
  link.download = `${baseName || "panel"}${suffix}`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}

/** The texts and patterns of a design as silkscreen; loads the STL code only when there are some. */
async function traceSilkscreen(model: PanelModel, mountingHoles: MountingHole[]) {
  if (!hasDesignElements(model.elements)) {
    return { polygons: [], warnings: [] };
  }
  const [{ buildDesignSilkscreen }] = await Promise.all([
    import("@lib/exportStl"),
    loadTextFonts(collectTextFontIds(model.elements)),
  ]);
  return buildDesignSilkscreen(model, mountingHoles);
}

export function useProjects({
  mountingHoles,
  resetView,
  clearHistory,
}: UseProjectsArgs): UseProjectsResult {
  const t = useI18n();
  const panelModel = usePanelStore((state) => state.model);
  // Exports leave hidden elements out; saving and the JSON export keep them.
  const outputModel = React.useMemo(() => withoutHiddenElements(panelModel), [panelModel]);
  const setModel = usePanelStore((state) => state.setModel);
  const setPlacementType = usePanelStore((state) => state.setPlacementType);
  const clearSelection = usePanelStore((state) => state.clearSelection);

  const [projectName, setProjectName] = React.useState(t.projects.defaultName);
  const [projects, setProjects] = React.useState<StoredProject[]>([]);
  const [activeProjectName, setActiveProjectName] = React.useState<string | null>(null);
  const [selectedSavedName, setSelectedSavedName] = React.useState<string>("");
  const [statusMessage, setStatusMessage] = React.useState<StatusMessage | null>(null);
  const [lastDeletedProject, setLastDeletedProject] = React.useState<StoredProject | null>(null);
  const [lastSavedSnapshot, setLastSavedSnapshot] = React.useState<string | null>(null);
  const [lastSavedName, setLastSavedName] = React.useState<string>(t.projects.defaultName);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [exportFormat, setExportFormatState] = React.useState<ExportFormat>(() => {
    const stored = getPreferredExportFormat();
    return stored ?? DEFAULT_EXPORT_FORMAT;
  });

  const refreshProjects = React.useCallback(() => {
    setProjects(listProjects());
  }, []);

  React.useEffect(() => {
    refreshProjects();
  }, [refreshProjects]);

  const serializedModel = React.useMemo(() => serializePanelModel(panelModel), [panelModel]);

  const hasUnsavedChanges = React.useMemo(() => {
    if (!lastSavedSnapshot) {
      return true;
    }
    const trimmedName = projectName.trim() || t.projects.defaultName;
    const savedName = (lastSavedName || t.projects.defaultName).trim();
    return serializedModel !== lastSavedSnapshot || trimmedName !== savedName;
  }, [lastSavedName, lastSavedSnapshot, projectName, serializedModel, t.projects.defaultName]);

  const markSavedState = React.useCallback((name: string, snapshot: string) => {
    setLastSavedSnapshot(snapshot);
    setLastSavedName(name);
  }, []);

  const setStatus = React.useCallback((message: string, variant: StatusVariant) => {
    setStatusMessage({ message, variant });
  }, []);

  const renderPanelPng = React.useCallback(
    () => buildPanelPngDataUrl(outputModel, mountingHoles),
    [mountingHoles, outputModel],
  );

  const trySaveProject = React.useCallback(
    (name: string, model: PanelModel): StoredProject[] | null => {
      try {
        return saveProject(name, model);
      } catch (error) {
        // Usually QuotaExceededError: saved projects share browser storage with the autosave.
        reportError(error, "save-project");
        setStatus(t.projects.messages.saveError(name), "error");
        return null;
      }
    },
    [setStatus, t.projects.messages],
  );

  const handleSaveProject = React.useCallback(() => {
    const trimmedName = projectName.trim() || t.projects.defaultName;
    const saved = trySaveProject(trimmedName, panelModel);
    if (!saved) {
      return;
    }
    markSavedState(trimmedName, serializedModel);
    setProjects(saved);
    setActiveProjectName(trimmedName);
    setLastDeletedProject(null);
    setSelectedSavedName(trimmedName);
    setStatus(t.projects.messages.saveSuccess(trimmedName), "success");
    recordEditorAction({ action: "project.save" });
  }, [markSavedState, panelModel, projectName, serializedModel, setStatus, t, trySaveProject]);

  const handleLoadProject = React.useCallback(
    (name: string) => {
      const model = loadProject(name);
      if (!model) {
        setStatus(t.projects.messages.loadError(name), "error");
        return;
      }
      setModel(model);
      clearHistory();
      clearSelection();
      setPlacementType(null);
      resetView();
      setActiveProjectName(name);
      setProjectName(name);
      markSavedState(name, serializePanelModel(model));
      setLastDeletedProject(null);
      setSelectedSavedName(name);
      setStatus(t.projects.messages.loadSuccess(name), "success");
      recordEditorAction({ action: "project.open" });
    },
    [
      clearHistory,
      markSavedState,
      resetView,
      setStatus,
      setModel,
      setPlacementType,
      clearSelection,
      t.projects.messages,
    ],
  );

  const handleExportJson = React.useCallback(() => {
    const finishExport = startEditorExport("json");
    try {
      const payload = serializePanelModel(panelModel);
      const blob = new Blob([payload], { type: "application/json" });
      const link = document.createElement("a");
      const baseName = (projectName || "panel").trim().replace(/\s+/g, "-");
      link.download = `${baseName || "panel"}.json`;
      const url = URL.createObjectURL(blob);
      try {
        link.href = url;
        link.click();
      } finally {
        URL.revokeObjectURL(url);
      }
      finishExport("success");
      setStatus(t.projects.messages.jsonExport, "success");
    } catch (error) {
      finishExport("failure");
      reportError(error, "export-json");
      setStatus(t.projects.messages.jsonExportError, "error");
    }
  }, [panelModel, projectName, setStatus, t.projects.messages]);

  const handleImportJson = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      file
        .text()
        .then((text) => {
          const model = deserializePanelModel(text);
          const nextName = file.name.replace(/\.json$/i, "");
          setModel(model);
          clearHistory();
          setProjectName(nextName);
          markSavedState(nextName, serializePanelModel(model));
          clearSelection();
          setPlacementType(null);
          resetView();
          setStatus(t.projects.messages.importSuccess(file.name), "success");
          recordEditorAction({ action: "project.import" });
        })
        .catch(() => {
          setStatus(t.projects.messages.importError, "error");
        })
        .finally(() => {
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        });
    },
    [
      clearHistory,
      markSavedState,
      resetView,
      setStatus,
      setModel,
      setPlacementType,
      clearSelection,
      t,
    ],
  );

  // "Open in the editor" on a shared design's page lands here with ?design=<code>. The work in
  // progress is saved first, as a new project does, then the shared design replaces it. The ref
  // keeps it from opening twice, as StrictMode runs effects twice in development.
  const hasOpenedSharedDesign = React.useRef(false);
  React.useEffect(() => {
    const code = readOpenDesignParam(window.location.search);
    if (!code || hasOpenedSharedDesign.current) {
      return;
    }
    hasOpenedSharedDesign.current = true;
    const params = new URLSearchParams(window.location.search);
    params.delete(OPEN_DESIGN_PARAM);
    const search = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`,
    );
    fetchSharedDesign(code)
      .then((shared) => {
        if (usePanelStore.getState().model.elements.length > 0) {
          handleSaveProject();
        }
        const name = shared.name || t.share.untitled;
        setModel(shared.model);
        clearHistory();
        setProjectName(name);
        markSavedState(name, serializePanelModel(shared.model));
        clearSelection();
        setPlacementType(null);
        resetView();
        setStatus(t.share.opened(name), "success");
      })
      .catch((error: unknown) => {
        reportError(error, "share-open");
        setStatus(t.share.openError, "error");
      });
  }, [
    clearHistory,
    clearSelection,
    handleSaveProject,
    markSavedState,
    resetView,
    setModel,
    setPlacementType,
    setStatus,
    t.share,
  ]);

  const handleExportPng = React.useCallback(() => {
    const finishExport = startEditorExport("png");
    renderPanelPng()
      .then((url) => {
        if (!url) {
          finishExport("failure");
          setStatus(t.projects.messages.pngError, "error");
          return;
        }
        const link = document.createElement("a");
        const baseName = (projectName || "panel").trim().replace(/\s+/g, "-");
        link.download = `${baseName || "panel"}.png`;
        link.href = url;
        link.click();
        finishExport("success");
        setStatus(t.projects.messages.pngSuccess, "success");
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-png");
        setStatus(t.projects.messages.pngError, "error");
      });
  }, [renderPanelPng, projectName, setStatus, t.projects.messages]);

  // The SVG and KiCad builders merge overlapping cut-outs with polygon-clipping, which stays out of
  // the startup bundle: they load on demand, like the STL one. Texts need their fonts loaded to be
  // turned into outlines.
  const handleExportSvg = React.useCallback(() => {
    const finishExport = startEditorExport("svg");
    Promise.all([import("@lib/exportSvg"), loadTextFonts(collectTextFontIds(outputModel.elements))])
      .then(([{ buildPanelSvg }]) => {
        const svg = buildPanelSvg(outputModel, mountingHoles, {
          stroke: "#f5f3f0",
          panelStroke: "#f5f3f0",
          background: null,
          strokeWidth: 0.8,
        });
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const baseName = (projectName || "panel").trim().replace(/\s+/g, "-");
        link.download = `${baseName || "panel"}.svg`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        finishExport("success");
        setStatus(t.projects.messages.svgExport, "success");
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-svg");
        setStatus(t.projects.messages.svgError, "error");
      });
  }, [mountingHoles, outputModel, projectName, setStatus, t.projects.messages]);

  const handleExportKicadSvg = React.useCallback(() => {
    const finishExport = startEditorExport("kicadSvg");
    import("@lib/exportKicad")
      .then(({ buildKicadEdgeCutsSvg }) => {
        const svg = buildKicadEdgeCutsSvg(outputModel, mountingHoles);
        const blob = new Blob([svg], { type: "image/svg+xml" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        const baseName = (projectName || "panel").trim().replace(/\s+/g, "-");
        link.download = `${baseName || "panel"}-edge-cuts.svg`;
        link.href = url;
        link.click();
        URL.revokeObjectURL(url);
        finishExport("success");
        setStatus(t.projects.messages.kicadSvgExport, "success");
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-kicad");
        setStatus(t.projects.messages.kicadError, "error");
      });
  }, [mountingHoles, outputModel, projectName, setStatus, t.projects.messages]);

  const handleExportKicadPcb = React.useCallback(() => {
    const finishExport = startEditorExport("kicadPcb");
    Promise.all([import("@lib/exportKicad"), traceSilkscreen(outputModel, mountingHoles)])
      .then(([{ buildKicadPcbFile }, silkscreen]) => {
        const pcb = buildKicadPcbFile(outputModel, mountingHoles, silkscreen.polygons);
        downloadFile(pcb, "text/plain", projectName, ".kicad_pcb");
        finishExport("success");
        setStatus(
          silkscreen.warnings.length
            ? t.projects.messages.kicadPcbExportWithWarnings(silkscreen.warnings.length)
            : t.projects.messages.kicadPcbExport,
          "success",
        );
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-kicad");
        setStatus(t.projects.messages.kicadError, "error");
      });
  }, [mountingHoles, outputModel, projectName, setStatus, t.projects.messages]);

  const handleExportDxf = React.useCallback(() => {
    const finishExport = startEditorExport("dxf");
    import("@lib/exportDxf")
      .then(({ buildPanelDxf }) => {
        const dxf = buildPanelDxf(outputModel, mountingHoles);
        downloadFile(dxf, "image/vnd.dxf", projectName, ".dxf");
        finishExport("success");
        setStatus(t.projects.messages.dxfExport, "success");
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-dxf");
        setStatus(t.projects.messages.dxfError, "error");
      });
  }, [mountingHoles, outputModel, projectName, setStatus, t.projects.messages]);

  const handleExportDrillingTable = React.useCallback(() => {
    const finishExport = startEditorExport("drillingTable");
    import("@lib/drillingTable")
      .then(({ buildDrillingTableCsv }) => {
        // The whole design: hidden elements stay out of the table, but count in the names.
        const csv = buildDrillingTableCsv(panelModel, {
          types: getElementTypeLabels(t.palette.items),
          mountingHole: t.projects.drillingTableMountingHole,
        });
        downloadFile(csv, "text/csv", projectName, "-drilling.csv");
        finishExport("success");
        setStatus(t.projects.messages.drillingTableExport, "success");
      })
      .catch((error) => {
        finishExport("failure");
        reportError(error, "export-drilling-table");
        setStatus(t.projects.messages.drillingTableError, "error");
      });
  }, [panelModel, projectName, setStatus, t]);

  const handleExportStl = React.useCallback(
    (thicknessMm: number, fileName?: string) => {
      if (!Number.isFinite(thicknessMm) || thicknessMm <= 0) {
        return;
      }

      const finishExport = startEditorExport("stl");
      Promise.all([
        import("@lib/exportStl"),
        loadTextFonts(collectTextFontIds(outputModel.elements)),
      ])
        .then(([{ buildPanelStlWithWarnings }]) => {
          const { stl, warnings } = buildPanelStlWithWarnings(outputModel, mountingHoles, {
            thicknessMm,
          });
          const blob = new Blob([stl], { type: "model/stl" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          const baseNameInput = (fileName || projectName || "panel").trim();
          const baseName = baseNameInput
            .replace(/\.stl$/i, "")
            .replace(/[<>:"/\\|?*]|\p{Cc}/gu, "")
            .trim()
            .replace(/\s+/g, "-");
          link.download = `${baseName || "panel"}.stl`;
          link.href = url;
          link.click();
          URL.revokeObjectURL(url);
          finishExport("success");
          setStatus(
            warnings.length
              ? t.projects.messages.stlExportWithWarnings(warnings.length)
              : t.projects.messages.stlExport,
            "success",
          );
        })
        .catch((error) => {
          finishExport("failure");
          console.error("Failed to export STL", error);
          reportError(error, "export-stl");
          setStatus(t.projects.messages.stlError, "error");
        });
    },
    [mountingHoles, outputModel, projectName, setStatus, t.projects.messages],
  );

  const setExportFormat = React.useCallback((format: ExportFormat) => {
    setExportFormatState(format);
    setPreferredExportFormat(format);
  }, []);

  const handleDeleteProject = React.useCallback(
    (name: string) => {
      const match = projects.find((project) => project.name.toLowerCase() === name.toLowerCase());
      setLastDeletedProject(match ?? null);
      const next = deleteProject(name);
      setProjects(next);
      if (activeProjectName && activeProjectName.toLowerCase() === name.toLowerCase()) {
        setActiveProjectName(null);
      }
      if (selectedSavedName && selectedSavedName.toLowerCase() === name.toLowerCase()) {
        setSelectedSavedName("");
      }
      setStatus(t.projects.messages.deleteSuccess(name), "success");
    },
    [activeProjectName, projects, selectedSavedName, setStatus, t.projects.messages],
  );

  const handleUndoDeleteProject = React.useCallback(() => {
    if (!lastDeletedProject) {
      return false;
    }
    const restoredModel = deserializePanelModel(lastDeletedProject.payload);
    const restoredSnapshot = serializePanelModel(restoredModel);
    const saved = trySaveProject(lastDeletedProject.name, restoredModel);
    if (!saved) {
      return false;
    }
    markSavedState(lastDeletedProject.name, restoredSnapshot);
    setProjects(saved);
    setLastDeletedProject(null);
    setSelectedSavedName(lastDeletedProject.name);
    setStatus(t.projects.messages.deleteUndoSuccess(lastDeletedProject.name), "success");
    return true;
  }, [lastDeletedProject, markSavedState, setStatus, t.projects.messages, trySaveProject]);

  /** Replaces the design with a blank panel, as an untitled project. */
  const startBlankPanel = React.useCallback(
    (blankModel: PanelModel, message: string) => {
      setModel(blankModel);
      clearHistory();
      setPlacementType(null);
      clearSelection();
      setProjectName(t.projects.defaultName);
      markSavedState(t.projects.defaultName, serializePanelModel(blankModel));
      setLastDeletedProject(null);
      setStatus(message, "info");
      resetView();
    },
    [
      clearHistory,
      markSavedState,
      setStatus,
      resetView,
      setModel,
      setPlacementType,
      clearSelection,
      t.projects.defaultName,
    ],
  );

  const handleReset = React.useCallback(() => {
    startBlankPanel(createBlankPanelModel(), t.projects.messages.reset);
  }, [startBlankPanel, t.projects.messages.reset]);

  // "Open in the editor" on a panel template lands here with ?hp=<width>, and a format for the 1U
  // and Kosmo ones. The work in progress is saved first, as a new project does, then that blank
  // panel replaces it. A shared design asked for in the same address wins: the effect above has
  // already taken it.
  const hasOpenedPanel = React.useRef(false);
  React.useEffect(() => {
    const blankModel = readOpenPanel(window.location.search);
    if (blankModel === null || hasOpenedPanel.current) {
      return;
    }
    hasOpenedPanel.current = true;
    const params = new URLSearchParams(window.location.search);
    OPEN_PANEL_PARAMS.forEach((name) => params.delete(name));
    const search = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${search ? `?${search}` : ""}${window.location.hash}`,
    );
    if (hasOpenedSharedDesign.current) {
      return;
    }
    if (usePanelStore.getState().model.elements.length > 0) {
      handleSaveProject();
    }
    const { widthHp, widthMm } = blankModel.dimensions;
    const size = blankModel.format.system === "kosmo" ? `${widthMm} mm` : `${widthHp} HP`;
    startBlankPanel(blankModel, t.projects.messages.openedPanel(size));
  }, [handleSaveProject, startBlankPanel, t.projects.messages]);

  return {
    projectName,
    setProjectName,
    projects,
    activeProjectName,
    hasUnsavedChanges,
    selectedSavedName,
    setSelectedSavedName,
    statusMessage,
    fileInputRef,
    handleSaveProject,
    handleLoadProject,
    handleDeleteProject,
    handleUndoDeleteProject,
    handleExportJson,
    handleImportJson,
    handleExportPng,
    handleExportSvg,
    handleExportKicadSvg,
    handleExportKicadPcb,
    handleExportStl,
    handleExportDxf,
    handleExportDrillingTable,
    exportFormat,
    setExportFormat,
    handleReset,
  };
}
