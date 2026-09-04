"use client";

import { useCallback, useEffect, useRef } from "react";
import {
  Background,
  ConnectionLineType,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type Edge,
  type IsValidConnection,
  type OnConnect,
  type OnInit,
  type OnMove,
  type OnNodeDrag,
  type OnNodesChange,
  type OnSelectionChangeFunc,
  type Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { editorEdgeTypes } from "@/components/edges/edge-types";
import { editorNodeTypes } from "@/components/nodes/node-types";
import { useTheme } from "@/components/editor/use-theme";
import {
  GROUP_NODE_TYPE,
  TABLE_NODE_TYPE,
  connectionToAddRelationship,
  hasEquivalentRelationship,
  isValidColumnConnection,
  projectToFlowEdges,
  projectToFlowNodes,
  type TableNodeData,
} from "@/lib/flow-adapter";
import {
  findGroupAtPoint,
  tableCenter,
} from "@/lib/group-layout";
import {
  DEFAULT_CANVAS_VIEWPORT,
  clearCanvasViewport,
  setCanvasViewport,
} from "@/lib/viewport";
import { setReactFlowInstance } from "@/lib/flow-instance";
import { getTheme } from "@/lib/theme";
import { useEditorStore } from "@/state/project-store";

export function EditorCanvas() {
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const selectedGroupId = useEditorStore((state) => state.selectedGroupId);
  const dispatch = useEditorStore((state) => state.dispatch);
  const selectTable = useEditorStore((state) => state.selectTable);
  const selectRelationship = useEditorStore((state) => state.selectRelationship);
  const selectGroup = useEditorStore((state) => state.selectGroup);
  const captureHistorySnapshot = useEditorStore(
    (state) => state.captureHistorySnapshot,
  );
  const dragSnapshotTaken = useRef(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<Viewport>({ ...DEFAULT_CANVAS_VIEWPORT });
  const themeId = useTheme();
  const appearance = getTheme(themeId).appearance;

  const publishViewport = useCallback(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return;
    }
    setCanvasViewport({
      ...viewportRef.current,
      width: wrapper.clientWidth,
      height: wrapper.clientHeight,
    });
  }, []);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) {
      return;
    }

    const observer = new ResizeObserver(() => {
      publishViewport();
    });
    observer.observe(wrapper);
    publishViewport();

    return () => {
      observer.disconnect();
      clearCanvasViewport();
    };
  }, [publishViewport]);

  const onMove = useCallback<OnMove>(
    (_event, viewport) => {
      viewportRef.current = viewport;
      publishViewport();
    },
    [publishViewport],
  );

  const onInit = useCallback<OnInit>(
    (instance) => {
      setReactFlowInstance(instance);
      viewportRef.current = instance.getViewport();
      publishViewport();
    },
    [publishViewport],
  );

  useEffect(() => {
    return () => {
      setReactFlowInstance(null);
    };
  }, []);

  const project = useEditorStore((state) => state.project);
  const nodes = projectToFlowNodes(project, selectedTableId, selectedGroupId);
  const edges = projectToFlowEdges(project, selectedRelationshipId);

  const onNodesChange = useCallback<OnNodesChange>(
    (changes) => {
      const { project: current } = useEditorStore.getState();
      for (const change of changes) {
        if (change.type === "dimensions" && change.dimensions) {
          if (typeof change.resizing !== "boolean") {
            continue;
          }
          const isGroup = current.groups.some((group) => group.id === change.id);
          if (!isGroup) {
            continue;
          }
          if (!dragSnapshotTaken.current) {
            captureHistorySnapshot();
            dragSnapshotTaken.current = true;
          }
          dispatch(
            {
              type: "UpdateGroup",
              payload: {
                groupId: change.id,
                patch: {
                  width: change.dimensions.width,
                  height: change.dimensions.height,
                },
              },
            },
            { skipHistory: true },
          );
          if (change.resizing === false) {
            dragSnapshotTaken.current = false;
          }
          continue;
        }
        if (change.type !== "position" || !change.position || !change.dragging) {
          continue;
        }
        if (!dragSnapshotTaken.current) {
          captureHistorySnapshot();
          dragSnapshotTaken.current = true;
        }
        if (!current.groups.some((group) => group.id === change.id)) {
          continue;
        }
        dispatch(
          {
            type: "MoveGroup",
            payload: { groupId: change.id, position: change.position },
          },
          { skipHistory: true },
        );
      }
    },
    [captureHistorySnapshot, dispatch],
  );

  const onNodeDrag = useCallback<OnNodeDrag>(
    (_event, node) => {
      if (node.type === GROUP_NODE_TYPE) {
        return;
      }
      if (!dragSnapshotTaken.current) {
        captureHistorySnapshot();
        dragSnapshotTaken.current = true;
      }
      dispatch(
        {
          type: "MoveTable",
          payload: {
            tableId: node.id,
            position: node.position,
          },
        },
        { skipHistory: true },
      );
    },
    [captureHistorySnapshot, dispatch],
  );

  const onNodeDragStop = useCallback<OnNodeDrag>(
    (_event, node) => {
      if (node.type === GROUP_NODE_TYPE) {
        dispatch(
          {
            type: "MoveGroup",
            payload: { groupId: node.id, position: node.position },
          },
          { skipHistory: true },
        );
        dragSnapshotTaken.current = false;
        return;
      }

      dispatch(
        {
          type: "MoveTable",
          payload: { tableId: node.id, position: node.position },
        },
        { skipHistory: true },
      );
      const table = useEditorStore
        .getState()
        .project.tables.find((item) => item.id === node.id);
      if (table) {
        const hit = findGroupAtPoint(
          useEditorStore.getState().project.groups,
          tableCenter(table),
        );
        dispatch(
          {
            type: "AssignTableToGroup",
            payload: { tableId: table.id, groupId: hit?.id ?? null },
          },
          { skipHistory: true },
        );
      }
      dragSnapshotTaken.current = false;
    },
    [dispatch],
  );

  const onSelectionChange = useCallback<OnSelectionChangeFunc>(
    ({ nodes: selectedNodes, edges: selectedEdges }) => {
      const selectedEdge = selectedEdges[0];
      if (selectedEdge) {
        if (
          useEditorStore.getState().selectedRelationshipId !== selectedEdge.id
        ) {
          selectRelationship(selectedEdge.id);
        }
        return;
      }
      const selectedNode = selectedNodes[0];
      const current = useEditorStore.getState();
      if (selectedNode?.type === GROUP_NODE_TYPE) {
        if (current.selectedGroupId !== selectedNode.id) {
          selectGroup(selectedNode.id);
        }
        return;
      }
      const tableId = selectedNode?.id ?? null;
      if (
        current.selectedTableId === tableId &&
        current.selectedRelationshipId === null &&
        current.selectedGroupId === null
      ) {
        return;
      }
      selectTable(tableId);
    },
    [selectGroup, selectRelationship, selectTable],
  );

  const onConnect = useCallback<OnConnect>(
    (connection) => {
      const payload = connectionToAddRelationship(connection);
      if (!payload) {
        return;
      }
      if (hasEquivalentRelationship(useEditorStore.getState().project, payload)) {
        return;
      }
      dispatch({ type: "AddRelationship", payload });
      const created = useEditorStore.getState().project.relationships.at(-1);
      if (created) {
        selectRelationship(created.id);
      }
    },
    [dispatch, selectRelationship],
  );

  const isValidConnection = useCallback<IsValidConnection>(
    (connection: Connection | Edge) => isValidColumnConnection(connection),
    [],
  );

  return (
    <div ref={wrapperRef} className="absolute inset-0" data-testid="editor-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={editorNodeTypes}
        edgeTypes={editorEdgeTypes}
        onNodesChange={onNodesChange}
        onNodeDrag={onNodeDrag}
        onNodeDragStop={onNodeDragStop}
        onSelectionChange={onSelectionChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onMove={onMove}
        onInit={onInit}
        connectionMode={ConnectionMode.Loose}
        connectionLineType={ConnectionLineType.SmoothStep}
        deleteKeyCode={null}
        minZoom={0.2}
        maxZoom={2}
        nodesFocusable={false}
        panOnScroll
        selectionOnDrag
        panOnDrag={[1, 2]}
        elevateNodesOnSelect={false}
        elevateEdgesOnSelect
        colorMode={appearance}
        defaultViewport={{ ...DEFAULT_CANVAS_VIEWPORT }}
        proOptions={{ hideAttribution: true }}
      >
        <Background gap={20} size={1.2} color="var(--border)" />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          maskColor={
            appearance === "dark" ? "rgb(15 23 42 / 55%)" : "rgb(15 23 42 / 8%)"
          }
          nodeColor={(node) => {
            if (node.type === GROUP_NODE_TYPE) {
              return "#93c5fd";
            }
            if (node.type !== TABLE_NODE_TYPE) {
              return "#94a3b8";
            }
            const color = (node.data as TableNodeData).color;
            return color ?? "#cbd5e1";
          }}
        />
      </ReactFlow>
      {project.tables.length === 0 && project.groups.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="max-w-sm rounded-2xl border bg-card/95 px-5 py-4 text-center shadow-lg backdrop-blur-sm">
            <p className="text-sm font-semibold">Tu diagrama empieza aquí</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Agrega una tabla, encapsula un grupo o abre el tutorial. El
              esquema se guarda en este navegador.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
