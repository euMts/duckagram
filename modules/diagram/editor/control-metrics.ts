import type { CSSProperties } from "react";

export const controlMetrics = {
  resizeHandleSize: 10,
  resizeHitArea: 14,
  connectionHandleSize: 9,
  connectionHandleOffset: 19,
  connectionHandleHitArea: 19,
  selectionBorderWidth: 1.5,
  rotationHandleSize: 23,
  rotationHandleOffset: 45,
  endpointHandleSize: 11,
  controlPointSize: 9,
  edgeHandleHitArea: 20,
  connectionSnapRadius: 28,
};

export function controlStyle(zoom: number): CSSProperties {
  return {
    "--resize-handle-size": `${controlMetrics.resizeHandleSize / zoom}px`,
    "--resize-hit-area": `${controlMetrics.resizeHitArea / zoom}px`,
    "--connection-handle-size": `${controlMetrics.connectionHandleSize / zoom}px`,
    "--connection-hit-area": `${controlMetrics.connectionHandleHitArea / zoom}px`,
    "--selection-border-width": `${controlMetrics.selectionBorderWidth / zoom}px`,
    "--rotation-handle-size": `${controlMetrics.rotationHandleSize / zoom}px`,
    "--rotation-handle-offset": `${controlMetrics.rotationHandleOffset / zoom}px`,
    "--endpoint-handle-size": `${controlMetrics.endpointHandleSize / zoom}px`,
    "--control-point-size": `${controlMetrics.controlPointSize / zoom}px`,
    "--edge-handle-hit-area": `${controlMetrics.edgeHandleHitArea / zoom}px`,
  } as CSSProperties;
}
