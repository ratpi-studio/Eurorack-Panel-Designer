import {
  Check,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Download,
  ExternalLink,
  Keyboard,
  PanelLeft,
  PanelRight,
  Redo2,
  Scan,
  Scissors,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import React from "react";

import { IconButton } from "@components/IconButton/IconButton";
import { PanelCanvas } from "@components/PanelCanvas/PanelCanvas";
import type { CanvasContextMenuRequest } from "@components/PanelCanvas/useCanvasPointer";
import { LeftPanel } from "@components/PanelDesigner/LeftPanel";
import { PanelHeader } from "@components/PanelDesigner/PanelHeader";
import { RightPanel } from "@components/PanelDesigner/RightPanel";
import { ViewModeSwitch } from "@components/PanelDesigner/ViewModeSwitch";
import { OrderDialog } from "@components/OrderDialog/OrderDialog";
import { ReferenceCalibrationBar } from "@components/ReferenceCalibrationBar/ReferenceCalibrationBar";
import { ShareDialog } from "@components/ShareDialog/ShareDialog";
import { SphereLoader } from "@components/SphereLoader/SphereLoader";
import { SvgArtworkModal } from "@components/SvgArtworkModal/SvgArtworkModal";
import { useResponsivePanels } from "@components/PanelDesigner/useResponsivePanels";
import {
  hasCopiedElements,
  useElementClipboard,
} from "@components/PanelDesigner/useElementClipboard";
import { usePatternCommand } from "@components/PanelDesigner/usePatternCommand";
import {
  CanvasContextMenu,
  type ContextMenuItem,
} from "@components/CanvasContextMenu/CanvasContextMenu";
import { PATTERN_TOOL_ICONS } from "@components/SelectionTools/SelectionTools";
import { useRightPanelTab } from "@components/PanelDesigner/useRightPanelTab";
import { useViewMode } from "@components/PanelDesigner/useViewMode";
import { useI18n } from "@i18n/I18nContext";
import { createPanelElement } from "@lib/elements";
import { generateMountingHoles } from "@lib/mountingHoles";
import {
  PanelElementType,
  withElementProperties,
  type DesignReliefConfig,
  type ElementMountingHoleConfig,
  type PanelElement,
  type MountingHole,
  type MountingHoleConfig,
  type PanelDimensions,
  type Vector2,
} from "@lib/panelTypes";
import {
  alignElements,
  distributeElements,
  nudgeElements,
  type DistributionAxis,
  type ElementAlignment,
} from "@lib/elementAlignment";
import { getVisibleElements, isElementInteractive } from "@lib/elementVisibility";
import { recordEditorAction } from "@lib/editorMetrics";
import { isOrderingEnabled } from "@lib/order";
import type { PanelFormat, PanelSystem } from "@lib/panelFormat";
import { setPanelFormat, setPanelHeightMm, setPanelWidthHp, setPanelWidthMm } from "@lib/panelSize";

import { changelogEntries } from "@lib/changelog";
import { computeElementMountingHoles } from "@lib/elementMountingHoles";
import {
  calibrateReferenceImage,
  getCalibrationDistanceMm,
  MIN_REFERENCE_CALIBRATION_DISTANCE_MM,
  shrinkReferenceImage,
  type ReferenceImage,
} from "@lib/referenceImage";
import { computeClearanceLines, applyClearanceLinePosition } from "@lib/clearance";
import { getCircularDiameterMm } from "@lib/patternTool";
import { type ExportFormat } from "@lib/preferences";
import { usePanelStore } from "@store/panelStore";
import { usePanelHistory } from "@store/usePanelHistory";
import { useProjects } from "@store/useProjects";
import toast from "react-hot-toast";
import * as styles from "./PanelDesigner.css";

const DEFAULT_ZOOM = 1;
const DEFAULT_PAN: Vector2 = { x: 0, y: 0 };
const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4;
// How far an arrow key moves the selection, and with Shift, which turns snapping off elsewhere.
const NUDGE_MM = 1;
const FINE_NUDGE_MM = 0.1;
const NUDGE_DIRECTIONS: Partial<Record<string, Vector2>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const CHANGELOG_URL =
  "https://github.com/ratpi-studio/Eurorack-Panel-Designer/blob/master/CHANGELOG.md";
const LazyPanel3DView = React.lazy(() =>
  import("@components/Panel3DView/Panel3DView").then((module) => ({
    default: module.Panel3DView,
  })),
);

function computeMountingHoles(
  dimensions: PanelDimensions,
  config: MountingHoleConfig,
  system: PanelSystem,
): MountingHole[] {
  return generateMountingHoles({
    widthHp: dimensions.widthHp,
    widthMm: dimensions.widthMm,
    heightMm: dimensions.heightMm,
    config,
    system,
  });
}

export function PanelDesigner() {
  const t = useI18n();
  const panelModel = usePanelStore((state) => state.model);
  const placementType = usePanelStore((state) => state.placementType);
  const setPlacementType = usePanelStore((state) => state.setPlacementType);
  const selectedElementId = usePanelStore((state) => state.selectedElementId);
  const setSelectedElementId = usePanelStore((state) => state.setSelectedElement);
  const selectedElementIds = usePanelStore((state) => state.selectedElementIds);
  const setSelectedElementIds = usePanelStore((state) => state.setSelectedElementIds);
  const addSelectedElements = usePanelStore((state) => state.addSelectedElements);
  const toggleElementSelection = usePanelStore((state) => state.toggleElementSelection);
  const clearElementSelection = usePanelStore((state) => state.clearSelection);
  const draftProperties = usePanelStore((state) => state.draftProperties);
  const setDraftProperties = usePanelStore((state) => state.setDraftProperties);
  const referenceImage = usePanelStore((state) => state.referenceImage);
  const referenceImageSelected = usePanelStore((state) => state.referenceImageSelected);
  const setReferenceImage = usePanelStore((state) => state.setReferenceImage);
  const updateReferenceImage = usePanelStore((state) => state.updateReferenceImage);
  const selectReferenceImage = usePanelStore((state) => state.selectReferenceImage);
  const [zoom, setZoom] = React.useState(DEFAULT_ZOOM);
  const [pan, setPan] = React.useState<Vector2>({ ...DEFAULT_PAN });
  // Bumped by "Reset view" so the 3D view frames the panel again too.
  const [viewResetKey, setViewResetKey] = React.useState(0);
  const [viewMode, setViewMode] = useViewMode();
  const { tab: rightPanelTab, setTab: setRightPanelTab, revealProperties } = useRightPanelTab();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = React.useState(false);
  const [isStlModalOpen, setIsStlModalOpen] = React.useState(false);
  const [isSvgArtworkModalOpen, setIsSvgArtworkModalOpen] = React.useState(false);
  const [isChangelogOpen, setIsChangelogOpen] = React.useState(false);
  const [isOrderDialogOpen, setIsOrderDialogOpen] = React.useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = React.useState(false);
  const [confirmDialog, setConfirmDialog] = React.useState<{
    message: string;
    onConfirm: () => void;
  } | null>(null);
  const [stlFileNameInput, setStlFileNameInput] = React.useState("");
  const [stlThicknessInput, setStlThicknessInput] = React.useState("2");
  const { isCompact, showLeftPanel, showRightPanel, setShowLeftPanel, setShowRightPanel } =
    useResponsivePanels();
  const [mountingHolesSelected, setMountingHolesSelected] = React.useState(false);
  const previewThickness = React.useMemo(() => {
    const parsed = Number.parseFloat(stlThicknessInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 2;
    }
    return parsed;
  }, [stlThicknessInput]);

  const handleClearMountingHoleSelection = React.useCallback(() => {
    setMountingHolesSelected(false);
  }, []);

  const handleClearReferenceSelection = React.useCallback(() => {
    selectReferenceImage(false);
  }, [selectReferenceImage]);

  const clearSelection = React.useCallback(() => {
    clearElementSelection();
    handleClearMountingHoleSelection();
    handleClearReferenceSelection();
  }, [clearElementSelection, handleClearMountingHoleSelection, handleClearReferenceSelection]);

  const handleSelectMountingHoles = React.useCallback(() => {
    clearElementSelection();
    setPlacementType(null);
    setMountingHolesSelected(true);
    selectReferenceImage(false);
  }, [clearElementSelection, selectReferenceImage, setPlacementType]);

  const handleSelectReferenceImage = React.useCallback(() => {
    clearElementSelection();
    setPlacementType(null);
    setMountingHolesSelected(false);
    selectReferenceImage(true);
  }, [clearElementSelection, selectReferenceImage, setPlacementType]);

  const {
    clearHistory,
    updateModel,
    undo,
    redo,
    canUndo,
    canRedo,
    beginMove,
    endMove,
    addElement,
    addPanelElement,
    moveElement,
    moveElements,
    updateElement,
    updateElementProperties,
    removeElement,
    removeElements,
  } = usePanelHistory();

  const { canPaste, copySelection, cutSelection, paste, duplicateSelection } = useElementClipboard({
    panelModel,
    selectedElementIds,
    updateModel,
    removeElements,
  });

  const patternCommand = usePatternCommand({ panelModel, selectedElementIds, updateModel });
  const { tool: patternTool, cancel: cancelPattern, apply: applyPattern } = patternCommand;
  // Placing an element from the palette ends the command (reset during render, not in an effect).
  if (patternTool && placementType) {
    cancelPattern();
  }
  const startPattern = patternCommand.start;
  const handleStartPattern = React.useCallback(
    (kind: Parameters<typeof startPattern>[0]) => {
      setPlacementType(null);
      startPattern(kind);
      setRightPanelTab("properties");
      if (isCompact) {
        setShowRightPanel(true);
      }
    },
    [isCompact, setPlacementType, setRightPanelTab, setShowRightPanel, startPattern],
  );
  const circularDiameterMm = React.useMemo(() => {
    if (patternTool?.kind !== "circular") {
      return null;
    }
    const ids = new Set(selectedElementIds);
    return getCircularDiameterMm(
      panelModel.elements.filter((element) => ids.has(element.id)),
      patternTool,
    );
  }, [panelModel.elements, patternTool, selectedElementIds]);

  // Hidden and locked elements stay put, as when the selection is dragged on the canvas.
  const movableSelection = React.useMemo(() => {
    const ids = new Set(selectedElementIds);
    return panelModel.elements.filter(
      (element) => ids.has(element.id) && isElementInteractive(element),
    );
  }, [panelModel.elements, selectedElementIds]);

  const handleAlignSelection = React.useCallback(
    (alignment: ElementAlignment) => {
      // A single element has nothing to line up with but the panel.
      const { widthMm, heightMm } = panelModel.dimensions;
      const frame =
        movableSelection.length === 1
          ? { minX: 0, maxX: widthMm, minY: 0, maxY: heightMm }
          : undefined;
      beginMove();
      moveElements(alignElements(movableSelection, alignment, frame));
      endMove();
      recordEditorAction({ action: "selection.align" });
    },
    [beginMove, endMove, movableSelection, moveElements, panelModel.dimensions],
  );

  const handleDistributeSelection = React.useCallback(
    (axis: DistributionAxis) => {
      beginMove();
      moveElements(distributeElements(movableSelection, axis));
      endMove();
      recordEditorAction({ action: "selection.distribute" });
    },
    [beginMove, endMove, movableSelection, moveElements],
  );

  const [showShortcuts, setShowShortcuts] = React.useState(false);
  const [contextMenu, setContextMenu] = React.useState<{ x: number; y: number } | null>(null);
  const closeContextMenu = React.useCallback(() => setContextMenu(null), []);

  const handleCopySelection = React.useCallback(() => {
    if (copySelection()) {
      toast(t.selectionTools.copied(selectedElementIds.length), { id: "selection-copied" });
    }
  }, [copySelection, selectedElementIds.length, t.selectionTools]);

  const panelSystem = panelModel.format.system;
  const mountingHoles = React.useMemo(
    () => computeMountingHoles(panelModel.dimensions, panelModel.mountingHoleConfig, panelSystem),
    [panelModel.dimensions, panelModel.mountingHoleConfig, panelSystem],
  );

  // Hidden elements stay in the design, but out of the canvas, the 3D view, exports and orders.
  const visibleElements = React.useMemo(
    () => getVisibleElements(panelModel.elements),
    [panelModel.elements],
  );
  const outputModel = React.useMemo(
    () =>
      visibleElements === panelModel.elements
        ? panelModel
        : { ...panelModel, elements: visibleElements },
    [panelModel, visibleElements],
  );

  const elementMountingHoles = React.useMemo(
    () => computeElementMountingHoles(visibleElements, panelModel.elementHoleConfig),
    [visibleElements, panelModel.elementHoleConfig],
  );

  const clearanceLines = React.useMemo(
    () => computeClearanceLines(panelModel.clearance, panelModel.dimensions.heightMm),
    [panelModel.clearance, panelModel.dimensions.heightMm],
  );

  const handleSetFormat = React.useCallback(
    (format: PanelFormat) => {
      updateModel((prev) => setPanelFormat(prev, format));
      clearSelection();
    },
    [clearSelection, updateModel],
  );

  const handleSetWidthFromMm = React.useCallback(
    (widthMm: number) => {
      updateModel((prev) => setPanelWidthMm(prev, widthMm));
      clearSelection();
    },
    [clearSelection, updateModel],
  );

  const handleSetWidthFromHp = React.useCallback(
    (widthHp: number) => {
      updateModel((prev) => setPanelWidthHp(prev, widthHp));
      clearSelection();
    },
    [clearSelection, updateModel],
  );

  const handleSetHeightMm = React.useCallback(
    (heightMm: number) => {
      updateModel((prev) => setPanelHeightMm(prev, heightMm));
      clearSelection();
    },
    [clearSelection, updateModel],
  );

  const resetView = React.useCallback(() => {
    setZoom(DEFAULT_ZOOM);
    setPan({ ...DEFAULT_PAN });
    setViewResetKey((key) => key + 1);
  }, []);

  const clampZoom = React.useCallback(
    (value: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)),
    [],
  );

  const handleZoomChange = React.useCallback(
    (nextZoom: number) => {
      setZoom((prev) => {
        const resolved = clampZoom(nextZoom);
        return Number.isFinite(resolved) ? resolved : prev;
      });
    },
    [clampZoom],
  );

  const handlePanChange = React.useCallback((nextPan: Vector2) => {
    setPan({
      x: Number.isFinite(nextPan.x) ? nextPan.x : 0,
      y: Number.isFinite(nextPan.y) ? nextPan.y : 0,
    });
  }, []);

  const handleDisplayOptionsChange = React.useCallback(
    (options: Partial<typeof panelModel.options>) => {
      updateModel((prev) => ({
        ...prev,
        options: {
          ...prev.options,
          ...options,
        },
      }));
    },
    [updateModel],
  );

  const handleColorsChange = React.useCallback(
    (colors: { panelColor?: string; designColor?: string }) => {
      updateModel((prev) => {
        const nextPanelColor =
          typeof colors.panelColor === "string" ? colors.panelColor : prev.panelColor;
        const nextDesignColor =
          typeof colors.designColor === "string" ? colors.designColor : prev.designColor;
        if (nextPanelColor === prev.panelColor && nextDesignColor === prev.designColor) {
          return prev;
        }
        return {
          ...prev,
          panelColor: nextPanelColor,
          designColor: nextDesignColor,
        };
      });
    },
    [updateModel],
  );

  const handleDesignReliefChange = React.useCallback(
    (relief: Partial<DesignReliefConfig>) => {
      updateModel((prev) => {
        const next = { ...prev.designRelief, ...relief };
        if (
          next.thicknessMm === prev.designRelief.thicknessMm &&
          next.penetrationMm === prev.designRelief.penetrationMm
        ) {
          return prev;
        }
        return { ...prev, designRelief: next };
      });
    },
    [updateModel],
  );

  const combinedMountingHoles = React.useMemo(
    () =>
      elementMountingHoles.length ? [...mountingHoles, ...elementMountingHoles] : mountingHoles,
    [elementMountingHoles, mountingHoles],
  );

  const {
    projectName,
    setProjectName,
    projects,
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
    handleExportStl,
    handleExportKicadSvg,
    handleExportKicadPcb,
    handleExportDxf,
    handleExportDrillingTable,
    exportFormat,
    setExportFormat,
    handleReset,
  } = useProjects({
    mountingHoles: combinedMountingHoles,
    resetView,
    clearHistory,
  });

  const projectNameBeforeEditRef = React.useRef(projectName);
  const projectNameInputRef = React.useRef<HTMLInputElement | null>(null);
  const referenceImageInputRef = React.useRef<HTMLInputElement | null>(null);
  const isClearanceDragActiveRef = React.useRef(false);
  const clearanceHistoryPushedRef = React.useRef(false);
  const [isEditingProjectName, setIsEditingProjectName] = React.useState(false);

  const resolvedProjectName = React.useMemo(() => {
    const trimmed = projectName.trim();
    return trimmed || t.projects.defaultName;
  }, [projectName, t.projects.defaultName]);

  const openStlExportModal = React.useCallback(() => {
    setStlFileNameInput((previous) => (previous.trim() ? previous : resolvedProjectName));
    setIsStlModalOpen(true);
  }, [resolvedProjectName]);

  React.useEffect(() => {
    if (!isEditingProjectName) {
      return;
    }
    const input = projectNameInputRef.current;
    if (!input) {
      return;
    }
    input.focus();
    input.select();
  }, [isEditingProjectName]);

  const handleStartEditingProjectName = React.useCallback(() => {
    projectNameBeforeEditRef.current = resolvedProjectName;
    setIsEditingProjectName(true);
  }, [resolvedProjectName]);

  const handleCommitProjectName = React.useCallback(() => {
    const trimmed = projectName.trim();
    setProjectName(trimmed || t.projects.defaultName);
    setIsEditingProjectName(false);
  }, [projectName, setProjectName, t.projects.defaultName]);

  const handleCancelProjectNameEdit = React.useCallback(() => {
    setProjectName(projectNameBeforeEditRef.current || t.projects.defaultName);
    setIsEditingProjectName(false);
  }, [setProjectName, t.projects.defaultName]);

  const handleProjectNameKeyDown = React.useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        handleCommitProjectName();
      }
      if (event.key === "Escape") {
        event.preventDefault();
        handleCancelProjectNameEdit();
      }
    },
    [handleCancelProjectNameEdit, handleCommitProjectName],
  );

  const leftVisible = !isCompact || showLeftPanel;
  const rightVisible = !isCompact || showRightPanel;
  const canvasSectionClass = isCompact ? styles.canvasSectionCompact : styles.canvasSection;

  React.useEffect(() => {
    if (!statusMessage) {
      return;
    }
    const { message, variant } = statusMessage;
    const toastId = `status-${variant}-${message}`;
    if (variant === "error") {
      toast.error(message, { id: toastId });
      return;
    }
    if (variant === "success") {
      toast.success(message, { id: toastId });
      return;
    }
    toast(message, { id: toastId });
  }, [statusMessage]);

  const handlePlaceElement = React.useCallback(
    (type: PanelElementType, positionMm: Vector2) => {
      const id = addElement(type, positionMm);
      recordEditorAction({ action: "element.place", element_type: type });
      return id;
    },
    [addElement],
  );

  const handleMoveElement = React.useCallback(
    (elementId: string, positionMm: Vector2) => {
      moveElement(elementId, positionMm);
    },
    [moveElement],
  );

  const handleUpdateElement = React.useCallback(
    (
      elementId: string,
      updater: (element: PanelElement) => PanelElement,
      options?: { skipHistory?: boolean },
    ) => {
      updateElement(elementId, updater, options);
    },
    [updateElement],
  );

  const handleUpdateProperties = React.useCallback(
    (elementId: string, properties: PanelElement["properties"]) => {
      updateElementProperties(elementId, properties);
    },
    [updateElementProperties],
  );

  const handleRemoveElement = React.useCallback(
    (elementId: string) => {
      removeElement(elementId);
    },
    [removeElement],
  );

  const handleRemoveSelection = React.useCallback(() => {
    if (!selectedElementIds.length) {
      return;
    }
    if (selectedElementIds.length === 1) {
      handleRemoveElement(selectedElementIds[0]);
      return;
    }
    removeElements(selectedElementIds);
  }, [handleRemoveElement, removeElements, selectedElementIds]);

  const handleRemoveReferenceImage = React.useCallback(() => {
    setReferenceImage(null);
    selectReferenceImage(false);
  }, [selectReferenceImage, setReferenceImage]);

  // Points picked on the canvas to calibrate the reference image, null when not calibrating.
  const [calibrationPoints, setCalibrationPoints] = React.useState<Vector2[] | null>(null);
  const isCalibrating = calibrationPoints !== null;

  const handleCancelReferenceCalibration = React.useCallback(() => {
    setCalibrationPoints(null);
  }, []);

  const handleToggleReferenceCalibration = React.useCallback(() => {
    if (isCalibrating) {
      setCalibrationPoints(null);
      return;
    }
    setPlacementType(null);
    setCalibrationPoints([]);
    // The drawer would cover the image the points are picked on.
    if (isCompact) {
      setShowRightPanel(false);
    }
  }, [isCalibrating, isCompact, setPlacementType, setShowRightPanel]);

  const handlePickCalibrationPoint = React.useCallback((pointMm: Vector2) => {
    setCalibrationPoints((current) => {
      if (!current) {
        return current;
      }
      // A third click starts a new pair, as a first point.
      if (current.length !== 1) {
        return [pointMm];
      }
      return getCalibrationDistanceMm(current[0], pointMm) < MIN_REFERENCE_CALIBRATION_DISTANCE_MM
        ? current
        : [current[0], pointMm];
    });
  }, []);

  const handleApplyReferenceCalibration = React.useCallback(
    (realDistanceMm: number) => {
      if (!referenceImage || calibrationPoints?.length !== 2) {
        return;
      }
      const calibrated = calibrateReferenceImage(
        referenceImage,
        calibrationPoints[0],
        calibrationPoints[1],
        realDistanceMm,
      );
      if (!calibrated) {
        toast.error(t.referenceImage.calibrationInvalid);
        return;
      }
      updateReferenceImage(calibrated);
      setCalibrationPoints(null);
    },
    [calibrationPoints, referenceImage, t.referenceImage.calibrationInvalid, updateReferenceImage],
  );

  // Calibration only lasts while its image is there and selected (reset during render, not in an effect).
  if (isCalibrating && (!referenceImage || !referenceImageSelected)) {
    setCalibrationPoints(null);
  }

  const isDialogOpen =
    isStlModalOpen ||
    isSvgArtworkModalOpen ||
    isChangelogOpen ||
    isOrderDialogOpen ||
    isShareDialogOpen ||
    confirmDialog !== null;

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // A dialog takes the keyboard: no shortcut may change the design behind it. The order and
      // share dialogs close themselves on Escape, the others close here.
      if (isDialogOpen) {
        if (event.key === "Escape") {
          setIsStlModalOpen(false);
          setIsSvgArtworkModalOpen(false);
          setIsChangelogOpen(false);
          setConfirmDialog(null);
        }
        return;
      }

      const target = event.target as HTMLElement | null;
      const isEditingField =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      if (event.key === "Escape") {
        if (isCalibrating) {
          setCalibrationPoints(null);
          return;
        }
        if (patternTool) {
          cancelPattern();
          return;
        }
        setPlacementType(null);
        clearSelection();
        return;
      }

      if (!isEditingField && (event.key === "Backspace" || event.key === "Delete")) {
        if (referenceImageSelected && referenceImage) {
          event.preventDefault();
          handleRemoveReferenceImage();
          return;
        }
        if (selectedElementIds.length > 0) {
          event.preventDefault();
          handleRemoveSelection();
        }
        return;
      }

      // Enter applies the running command, as OK does (inside its fields, the form submits).
      if (event.key === "Enter" && patternTool && !isEditingField) {
        const isButton = target?.tagName === "BUTTON" || target?.tagName === "SELECT";
        if (!isButton) {
          event.preventDefault();
          applyPattern();
        }
        return;
      }

      // Tabs, menus and selects keep the arrow keys for themselves.
      const direction = NUDGE_DIRECTIONS[event.key];
      if (
        direction &&
        !isEditingField &&
        target?.tagName !== "SELECT" &&
        !event.defaultPrevented &&
        !(event.metaKey || event.ctrlKey || event.altKey) &&
        !patternTool &&
        !isCalibrating
      ) {
        const stepMm = event.shiftKey ? FINE_NUDGE_MM : NUDGE_MM;
        const offsetMm = { x: direction.x * stepMm, y: direction.y * stepMm };
        if (referenceImageSelected && referenceImage) {
          event.preventDefault();
          updateReferenceImage({
            positionMm: {
              x: referenceImage.positionMm.x + offsetMm.x,
              y: referenceImage.positionMm.y + offsetMm.y,
            },
          });
        } else if (movableSelection.length > 0) {
          event.preventDefault();
          // A key held down is one step to undo.
          if (!event.repeat) {
            beginMove();
          }
          moveElements(nudgeElements(movableSelection, offsetMm));
        }
        return;
      }

      const isShortcut = (event.metaKey || event.ctrlKey) && !event.altKey;
      // Copying text selected on the page stays the browser's.
      const hasTextSelection = Boolean(window.getSelection()?.toString());
      if (isShortcut && !isEditingField && !hasTextSelection) {
        const key = event.key.toLowerCase();
        if (key === "c" && selectedElementIds.length > 0) {
          event.preventDefault();
          handleCopySelection();
          return;
        }
        if (key === "x" && selectedElementIds.length > 0) {
          event.preventDefault();
          cutSelection();
          return;
        }
        if (key === "v" && hasCopiedElements()) {
          event.preventDefault();
          setPlacementType(null);
          paste();
          return;
        }
        if (key === "d" && selectedElementIds.length > 0) {
          event.preventDefault();
          duplicateSelection();
          return;
        }
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          if (handleUndoDeleteProject()) {
            return;
          }
          undo();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown, { passive: false });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    applyPattern,
    beginMove,
    cancelPattern,
    movableSelection,
    moveElements,
    patternTool,
    updateReferenceImage,
    clearSelection,
    cutSelection,
    duplicateSelection,
    handleCopySelection,
    handleRemoveSelection,
    paste,
    handleRemoveReferenceImage,
    handleUndoDeleteProject,
    isCalibrating,
    isDialogOpen,
    referenceImage,
    referenceImageSelected,
    redo,
    selectedElementIds.length,
    setPlacementType,
    undo,
  ]);

  const handleRequestContextMenu = React.useCallback(
    ({ clientX, clientY, elementId }: CanvasContextMenuRequest) => {
      // Right-clicking an element outside the selection selects it, as in most editors.
      if (elementId && !selectedElementIds.includes(elementId)) {
        setSelectedElementId(elementId);
        revealProperties();
      }
      if (!elementId && !selectedElementIds.length && !hasCopiedElements()) {
        return;
      }
      setContextMenu({ x: clientX, y: clientY });
    },
    [revealProperties, selectedElementIds, setSelectedElementId],
  );

  const hasSelection = selectedElementIds.length > 0;
  const contextMenuGroups: ContextMenuItem[][] = [
    [
      {
        label: t.selectionTools.cut,
        icon: Scissors,
        shortcut: t.selectionTools.cutKeys,
        disabled: !hasSelection,
        onSelect: cutSelection,
      },
      {
        label: t.selectionTools.copy,
        icon: Copy,
        shortcut: t.selectionTools.copyKeys,
        disabled: !hasSelection,
        onSelect: handleCopySelection,
      },
      {
        label: t.selectionTools.paste,
        icon: ClipboardPaste,
        shortcut: t.selectionTools.pasteKeys,
        disabled: !canPaste,
        onSelect: paste,
      },
      {
        label: t.selectionTools.duplicate,
        icon: CopyPlus,
        shortcut: t.selectionTools.duplicateKeys,
        disabled: !hasSelection,
        onSelect: duplicateSelection,
      },
    ],
    hasSelection
      ? (["mirror", "rectangular", "circular"] as const).map((kind) => ({
          label: t.selectionTools[kind],
          icon: PATTERN_TOOL_ICONS[kind],
          onSelect: () => handleStartPattern(kind),
        }))
      : [],
    hasSelection
      ? [
          {
            label: t.selectionTools.delete,
            icon: Trash2,
            shortcut: t.selectionTools.deleteKeys,
            danger: true,
            onSelect: handleRemoveSelection,
          },
        ]
      : [],
  ];

  const selectedElement = React.useMemo(
    () => panelModel.elements.find((element) => element.id === selectedElementId) ?? null,
    [panelModel.elements, selectedElementId],
  );

  const draftElement = React.useMemo<PanelElement | null>(() => {
    if (!placementType) {
      return null;
    }
    const base = createPanelElement(placementType, { x: 0, y: 0 }, panelSystem);
    return {
      ...withElementProperties(base, draftProperties[placementType] ?? null),
      id: "draft",
    };
  }, [draftProperties, panelSystem, placementType]);

  const elementForProperties = selectedElement ?? draftElement;

  const handleSelectedElementHoleRotationChange = React.useCallback(
    (rotationDeg: number) => {
      const target = selectedElement;
      if (!target) {
        return;
      }
      handleUpdateElement(target.id, (element) => ({
        ...element,
        mountingHoleRotationDeg: rotationDeg,
      }));
    },
    [handleUpdateElement, selectedElement],
  );

  const handleSelectPaletteType = React.useCallback(
    (type: PanelElementType | null) => {
      clearSelection();
      setPlacementType(type);
      if (type) {
        recordEditorAction({ action: "palette.select", element_type: type });
        setRightPanelTab("properties");
      }
      // The drawer would cover the canvas the element is placed on.
      if (type && isCompact) {
        setShowLeftPanel(false);
      }
      // Elements are placed on the 2D canvas: bring it back next to the 3D view.
      if (type && viewMode === "3d") {
        setViewMode("split");
      }
    },
    [
      clearSelection,
      isCompact,
      setPlacementType,
      setRightPanelTab,
      setShowLeftPanel,
      setViewMode,
      viewMode,
    ],
  );

  const handleOpenSvgArtworkModal = React.useCallback(() => {
    recordEditorAction({ action: "palette.select", element_type: PanelElementType.SvgArtwork });
    clearSelection();
    setPlacementType(null);
    setIsSvgArtworkModalOpen(true);
  }, [clearSelection, setPlacementType]);

  const handleAddSvgArtwork = React.useCallback(
    (element: PanelElement) => {
      setPlacementType(null);
      setMountingHolesSelected(false);
      selectReferenceImage(false);
      addPanelElement(element);
      recordEditorAction({ action: "element.place", element_type: element.type });
    },
    [addPanelElement, selectReferenceImage, setPlacementType],
  );

  const handleImportReferenceImageClick = React.useCallback(() => {
    referenceImageInputRef.current?.click();
  }, []);

  const handleReferenceFileChange = React.useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }
      setPlacementType(null);
      setMountingHolesSelected(false);
      const reader = new FileReader();
      reader.onload = () => {
        const sourceDataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          // Full-size photos do not fit in browser storage, which also holds the rest of the design.
          const {
            dataUrl,
            width: pixelWidth,
            height: pixelHeight,
          } = shrinkReferenceImage(img, sourceDataUrl);
          const aspect = img.width > 0 && img.height > 0 ? img.width / img.height : 1;
          const maxWidth = panelModel.dimensions.widthMm * 0.8;
          const maxHeight = panelModel.dimensions.heightMm * 0.8;
          let widthMm = Math.min(maxWidth, Math.max(40, panelModel.dimensions.widthMm * 0.6));
          let heightMm = widthMm / aspect;
          if (heightMm > maxHeight) {
            heightMm = maxHeight;
            widthMm = heightMm * aspect;
          }
          const positionMm = {
            x: panelModel.dimensions.widthMm / 2,
            y: panelModel.dimensions.heightMm / 2,
          };
          setReferenceImage({
            dataUrl,
            positionMm,
            widthMm,
            heightMm,
            rotationDeg: 0,
            opacity: 0.35,
            naturalWidth: pixelWidth,
            naturalHeight: pixelHeight,
          });
          selectReferenceImage(true);
          recordEditorAction({ action: "reference.import" });
        };
        img.src = sourceDataUrl;
      };
      reader.readAsDataURL(file);
      event.target.value = "";
    },
    [
      panelModel.dimensions.heightMm,
      panelModel.dimensions.widthMm,
      selectReferenceImage,
      setReferenceImage,
      setPlacementType,
      setMountingHolesSelected,
    ],
  );

  const handleReferenceImageChange = React.useCallback(
    (updates: Partial<ReferenceImage>) => {
      updateReferenceImage(updates);
    },
    [updateReferenceImage],
  );

  // One entry per format: a new one cannot be left out.
  const exporters: Record<ExportFormat, { label: string; run: () => void }> = {
    svg: { label: t.projects.exportSvg, run: handleExportSvg },
    png: { label: t.projects.exportPng, run: handleExportPng },
    stl: { label: t.projects.exportStl, run: openStlExportModal },
    dxf: { label: t.projects.exportDxf, run: handleExportDxf },
    kicadSvg: { label: t.projects.exportKicadSvg, run: handleExportKicadSvg },
    kicadPcb: { label: t.projects.exportKicadPcb, run: handleExportKicadPcb },
    drillingTable: { label: t.projects.exportDrillingTable, run: handleExportDrillingTable },
  };

  const handleSelectExportFormat = (format: ExportFormat) => {
    setExportFormat(format);
    setIsExportMenuOpen(false);
    exporters[format].run();
  };

  const handleConfirmStlExport = React.useCallback(() => {
    const thickness = Number.parseFloat(stlThicknessInput);
    if (!Number.isFinite(thickness) || thickness <= 0) {
      return;
    }
    handleExportStl(thickness, stlFileNameInput);
    setIsStlModalOpen(false);
  }, [handleExportStl, stlFileNameInput, stlThicknessInput]);

  const handleCancelStlExport = React.useCallback(() => {
    setIsStlModalOpen(false);
  }, []);

  const handleMountingHoleConfigChange = React.useCallback(
    (updates: Partial<MountingHoleConfig>) => {
      updateModel((prev) => ({
        ...prev,
        mountingHoleConfig: {
          ...prev.mountingHoleConfig,
          ...updates,
        },
      }));
    },
    [updateModel],
  );

  const handleElementHoleConfigChange = React.useCallback(
    (updates: Partial<ElementMountingHoleConfig>) => {
      updateModel((prev) => ({
        ...prev,
        elementHoleConfig: {
          ...prev.elementHoleConfig,
          ...updates,
        },
      }));
    },
    [updateModel],
  );

  const handleClearanceLineChange = React.useCallback(
    (line: "top" | "bottom", positionMm: number) => {
      updateModel(
        (prev) => ({
          ...prev,
          clearance: applyClearanceLinePosition(
            prev.clearance,
            prev.dimensions.heightMm,
            line,
            positionMm,
          ),
        }),
        {
          skipHistory: isClearanceDragActiveRef.current && clearanceHistoryPushedRef.current,
        },
      );

      if (isClearanceDragActiveRef.current && !clearanceHistoryPushedRef.current) {
        clearanceHistoryPushedRef.current = true;
      }
    },
    [updateModel],
  );

  const handleClearanceDragStart = React.useCallback(() => {
    isClearanceDragActiveRef.current = true;
    clearanceHistoryPushedRef.current = false;
  }, []);

  const handleClearanceDragEnd = React.useCallback(() => {
    isClearanceDragActiveRef.current = false;
    clearanceHistoryPushedRef.current = false;
  }, []);

  const openConfirmDialog = React.useCallback((message: string, onConfirm: () => void) => {
    setConfirmDialog({ message, onConfirm });
  }, []);

  const openChangelog = React.useCallback(() => {
    setIsChangelogOpen(true);
  }, []);

  const closeChangelog = React.useCallback(() => {
    setIsChangelogOpen(false);
  }, []);

  const handleConfirmYes = React.useCallback(() => {
    if (confirmDialog) {
      confirmDialog.onConfirm();
    }
    setConfirmDialog(null);
  }, [confirmDialog]);

  const handleConfirmNo = React.useCallback(() => {
    setConfirmDialog(null);
  }, []);

  const handleNewProject = React.useCallback(() => {
    if (hasUnsavedChanges) {
      handleSaveProject();
    }
    handleReset();
    recordEditorAction({ action: "project.new" });
  }, [handleReset, handleSaveProject, hasUnsavedChanges]);

  const handleDeleteOrReset = React.useCallback(() => {
    if (selectedSavedName) {
      const name = selectedSavedName;
      openConfirmDialog(t.projects.messages.confirmDeleteSelected(name), () =>
        handleDeleteProject(name),
      );
    } else {
      openConfirmDialog(t.projects.messages.confirmReset, () => handleReset());
    }
  }, [handleDeleteProject, handleReset, openConfirmDialog, selectedSavedName, t.projects.messages]);

  const handleToggleExportMenu = React.useCallback(() => {
    setIsExportMenuOpen((open) => !open);
  }, []);

  const handleChangeElementPosition = React.useCallback(
    (positionMm: Vector2) => {
      if (!selectedElement) {
        return;
      }
      updateElement(selectedElement.id, (element) => ({
        ...element,
        positionMm,
      }));
    },
    [selectedElement, updateElement],
  );

  const handleChangeElementRotation = React.useCallback(
    (rotationDeg: number) => {
      if (!selectedElement) {
        return;
      }
      handleUpdateElement(selectedElement.id, (element) => ({
        ...element,
        rotationDeg,
      }));
    },
    [handleUpdateElement, selectedElement],
  );

  const handleChangeElementProperties = React.useCallback(
    (properties: PanelElement["properties"]) => {
      if (selectedElement) {
        handleUpdateProperties(selectedElement.id, properties);
        return;
      }
      if (placementType) {
        setDraftProperties(placementType, properties);
      }
    },
    [handleUpdateProperties, placementType, selectedElement, setDraftProperties],
  );

  const handleRemoveElementOrPlacement = React.useCallback(() => {
    if (selectedElement) {
      handleRemoveSelection();
      return;
    }
    setPlacementType(null);
  }, [handleRemoveSelection, selectedElement, setPlacementType]);

  const handleToggleElementHoleEnabled = React.useCallback(
    (enabled: boolean) => {
      if (!selectedElement) {
        return;
      }
      handleUpdateElement(selectedElement.id, (element) => ({
        ...element,
        mountingHolesEnabled: enabled,
      }));
    },
    [handleUpdateElement, selectedElement],
  );

  const projectPanelProps = {
    t,
    resolvedProjectName,
    projectName,
    isEditingProjectName,
    hasUnsavedChanges,
    projectNameInputRef,
    onProjectNameChange: (value: string) => setProjectName(value),
    onStartEditingProjectName: handleStartEditingProjectName,
    onCommitProjectName: handleCommitProjectName,
    onProjectNameKeyDown: handleProjectNameKeyDown,
    selectedSavedName,
    projects,
    onSelectSavedName: setSelectedSavedName,
    onLoadSelected: () => selectedSavedName && handleLoadProject(selectedSavedName),
    onNewProject: handleNewProject,
    onSaveProject: handleSaveProject,
    onDeleteOrReset: handleDeleteOrReset,
    onImportJsonClick: () => fileInputRef.current?.click(),
    onImportReferenceImageClick: handleImportReferenceImageClick,
    fileInputRef,
    referenceImageInputRef,
    onImportJson: handleImportJson,
    onReferenceFileChange: handleReferenceFileChange,
    exportFormat,
    exportButtonLabel: exporters[exportFormat].label,
    isExportMenuOpen,
    onToggleExportMenu: handleToggleExportMenu,
    onExportClick: exporters[exportFormat].run,
    onExportJson: handleExportJson,
    onSelectExportFormat: handleSelectExportFormat,
    onShare: () => {
      recordEditorAction({ action: "share.open" });
      setIsShareDialogOpen(true);
    },
    onOrderPrint: isOrderingEnabled()
      ? () => {
          recordEditorAction({ action: "order.open" });
          setIsOrderDialogOpen(true);
        }
      : undefined,
  };

  const handleSelectComponent = React.useCallback(
    (elementId: string, additive: boolean) => {
      setPlacementType(null);
      setMountingHolesSelected(false);
      selectReferenceImage(false);
      if (additive) {
        toggleElementSelection(elementId);
        return;
      }
      setSelectedElementIds([elementId]);
    },
    [selectReferenceImage, setPlacementType, setSelectedElementIds, toggleElementSelection],
  );

  const handleToggleComponentHidden = React.useCallback(
    (elementId: string) => {
      handleUpdateElement(elementId, (element) => ({
        ...element,
        hidden: element.hidden ? undefined : true,
      }));
    },
    [handleUpdateElement],
  );

  const handleToggleComponentLocked = React.useCallback(
    (elementId: string) => {
      handleUpdateElement(elementId, (element) => ({
        ...element,
        locked: element.locked ? undefined : true,
      }));
    },
    [handleUpdateElement],
  );

  const handleRenameComponent = React.useCallback(
    (elementId: string, name: string) => {
      handleUpdateElement(
        elementId,
        (element) =>
          ({ ...element, properties: { ...element.properties, label: name } }) as PanelElement,
      );
    },
    [handleUpdateElement],
  );

  const handleShowAllComponents = React.useCallback(() => {
    updateModel((prev) => ({
      ...prev,
      elements: prev.elements.map((element) =>
        element.hidden ? { ...element, hidden: undefined } : element,
      ),
    }));
  }, [updateModel]);

  const componentsPanelProps = {
    elements: panelModel.elements,
    selectedIds: selectedElementIds,
    onSelect: handleSelectComponent,
    onToggleHidden: handleToggleComponentHidden,
    onToggleLocked: handleToggleComponentLocked,
    onRename: handleRenameComponent,
    onRemove: handleRemoveElement,
    onShowAll: handleShowAllComponents,
  };

  const propertiesPanelProps = {
    t,
    panelModel,
    displayOptions: panelModel.options,
    mountingHolesSelected,
    referenceImage,
    referenceImageSelected,
    elementForProperties,
    selectedElement,
    selectedElementCount: selectedElementIds.length,
    selectedElementIds,
    placementType,
    snapEnabled: panelModel.options.snapToGrid,
    onDisplayOptionsChange: handleDisplayOptionsChange,
    onColorsChange: handleColorsChange,
    onDesignReliefChange: handleDesignReliefChange,
    onResetView: resetView,
    onMountingHoleConfigChange: handleMountingHoleConfigChange,
    onClearMountingHoleSelection: handleClearMountingHoleSelection,
    onReferenceImageChange: handleReferenceImageChange,
    onImportReferenceImageClick: handleImportReferenceImageClick,
    onRemoveReferenceImage: handleRemoveReferenceImage,
    isCalibratingReferenceImage: calibrationPoints !== null,
    onToggleReferenceCalibration: handleToggleReferenceCalibration,
    onChangePosition: handleChangeElementPosition,
    onChangeRotation: handleChangeElementRotation,
    onChangeProperties: handleChangeElementProperties,
    onRemove: handleRemoveElementOrPlacement,
    onChangeDraftProperties: setDraftProperties,
    onChangeElementHoleConfig: handleElementHoleConfigChange,
    onChangeElementHoleRotation: handleSelectedElementHoleRotationChange,
    onToggleElementHoleEnabled: handleToggleElementHoleEnabled,
    selectionTools: {
      canPaste,
      tool: patternTool,
      circularDiameterMm,
      problem: patternCommand.problem,
      onCopy: handleCopySelection,
      onCut: cutSelection,
      onPaste: paste,
      onDuplicate: duplicateSelection,
      movableCount: movableSelection.length,
      onAlign: handleAlignSelection,
      onDistribute: handleDistributeSelection,
      onStart: handleStartPattern,
      onChange: patternCommand.change,
      onApply: applyPattern,
      onCancel: cancelPattern,
    },
  };

  return (
    <>
      <main className={styles.page}>
        <PanelHeader
          title={t.app.title}
          copy={t.header}
          changelogLabel={t.changelog.buttonLabel}
          onOpenChangelog={openChangelog}
        />
        <section className={canvasSectionClass}>
          {leftVisible ? (
            <LeftPanel
              t={t}
              panelModel={panelModel}
              placementType={placementType}
              isCompact={isCompact}
              showPanel={showLeftPanel}
              onClose={() => setShowLeftPanel(false)}
              onChangeFormat={(format) => {
                handleSetFormat(format);
                resetView();
              }}
              onChangeWidthMm={(nextMm) => {
                handleSetWidthFromMm(nextMm);
                resetView();
              }}
              onChangeWidthHp={(nextHp) => {
                handleSetWidthFromHp(nextHp);
                resetView();
              }}
              onChangeHeightMm={(nextMm) => {
                handleSetHeightMm(nextMm);
                resetView();
              }}
              onSelectPaletteType={handleSelectPaletteType}
              onOpenSvgArtwork={handleOpenSvgArtworkModal}
            />
          ) : null}
          <div className={styles.canvasColumn}>
            <div className={styles.canvasToolbar}>
              <ViewModeSwitch t={t} value={viewMode} onChange={setViewMode} />
              <div className={styles.canvasActions}>
                <IconButton
                  label={`${t.shortcuts.undo} (${t.shortcuts.undoShortcut})`}
                  icon={Undo2}
                  variant="ghost"
                  disabled={!canUndo}
                  onClick={undo}
                />
                <IconButton
                  label={`${t.shortcuts.redo} (${t.shortcuts.redoShortcut})`}
                  icon={Redo2}
                  variant="ghost"
                  disabled={!canRedo}
                  onClick={redo}
                />
                <IconButton
                  label={t.display.reset}
                  icon={Scan}
                  variant="ghost"
                  onClick={resetView}
                />
                <span className={styles.keyboardOnly}>
                  <IconButton
                    label={t.shortcuts.title}
                    icon={Keyboard}
                    variant="ghost"
                    aria-expanded={showShortcuts}
                    aria-pressed={showShortcuts}
                    onClick={() => setShowShortcuts((shown) => !shown)}
                  />
                </span>
              </div>
              {isCompact ? (
                <div className={styles.compactToggles}>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => {
                      setShowLeftPanel((prev) => !prev);
                      setShowRightPanel(false);
                    }}
                  >
                    <PanelLeft />
                    {t.layout.showTools}
                  </button>
                  <button
                    type="button"
                    className={styles.secondaryButton}
                    onClick={() => {
                      setShowRightPanel((prev) => !prev);
                      setShowLeftPanel(false);
                    }}
                  >
                    <PanelRight />
                    {t.layout.showProperties}
                  </button>
                </div>
              ) : null}
            </div>
            <div className={viewMode === "split" ? styles.viewportSplit : styles.viewport}>
              {viewMode !== "3d" ? (
                <div className={styles.viewportPane}>
                  <PanelCanvas
                    canvasRef={canvasRef}
                    model={panelModel}
                    mountingHoles={mountingHoles}
                    elementMountingHoles={elementMountingHoles}
                    referenceImage={referenceImage}
                    referenceImageSelected={referenceImageSelected}
                    mountingHolesSelected={mountingHolesSelected}
                    zoom={zoom}
                    pan={pan}
                    zoomLimits={{ min: MIN_ZOOM, max: MAX_ZOOM }}
                    placementType={placementType}
                    onPlaceElement={handlePlaceElement}
                    onMoveElement={handleMoveElement}
                    onMoveElements={moveElements}
                    onMoveStart={beginMove}
                    onMoveEnd={endMove}
                    onUpdateElement={handleUpdateElement}
                    onZoomChange={handleZoomChange}
                    onPanChange={handlePanChange}
                    onSelectElement={(elementId) => {
                      setSelectedElementId(elementId);
                      if (elementId) {
                        revealProperties();
                      }
                    }}
                    onAddSelectedElements={(elementIds) => {
                      addSelectedElements(elementIds);
                      revealProperties();
                    }}
                    onSelectElements={(elementIds) => {
                      setSelectedElementIds(elementIds);
                      revealProperties();
                    }}
                    onToggleElementSelection={(elementId) => {
                      toggleElementSelection(elementId);
                      revealProperties();
                    }}
                    onClearSelection={clearSelection}
                    onSelectReferenceImage={() => {
                      handleSelectReferenceImage();
                      setRightPanelTab("properties");
                    }}
                    onClearReferenceSelection={handleClearReferenceSelection}
                    onUpdateReferenceImage={handleReferenceImageChange}
                    referenceCalibrationPoints={calibrationPoints}
                    onPickCalibrationPoint={handlePickCalibrationPoint}
                    onSelectMountingHoles={() => {
                      handleSelectMountingHoles();
                      setRightPanelTab("properties");
                    }}
                    onClearMountingHoleSelection={handleClearMountingHoleSelection}
                    displayOptions={panelModel.options}
                    selectedElementIds={selectedElementIds}
                    draftProperties={draftProperties}
                    clearanceLines={clearanceLines}
                    onClearanceLineChange={handleClearanceLineChange}
                    onClearanceLineDragStart={handleClearanceDragStart}
                    onClearanceLineDragEnd={handleClearanceDragEnd}
                    pattern={patternCommand.canvas}
                    onRequestContextMenu={handleRequestContextMenu}
                  />
                  {contextMenu ? (
                    <CanvasContextMenu
                      x={contextMenu.x}
                      y={contextMenu.y}
                      groups={contextMenuGroups}
                      onClose={closeContextMenu}
                    />
                  ) : null}
                  {calibrationPoints ? (
                    <ReferenceCalibrationBar
                      points={calibrationPoints}
                      onApply={handleApplyReferenceCalibration}
                      onCancel={handleCancelReferenceCalibration}
                    />
                  ) : null}
                </div>
              ) : null}
              {viewMode !== "2d" ? (
                <div className={styles.viewportPane}>
                  <React.Suspense
                    fallback={
                      <div className={styles.viewportFallback}>
                        <SphereLoader label={t.view3d.loading} />
                      </div>
                    }
                  >
                    <LazyPanel3DView
                      model={outputModel}
                      mountingHoles={combinedMountingHoles}
                      thicknessMm={previewThickness}
                      resetKey={viewResetKey}
                      showHud
                    />
                  </React.Suspense>
                </div>
              ) : null}
            </div>
            {showShortcuts ? (
              <div className={styles.shortcuts}>
                <span className={styles.key}>{t.shortcuts.shift}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.disableSnap}</span>
                <span className={styles.key}>{t.shortcuts.nudgeShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.nudge(NUDGE_MM)}</span>
                <span className={styles.key}>{t.shortcuts.fineNudgeShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.nudge(FINE_NUDGE_MM)}</span>
                <span className={styles.key}>{t.shortcuts.esc}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.cancelPlacement}</span>
                <span className={styles.key}>{t.shortcuts.deleteKey}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.deleteSelection}</span>
                <span className={styles.key}>{t.shortcuts.undoShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.undo}</span>
                <span className={styles.key}>{t.shortcuts.redoShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.redo}</span>
                <span className={styles.key}>{t.shortcuts.copyPasteShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.copyPaste}</span>
                <span className={styles.key}>{t.shortcuts.duplicateShortcut}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.duplicate}</span>
                <span className={styles.key}>{t.shortcuts.wheel}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.zoom}</span>
                <span className={styles.key}>{t.shortcuts.rightDrag}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.pan}</span>
                <span className={styles.key}>{t.shortcuts.rightClick}</span>
                <span className={styles.shortcutLabel}>{t.shortcuts.contextMenu}</span>
              </div>
            ) : null}
          </div>
          {rightVisible ? (
            <RightPanel
              isCompact={isCompact}
              showPanel={showRightPanel}
              onClose={() => setShowRightPanel(false)}
              projectPanel={projectPanelProps}
              activeTab={rightPanelTab}
              onChangeTab={setRightPanelTab}
              propertiesPanel={propertiesPanelProps}
              componentsPanel={componentsPanelProps}
            />
          ) : null}
        </section>
      </main>
      {isStlModalOpen ? (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="stl-export-title"
          onPointerDown={handleCancelStlExport}
        >
          <div
            className={styles.modal}
            onPointerDown={(event) => {
              event.stopPropagation();
            }}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <h2 id="stl-export-title" className={styles.modalTitle}>
              {t.projects.stlDialog.title}
            </h2>
            <p className={styles.modalDescription}>{t.projects.stlDialog.description}</p>
            <label className={styles.fieldRow}>
              <span className={styles.label}>{t.projects.stlDialog.fileNameLabel}</span>
              <input
                className={styles.textInput}
                type="text"
                value={stlFileNameInput}
                onChange={(event) => setStlFileNameInput(event.target.value)}
              />
              <span className={styles.hint}>{t.projects.stlDialog.fileNameHint}</span>
            </label>
            <label className={styles.fieldRow}>
              <span className={styles.label}>{t.projects.stlDialog.thicknessLabel}</span>
              <input
                className={styles.textInput}
                type="number"
                min={0}
                step={0.1}
                value={stlThicknessInput}
                onChange={(event) => setStlThicknessInput(event.target.value)}
              />
              <span className={styles.hint}>{t.projects.stlDialog.thicknessHint}</span>
            </label>
            <div className={styles.previewSection}>
              <span className={styles.label}>{t.projects.stlDialog.previewLabel}</span>
              <div className={styles.stlPreviewFrame}>
                <React.Suspense
                  fallback={
                    <div className={styles.viewportFallback}>
                      <SphereLoader size="sm" label={t.projects.stlDialog.previewLoading} />
                    </div>
                  }
                >
                  <LazyPanel3DView
                    model={outputModel}
                    mountingHoles={combinedMountingHoles}
                    thicknessMm={previewThickness}
                  />
                </React.Suspense>
              </div>
            </div>
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={handleCancelStlExport}
              >
                <X />
                {t.projects.stlDialog.cancel}
              </button>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={handleConfirmStlExport}
              >
                <Download />
                {t.projects.stlDialog.confirm}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {isOrderDialogOpen ? (
        <OrderDialog model={panelModel} onClose={() => setIsOrderDialogOpen(false)} />
      ) : null}
      {isShareDialogOpen ? (
        <ShareDialog
          model={panelModel}
          mountingHoles={mountingHoles}
          projectName={projectName}
          onClose={() => setIsShareDialogOpen(false)}
        />
      ) : null}
      {isSvgArtworkModalOpen ? (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="svg-artwork-title"
          onPointerDown={() => setIsSvgArtworkModalOpen(false)}
        >
          <div
            className={styles.modalWide}
            onPointerDown={(event) => {
              event.stopPropagation();
            }}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <h2 id="svg-artwork-title" className={styles.modalTitle}>
              {t.svgArtwork.title}
            </h2>
            <p className={styles.modalDescription}>{t.svgArtwork.description}</p>
            <SvgArtworkModal
              panelSizeMm={{
                x: panelModel.dimensions.widthMm,
                y: panelModel.dimensions.heightMm,
              }}
              onAddArtwork={handleAddSvgArtwork}
              onClose={() => setIsSvgArtworkModalOpen(false)}
            />
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => setIsSvgArtworkModalOpen(false)}
              >
                <X />
                {t.svgArtwork.cancel}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {confirmDialog ? (
        <div className={styles.modalBackdrop} role="dialog" aria-modal="true">
          <div
            className={styles.modal}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <p className={styles.modalDescription}>{confirmDialog.message}</p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.secondaryButton} onClick={handleConfirmNo}>
                <X />
                {t.projects.messages.confirmNo}
              </button>
              <button type="button" className={styles.primaryButton} onClick={handleConfirmYes}>
                <Check />
                {t.projects.messages.confirmYes}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {isChangelogOpen ? (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="changelog-title"
          onClick={closeChangelog}
        >
          <div
            className={styles.modal}
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <h2 id="changelog-title" className={styles.modalTitle}>
              {t.changelog.title}
            </h2>
            <p className={styles.modalDescription}>{t.changelog.description}</p>
            <div className={styles.changelogList}>
              {changelogEntries.map((entry) => (
                <div key={entry.version} className={styles.changelogEntry}>
                  <div className={styles.changelogEntryMeta}>
                    <span className={styles.changelogVersion}>v{entry.version}</span>
                    <span className={styles.changelogDate}>{entry.date}</span>
                  </div>
                  <ul className={styles.changelogHighlights}>
                    {entry.highlights.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              ))}
              <a
                className={styles.changelogLink}
                href={CHANGELOG_URL}
                target="_blank"
                rel="noreferrer"
              >
                {t.changelog.viewFull}
                <ExternalLink size={14} />
              </a>
            </div>
            <div className={styles.modalActions}>
              <button type="button" className={styles.secondaryButton} onClick={closeChangelog}>
                <X />
                {t.changelog.close}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
