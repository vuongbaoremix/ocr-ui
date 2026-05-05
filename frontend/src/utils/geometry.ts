import type { BoundingBox } from '../types/ocr';

/**
 * Check if a bounding box intersects with a rectangular selection region.
 * Uses SAT (Separating Axis Theorem) approximation for axis-aligned check.
 */
export function boxIntersectsRect(
  box: BoundingBox,
  rect: { x: number; y: number; width: number; height: number }
): boolean {
  const minX = Math.min(box.x1, box.x2, box.x3, box.x4);
  const maxX = Math.max(box.x1, box.x2, box.x3, box.x4);
  const minY = Math.min(box.y1, box.y2, box.y3, box.y4);
  const maxY = Math.max(box.y1, box.y2, box.y3, box.y4);

  const rectRight = rect.x + rect.width;
  const rectBottom = rect.y + rect.height;

  return !(maxX < rect.x || minX > rectRight || maxY < rect.y || minY > rectBottom);
}

/**
 * Convert quadrilateral bounding box to SVG polygon points string.
 */
export function boxToPolygonPoints(box: BoundingBox): string {
  return `${box.x1},${box.y1} ${box.x2},${box.y2} ${box.x3},${box.y3} ${box.x4},${box.y4}`;
}

/**
 * Get axis-aligned bounding rect from quadrilateral.
 */
export function boxToRect(box: BoundingBox): { x: number; y: number; width: number; height: number } {
  const x = Math.min(box.x1, box.x2, box.x3, box.x4);
  const y = Math.min(box.y1, box.y2, box.y3, box.y4);
  const maxX = Math.max(box.x1, box.x2, box.x3, box.x4);
  const maxY = Math.max(box.y1, box.y2, box.y3, box.y4);
  return { x, y, width: maxX - x, height: maxY - y };
}

/**
 * Get confidence-based color (green=high, yellow=medium, red=low).
 */
export function confidenceColor(confidence: number, alpha = 0.3): string {
  if (confidence >= 0.8) return `rgba(34, 197, 94, ${alpha})`; // green
  if (confidence >= 0.5) return `rgba(234, 179, 8, ${alpha})`; // yellow
  return `rgba(239, 68, 68, ${alpha})`; // red
}

/**
 * Normalize a selection rectangle to have positive width/height.
 */
export function normalizeRect(rect: { x: number; y: number; width: number; height: number }) {
  return {
    x: rect.width < 0 ? rect.x + rect.width : rect.x,
    y: rect.height < 0 ? rect.y + rect.height : rect.y,
    width: Math.abs(rect.width),
    height: Math.abs(rect.height),
  };
}
