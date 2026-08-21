"use client";

import { useCallback, useRef } from "react";
import {
  Background,
  ConnectionLineType,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type Edge,
  type IsValidConnection,
  type Node,
  type OnConnect,
  type OnNodeDrag,
  type OnNodesChange,
  type OnSelectionChangeFunc,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

import { editorEdgeTypes } from "@/components/edges/edge-types";
import { editorNodeTypes } from "@/components/nodes/node-types";
import {
  connectionToAddRelationship,
  hasEquivalentRelationship,
  isValidColumnConnection,
  projectToFlowEdges,
  tablesToFlowNodes,
} from "@/lib/flow-adapter";
import { useEditorStore } from "@/state/project-store";

export function EditorCanvas() {
  const selectedTableId = useEditorStore((state) => state.selectedTableId);
  const selectedRelationshipId = useEditorStore(
    (state) => state.selectedRelationshipId,
  );
  const dispatch = useEditorStore((state) => state.dispatch);
  const selectTable = useEditorStore((state) => state.selectTable);
  const selectRelationship = useEditorStore((state) => state.selectRelationship);
  const captureHistorySnapshot = useEditorStore(
    (state) => state.captureHistorySnapshot,
  );
  const dragSnapshotTaken = useRef(false);

  const project = useEditorStore((state) => state.project);
  const nodes = tablesToFlowNodes(project.tables, selectedTableId);
  const edges = projectToFlowEdges(project, selectedRelationshipId);

  const onNodesChange = useCallback<OnNodesChange>(
    (changes) => {
      for (const change of changes) {
        if (change.type !== "position" || !change.position || !change.dragging) {
          continue;
        }
        if (!dragSnapshotTaken.current) {
          captureHistorySnapshot();
          dragSnapshotTaken.current = true;
        }
        dispatch(
          {
            type: "MoveTable",
            payload: { tableId: change.id, position: change.position },
          },
          { skipHistory: true },
        );
      }
    },
    [captureHistorySnapshot, dispatch],
  );

  const onNodeDragStop = useCallback<OnNodeDrag>(
    (_event, node) => {
      dispatch(
        {
          type: "MoveTable",
          payload: { tableId: node.id, position: node.position },
        },
        { skipHistory: true },
      );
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
      const tableId = selectedNodes[0]?.id ?? null;
      const current = useEditorStore.getState();
      if (
        current.selectedTableId === tableId &&
        current.selectedRelationshipId === null
      ) {
        return;
      }
      selectTable(tableId);
    },
    [selectRelationship, selectTable],
  );

  const onNodesDelete = useCallback(
    (deleted: Node[]) => {
      for (const node of deleted) {
        dispatch({
          type: "DeleteTable",
          payload: { tableId: node.id },
        });
      }
      selectTable(null);
    },
    [dispatch, selectTable],
  );

  const onEdgesDelete = useCallback(
    (deleted: Edge[]) => {
      for (const edge of deleted) {
        dispatch({
          type: "DeleteRelationship",
          payload: { relationshipId: edge.id },
        });
      }
      selectRelationship(null);
    },
    [dispatch, selectRelationship],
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
    <div className="absolute inset-0" data-testid="editor-canvas">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={editorNodeTypes}
        edgeTypes={editorEdgeTypes}
        onNodesChange={onNodesChange}
        onNodeDragStop={onNodeDragStop}
        onSelectionChange={onSelectionChange}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        connectionLineType={ConnectionLineType.SmoothStep}
        deleteKeyCode={["Delete", "Backspace"]}
        minZoom={0.2}
        maxZoom={2}
        nodesFocusable={false}
        panOnScroll
        selectionOnDrag
        panOnDrag={[1, 2]}
        colorMode="light"
        defaultViewport={{ x: 40, y: 40, zoom: 1 }}
      >
        <Background gap={18} size={1} />
        <Controls showInteractive={false} />
        <MiniMap pannable zoomable />
      </ReactFlow>
      {project.tables.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="rounded-md border bg-background/90 px-3 py-2 text-sm text-muted-foreground shadow-sm">
            Haz clic en Agregar tabla para empezar.
          </p>
        </div>
      ) : null}
    </div>
  );
}
