import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  Eye,
  EyeOff,
  MousePointer2,
  BoxSelect,
  RotateCcw,
  Copy,

} from 'lucide-react';
import type { OcrResult, OcrWord } from '../../types/ocr';
import {
  boxToPolygonPoints,
  boxIntersectsRect,
  confidenceColor,
  normalizeRect,
} from '../../utils/geometry';
import { copyToClipboard } from '../common/utils';

interface ImageViewerProps {
  imageUrl: string;
  ocrResult: OcrResult | null;
  imageWidth: number;
  imageHeight: number;
  onCopySelection: () => void;
}

type ToolMode = 'pointer' | 'select';

interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function ImageViewer({
  imageUrl,
  ocrResult,
  imageWidth,
  imageHeight,
  onCopySelection,
}: ImageViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const [zoom, setZoom] = useState(1);
  const [showOverlay, setShowOverlay] = useState(true);
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [hoveredWord, setHoveredWord] = useState<OcrWord | null>(null);
  const [selection, setSelection] = useState<SelectionRect | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectionStart, setSelectionStart] = useState({ x: 0, y: 0 });
  const [displaySize, setDisplaySize] = useState({ width: 0, height: 0 });

  // Calculate the scale factor between displayed image and original image
  const scaleFactor = useMemo(() => {
    if (displaySize.width === 0) return 1;
    return displaySize.width / imageWidth;
  }, [displaySize.width, imageWidth]);

  // Update display size when image loads or zoom changes
  const handleImageLoad = useCallback(() => {
    if (imgRef.current) {
      const w = imgRef.current.clientWidth;
      const h = imgRef.current.clientHeight;
      setDisplaySize(prev => {
        if (Math.abs(prev.width - w) <= 2 && Math.abs(prev.height - h) <= 2) return prev;
        return { width: w, height: h };
      });
    }
  }, []);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete) {
      handleImageLoad();
    }
  }, [zoom, handleImageLoad]);

  // Observe container resize
  useEffect(() => {
    const observer = new ResizeObserver(() => {
      if (imgRef.current) {
        const w = imgRef.current.clientWidth;
        const h = imgRef.current.clientHeight;
        setDisplaySize(prev => {
          if (Math.abs(prev.width - w) <= 2 && Math.abs(prev.height - h) <= 2) return prev;
          return { width: w, height: h };
        });
      }
    });
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Zoom controls
  const zoomIn = () => setZoom((z) => Math.min(z * 1.25, 5));
  const zoomOut = () => setZoom((z) => Math.max(z / 1.25, 0.25));
  const fitToScreen = () => setZoom(1);
  const resetAll = () => {
    setZoom(1);
    setSelection(null);
    setHoveredWord(null);
  };

  // Get mouse position relative to the image in original image coordinates
  const getImageCoords = useCallback(
    (e: React.MouseEvent): { x: number; y: number } | null => {
      if (!imgRef.current) return null;
      const rect = imgRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left) / scaleFactor;
      const y = (e.clientY - rect.top) / scaleFactor;
      return { x, y };
    },
    [scaleFactor]
  );

  // Selection handling
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (toolMode !== 'select') return;
      const coords = getImageCoords(e);
      if (!coords) return;
      setIsSelecting(true);
      setSelectionStart(coords);
      setSelection({ x: coords.x, y: coords.y, width: 0, height: 0 });
    },
    [toolMode, getImageCoords]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (toolMode === 'select' && isSelecting) {
        const coords = getImageCoords(e);
        if (!coords) return;
        setSelection({
          x: selectionStart.x,
          y: selectionStart.y,
          width: coords.x - selectionStart.x,
          height: coords.y - selectionStart.y,
        });
      }
    },
    [toolMode, isSelecting, getImageCoords, selectionStart]
  );

  const handleMouseUp = useCallback(() => {
    setIsSelecting(false);
  }, []);

  // Get words inside the selection
  const selectedWords = useMemo(() => {
    if (!selection) return [];
    const norm = normalizeRect(selection);
    if (norm.width < 5 && norm.height < 5) return []; // Too small
    const words: OcrWord[] = [];
    if (!ocrResult) return words;
    for (const line of ocrResult.lines) {
      for (const word of line.words) {
        if (boxIntersectsRect(word.box, norm)) {
          words.push(word);
        }
      }
    }
    return words;
  }, [selection, ocrResult?.lines]);

  const selectedText = useMemo(() => {
    if (!selection) return '';
    const norm = normalizeRect(selection);
    if (norm.width < 5 && norm.height < 5) return '';
    
    // Get lines that intersect with selection, then extract words from those lines
    const lines: string[] = [];
    if (!ocrResult) return '';
    for (const line of ocrResult.lines) {
      const lineWords: string[] = [];
      for (const word of line.words) {
        if (boxIntersectsRect(word.box, norm)) {
          lineWords.push(word.text);
        }
      }
      if (lineWords.length > 0) {
        lines.push(lineWords.join(' '));
      }
    }
    return lines.join('\n');
  }, [selection, ocrResult?.lines]);

  const handleCopySelected = async () => {
    if (selectedText) {
      await copyToClipboard(selectedText);
      onCopySelection();
    }
  };

  const normalizedSelection = selection ? normalizeRect(selection) : null;

  return (
    <div className="image-viewer" id="image-viewer">
      {/* Toolbar */}
      <div className="image-viewer-toolbar">
        <div className="toolbar-group">
          <button className="icon-btn" onClick={zoomIn} aria-label="Zoom in">
            <ZoomIn size={14} />
            <span className="icon-btn-tooltip">Zoom In</span>
          </button>
          <button className="icon-btn" onClick={zoomOut} aria-label="Zoom out">
            <ZoomOut size={14} />
            <span className="icon-btn-tooltip">Zoom Out</span>
          </button>
          <button className="icon-btn" onClick={fitToScreen} aria-label="Fit to screen">
            <Maximize size={14} />
            <span className="icon-btn-tooltip">Fit</span>
          </button>
          <span className="toolbar-label">{Math.round(zoom * 100)}%</span>

          <div className="toolbar-separator" />

          <button
            className={`icon-btn ${toolMode === 'pointer' ? 'active' : ''}`}
            onClick={() => { setToolMode('pointer'); setSelection(null); }}
            aria-label="Pointer mode"
          >
            <MousePointer2 size={14} />
            <span className="icon-btn-tooltip">Pointer</span>
          </button>
          <button
            className={`icon-btn ${toolMode === 'select' ? 'active' : ''}`}
            onClick={() => setToolMode('select')}
            aria-label="Selection mode"
          >
            <BoxSelect size={14} />
            <span className="icon-btn-tooltip">Select Region</span>
          </button>

          <div className="toolbar-separator" />

          <button
            className={`icon-btn ${showOverlay ? 'active' : ''}`}
            onClick={() => setShowOverlay(!showOverlay)}
            aria-label="Toggle text overlay"
          >
            {showOverlay ? <Eye size={14} /> : <EyeOff size={14} />}
            <span className="icon-btn-tooltip">{showOverlay ? 'Hide' : 'Show'} Overlay</span>
          </button>
        </div>

        <div className="toolbar-group">
          <button className="icon-btn" onClick={resetAll} aria-label="Reset view">
            <RotateCcw size={14} />
            <span className="icon-btn-tooltip">Reset</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div
        ref={containerRef}
        className="image-viewer-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: toolMode === 'select' ? 'crosshair' : 'default' }}
      >
        <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', position: 'relative', display: 'inline-block' }}>
          <img
            ref={imgRef}
            src={imageUrl}
            alt="Uploaded image"
            onLoad={handleImageLoad}
            style={{ display: 'block', maxWidth: '100%' }}
            draggable={false}
          />

          {/* SVG Overlay for bounding boxes */}
          {showOverlay && displaySize.width > 0 && (
            <svg
              className="image-viewer-svg"
              width="100%"
              height="100%"
              style={{ position: 'absolute', top: 0, left: 0 }}
              viewBox={`0 0 ${imageWidth} ${imageHeight}`}
              preserveAspectRatio="none"
            >
              {ocrResult && ocrResult.lines.map((line, li) =>
                line.words.map((word, wi) => {
                  const isSelected = selectedWords.includes(word);
                  const isHovered = hoveredWord === word;
                  const baseAlpha = isSelected ? 0.4 : isHovered ? 0.35 : 0.15;

                  return (
                    <polygon
                      key={`${li}-${wi}`}
                      points={boxToPolygonPoints(word.box)}
                      fill={confidenceColor(word.confidence, baseAlpha)}
                      stroke={isSelected ? 'var(--accent)' : isHovered ? 'var(--accent-light)' : confidenceColor(word.confidence, 0.6)}
                      strokeWidth={isSelected || isHovered ? 2 : 1}
                      style={{ pointerEvents: toolMode === 'pointer' ? 'all' : 'none', cursor: 'pointer' }}
                      onMouseEnter={() => toolMode === 'pointer' && setHoveredWord(word)}
                      onMouseLeave={() => toolMode === 'pointer' && setHoveredWord(null)}
                    />
                  );
                })
              )}

              {/* Selection rectangle */}
              {normalizedSelection && normalizedSelection.width > 2 && normalizedSelection.height > 2 && (
                <>
                  {/* Dimmed area outside selection */}
                  <defs>
                    <mask id="selection-mask">
                      <rect x="0" y="0" width={imageWidth} height={imageHeight} fill="white" />
                      <rect
                        x={normalizedSelection.x}
                        y={normalizedSelection.y}
                        width={normalizedSelection.width}
                        height={normalizedSelection.height}
                        fill="black"
                      />
                    </mask>
                  </defs>
                  <rect
                    x="0" y="0"
                    width={imageWidth} height={imageHeight}
                    fill="rgba(0,0,0,0.45)"
                    mask="url(#selection-mask)"
                  />
                  {/* Selection border */}
                  <rect
                    x={normalizedSelection.x}
                    y={normalizedSelection.y}
                    width={normalizedSelection.width}
                    height={normalizedSelection.height}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth={2 / scaleFactor}
                    strokeDasharray={`${6 / scaleFactor} ${3 / scaleFactor}`}
                  />
                </>
              )}
            </svg>
          )}
        </div>

        {/* Hover tooltip */}
        {hoveredWord && toolMode === 'pointer' && (
          <div
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              transform: 'translate(var(--tip-x, 0px), var(--tip-y, 0px))',
              background: 'var(--bg-elevated)',
              backdropFilter: 'blur(12px)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              padding: '6px 10px',
              fontSize: '12px',
              pointerEvents: 'none',
              zIndex: 50,
              boxShadow: 'var(--shadow-lg)',
              display: 'none', // hidden, shown via JS
            }}
          >
            <div style={{ fontWeight: 600, marginBottom: 2 }}>"{hoveredWord.text}"</div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 11 }}>
              Confidence:{' '}
              <span
                className={`confidence-badge ${
                  hoveredWord.confidence >= 0.8
                    ? 'confidence-high'
                    : hoveredWord.confidence >= 0.5
                    ? 'confidence-medium'
                    : 'confidence-low'
                }`}
              >
                {(hoveredWord.confidence * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Selected text banner */}
      {selectedText && !isSelecting && (
        <div className="selected-text-banner">
          <div className="selected-text-content">{selectedText}</div>
          <div className="selected-text-actions">
            <button className="icon-btn" onClick={handleCopySelected} aria-label="Copy selected text">
              <Copy size={14} />
              <span className="icon-btn-tooltip">Copy Selected</span>
            </button>
            <button
              className="icon-btn"
              onClick={() => setSelection(null)}
              aria-label="Clear selection"
            >
              <RotateCcw size={14} />
              <span className="icon-btn-tooltip">Clear</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
