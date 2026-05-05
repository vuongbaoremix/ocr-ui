import { useMemo, useState, useEffect } from 'react';
import { Header } from './components/Layout/Header';
import { DropZone } from './components/Upload/DropZone';
import { TextResult } from './components/Result/TextResult';
import { MetadataPanel } from './components/Result/MetadataPanel';
import { ImageViewer } from './components/ImageViewer/ImageViewer';
import { ToastContainer, useToast, formatFileSize } from './components/common/utils';
import { useTheme } from './hooks/useTheme';
import { useOcr } from './hooks/useOcr';
import {
  Upload, AlertCircle, X, FileText, Image as ImageIcon,
  Sparkles, Type, Rows3, BarChart3, Clock,
} from 'lucide-react';

function App() {
  const { theme, toggleTheme } = useTheme();
  const { state, upload, reset } = useOcr();
  const { toasts, show: showToast } = useToast();

  const handleFile = (file: File) => upload(file);

  const isIdle = state.status === 'idle';
  const isUploading = state.status === 'uploading';
  const isSuccess = state.status === 'success';
  const isError = state.status === 'error';
  const hasResult = state.result !== null;
  const isImage = state.result?.isImage ?? false;

  const [isGlobalDragging, setIsGlobalDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<'text' | 'metadata'>('text');

  // Global drag & drop handling
  useEffect(() => {
    let dragCounter = 0;
    const onDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter++;
      if (e.dataTransfer?.items?.length) setIsGlobalDragging(true);
    };
    const onDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter === 0) setIsGlobalDragging(false);
    };
    const onDragOver = (e: DragEvent) => e.preventDefault();
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setIsGlobalDragging(false);
      const file = e.dataTransfer?.files?.[0];
      if (file) upload(file);
    };

    window.addEventListener('dragenter', onDragEnter);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);

    return () => {
      window.removeEventListener('dragenter', onDragEnter);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [upload]);

  // Global paste handling
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            upload(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [upload]);

  // Compute stats
  const stats = useMemo(() => {
    if (!state.result) return null;
    const text = state.result.extractedText;
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const lines = text ? text.split(/\r?\n/).length : 0;
    const chars = text ? text.length : 0;
    const ocr = state.result.ocrResult;
    let avgConf: number | null = null;
    if (ocr) {
      const allWords = ocr.lines.flatMap((l) => l.words);
      if (allWords.length > 0) {
        avgConf = allWords.reduce((sum, w) => sum + w.confidence, 0) / allWords.length;
      }
    }
    return { words, lines, chars, avgConf };
  }, [state.result]);

  return (
    <>
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main className="main-content">
        {/* Global drag & drop overlay */}
        {isGlobalDragging && (
          <div className="global-drop-overlay">
            <div className="global-drop-content">
              <div className="dropzone-icon-wrapper active">
                <Upload size={48} strokeWidth={1.5} className="dropzone-icon" />
              </div>
              <h2 className="global-drop-title">Drop to upload anywhere</h2>
            </div>
          </div>
        )}

        {/* Upload state — hero section */}
        {!hasResult && (isIdle || isUploading || isError) && (
          <div className="hero-section">
            {/* Animated background orbs */}
            <div className="hero-orbs">
              <div className="hero-orb hero-orb-1" />
              <div className="hero-orb hero-orb-2" />
              <div className="hero-orb hero-orb-3" />
            </div>

            <div className="hero-content">
              <div className="hero-badge">
                <Sparkles size={13} />
                Powered by OneOCR Engine
              </div>
              <h2 className="hero-heading">
                Extract text from <span className="hero-heading-accent">any file</span>
              </h2>
              <p className="hero-description">
                Upload images, PDFs, or documents to extract text instantly.
                For images, get precise bounding boxes to select and copy text regions.
              </p>

              <DropZone
                onFile={handleFile}
                isUploading={isUploading}
                progress={state.progress}
                currentFile={state.file}
              />
            </div>
          </div>
        )}

        {/* Error */}
        {isError && state.error && (
          <div className="error-banner">
            <AlertCircle size={18} className="error-banner-icon" />
            <span className="error-banner-text">{state.error}</span>
            <button className="error-banner-close" onClick={reset} aria-label="Dismiss error">
              <X size={16} />
            </button>
          </div>
        )}

        {/* Result */}
        {hasResult && state.result && (
          <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            {isUploading && (
              <div className="loading-overlay" style={{ borderRadius: 'var(--radius-lg)', zIndex: 50 }}>
                <div className="spinner spinner-lg"></div>
                <div className="loading-text">Analyzing document... {state.progress}%</div>
              </div>
            )}
            {/* Header bar */}
            <div className="result-header">
              <div className="result-header-info">
                <div className="result-file-badge">
                  {isImage ? <ImageIcon size={14} /> : <FileText size={14} />}
                  <span className="result-file-badge-name">{state.file?.name}</span>
                  {state.file && (
                    <span style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>
                      {formatFileSize(state.file.size)}
                    </span>
                  )}
                </div>
              </div>
              <label className="new-upload-btn" htmlFor="new-upload-input" id="new-upload-btn">
                <Upload size={16} />
                Upload New File
                <input 
                  type="file" 
                  id="new-upload-input" 
                  style={{ display: 'none' }} 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) upload(file);
                    e.target.value = '';
                  }} 
                />
              </label>
            </div>

            {/* Stats bar */}
            {stats && (
              <div className="stats-bar">
                <div className="stat-item">
                  <Type size={13} />
                  <span className="stat-value">{stats.words.toLocaleString()}</span> words
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <Rows3 size={13} />
                  <span className="stat-value">{stats.lines.toLocaleString()}</span> lines
                </div>
                <div className="stat-divider" />
                <div className="stat-item">
                  <Clock size={13} />
                  <span className="stat-value">{stats.chars.toLocaleString()}</span> chars
                </div>
                {stats.avgConf !== null && (
                  <>
                    <div className="stat-divider" />
                    <div className="stat-item">
                      <BarChart3 size={13} />
                      Avg. confidence:
                      <span className={`confidence-badge ${
                        stats.avgConf >= 0.8 ? 'confidence-high' :
                        stats.avgConf >= 0.5 ? 'confidence-medium' : 'confidence-low'
                      }`}>
                        {(stats.avgConf * 100).toFixed(1)}%
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Content Grid */}
            <div className={`result-container ${!isImage || !state.result.ocrResult ? 'text-only' : ''}`}>
              {isImage && state.result.ocrResult && (
                <div className="result-left-pane">
                  <ImageViewer
                    imageUrl={state.fileUrl!}
                    ocrResult={isUploading ? null : state.result.ocrResult}
                    imageWidth={state.result.imageWidth ?? 800}
                    imageHeight={state.result.imageHeight ?? 600}
                    onCopySelection={() => showToast('Selected text copied!')}
                  />
                </div>
              )}
              <div className="result-right-pane">
                <div className="tabs-header">
                  <button 
                    className={`tab-btn ${activeTab === 'text' ? 'active' : ''}`}
                    onClick={() => setActiveTab('text')}
                  >
                    Extracted Text
                  </button>
                  <button 
                    className={`tab-btn ${activeTab === 'metadata' ? 'active' : ''}`}
                    onClick={() => setActiveTab('metadata')}
                  >
                    File Metadata
                  </button>
                </div>
                <div className="tab-content">
                  {activeTab === 'text' ? (
                    <TextResult
                      text={state.result.extractedText}
                      fileName={state.file?.name ?? 'output'}
                      onCopy={() => showToast('Text copied to clipboard!')}
                      onDownload={() => showToast('Text file downloaded!')}
                    />
                  ) : (
                    <MetadataPanel metadata={state.result.metadata} />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="footer">
        <div>OneOCR — Text Extraction & Recognition</div>
        <div className="footer-shortcuts">
          <div className="footer-shortcut"><kbd>Ctrl</kbd>+<kbd>V</kbd> Paste image</div>
          <div className="footer-shortcut"><kbd>Ctrl</kbd>+<kbd>C</kbd> Copy selected</div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} />
    </>
  );
}

export default App;
