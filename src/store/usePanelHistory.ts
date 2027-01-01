import React from "react";

import {
  PanelElementType,
  withElementProperties,
  type PanelElement,
  type PanelModel,
  type Vector2,
} from "@lib/panelTypes";
import { usePanelStore } from "@store/panelStore";

const MAX_HISTORY = 100;

interface PanelHistoryApi {
  clearHistory: () => void;
  updateModel: (
    updater: (model: PanelModel) => PanelModel,
    options?: { skipHistory?: boolean },
  ) => void;
  undo: () => void;
  redo: () => void;
  /** Whether there is a step to undo or redo, for the buttons. */
  canUndo: boolean;
  canRedo: boolean;
  beginMove: () => void;
  endMove: () => void;
  addElement: (type: PanelElementType, positionMm: Vector2) => string;
  addPanelElement: (element: PanelElement) => string;
  moveElement: (elementId: string, positionMm: Vector2) => void;
  moveElements: (updates: { id: string; positionMm: Vector2 }[]) => void;
  updateElement: (
    elementId: string,
    updater: (element: PanelElement) => PanelElement,
    options?: { skipHistory?: boolean },
  ) => void;
  updateElementProperties: (elementId: string, properties: PanelElement["properties"]) => void;
  removeElement: (elementId: string) => void;
  removeElements: (elementIds: string[]) => void;
}

function copyModel(model: PanelModel): PanelModel {
  return JSON.parse(JSON.stringify(model)) as PanelModel;
}

export function usePanelHistory(): PanelHistoryApi {
  const setModel = usePanelStore((state) => state.setModel);
  const clearSelection = usePanelStore((state) => state.clearSelection);
  const addElementAction = usePanelStore((state) => state.addElement);
  const addPanelElementAction = usePanelStore((state) => state.addPanelElement);
  const moveElementAction = usePanelStore((state) => state.moveElement);
  const moveElementsAction = usePanelStore((state) => state.moveElements);
  const updateElementAction = usePanelStore((state) => state.updateElement);
  const removeElementAction = usePanelStore((state) => state.removeElement);
  const removeElementsAction = usePanelStore((state) => state.removeElements);

  const historyRef = React.useRef<PanelModel[]>([]);
  const futureRef = React.useRef<PanelModel[]>([]);
  const moveHistoryPushedRef = React.useRef(false);
  // The steps live in refs, which do not render: this mirrors what the buttons need of them.
  const [availability, setAvailability] = React.useState({ canUndo: false, canRedo: false });

  const syncAvailability = React.useCallback(() => {
    const canUndo = historyRef.current.length > 0;
    const canRedo = futureRef.current.length > 0;
    setAvailability((current) =>
      current.canUndo === canUndo && current.canRedo === canRedo ? current : { canUndo, canRedo },
    );
  }, []);

  /** Records the design as it stands, before a change that makes the undone steps obsolete. */
  const recordStep = React.useCallback(() => {
    historyRef.current.push(copyModel(usePanelStore.getState().model));
    if (historyRef.current.length > MAX_HISTORY) {
      historyRef.current.shift();
    }
    futureRef.current = [];
    syncAvailability();
  }, [syncAvailability]);

  const clearHistory = React.useCallback(() => {
    historyRef.current = [];
    futureRef.current = [];
    syncAvailability();
  }, [syncAvailability]);

  const updateModel = React.useCallback<PanelHistoryApi["updateModel"]>(
    (updater, options) => {
      if (!options?.skipHistory) {
        recordStep();
      }
      setModel(updater(usePanelStore.getState().model));
    },
    [recordStep, setModel],
  );

  const undo = React.useCallback(() => {
    const previous = historyRef.current.pop();
    if (!previous) {
      return;
    }
    futureRef.current.push(copyModel(usePanelStore.getState().model));
    setModel(previous);
    clearSelection();
    syncAvailability();
  }, [clearSelection, setModel, syncAvailability]);

  const redo = React.useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) {
      return;
    }
    historyRef.current.push(copyModel(usePanelStore.getState().model));
    setModel(next);
    clearSelection();
    syncAvailability();
  }, [clearSelection, setModel, syncAvailability]);

  const beginMove = React.useCallback(() => {
    moveHistoryPushedRef.current = false;
  }, []);

  const endMove = React.useCallback(() => {
    moveHistoryPushedRef.current = false;
  }, []);

  const addElement = React.useCallback<PanelHistoryApi["addElement"]>(
    (type, positionMm) => {
      recordStep();
      return addElementAction(type, positionMm);
    },
    [addElementAction, recordStep],
  );

  const addPanelElement = React.useCallback<PanelHistoryApi["addPanelElement"]>(
    (element) => {
      recordStep();
      return addPanelElementAction(element);
    },
    [addPanelElementAction, recordStep],
  );

  const moveElement = React.useCallback<PanelHistoryApi["moveElement"]>(
    (elementId, positionMm) => {
      if (!moveHistoryPushedRef.current) {
        recordStep();
        moveHistoryPushedRef.current = true;
      }
      moveElementAction(elementId, positionMm);
    },
    [moveElementAction, recordStep],
  );

  const moveElements = React.useCallback<PanelHistoryApi["moveElements"]>(
    (updates) => {
      if (!updates.length) {
        return;
      }
      if (!moveHistoryPushedRef.current) {
        recordStep();
        moveHistoryPushedRef.current = true;
      }
      moveElementsAction(updates);
    },
    [moveElementsAction, recordStep],
  );

  const updateElement = React.useCallback<PanelHistoryApi["updateElement"]>(
    (elementId, updater, options) => {
      if (!options?.skipHistory) {
        recordStep();
      }
      updateElementAction(elementId, updater);
    },
    [recordStep, updateElementAction],
  );

  const updateElementProperties = React.useCallback<PanelHistoryApi["updateElementProperties"]>(
    (elementId, properties) => {
      recordStep();
      updateElementAction(elementId, (element) => withElementProperties(element, properties));
    },
    [recordStep, updateElementAction],
  );

  const removeElement = React.useCallback<PanelHistoryApi["removeElement"]>(
    (elementId) => {
      recordStep();
      removeElementAction(elementId);
    },
    [recordStep, removeElementAction],
  );

  const removeElements = React.useCallback<PanelHistoryApi["removeElements"]>(
    (elementIds) => {
      if (!elementIds.length) {
        return;
      }
      recordStep();
      removeElementsAction(elementIds);
    },
    [recordStep, removeElementsAction],
  );

  return {
    clearHistory,
    updateModel,
    undo,
    redo,
    canUndo: availability.canUndo,
    canRedo: availability.canRedo,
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
  };
}
