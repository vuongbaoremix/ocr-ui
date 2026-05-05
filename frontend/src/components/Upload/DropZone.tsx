import { useRef, useState, useCallback, useEffect } from 'react';
import { Upload, FileUp, FolderOpen } from 'lucide-react';
import { formatFileSize } from '../common/utils';

interface DropZoneProps {
  onFile: (file: File) => void;
  isUploading: boolean;
  progress: number;
  currentFile: File | null;
}

const FORMATS = ['PNG', 'JPG', 'BMP', 'TIFF', 'PDF', 'DOCX', 'XLSX', 'PPTX', 'TXT', 'HTML'];

export function DropZone({ onFile, isUploading, progress, currentFile }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => setIsDragOver(false), []);

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) onFile(file);
      e.target.value = '';
    },
    [onFile]
  );

  // Paste from clipboard support (Ctrl+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.kind === 'file') {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            onFile(file);
            return;
          }
        }
      }
    };
    document.addEventListener('paste', handlePaste);
    return () => document.removeEventListener('paste', handlePaste);
  }, [onFile]);

  return (
    <div className="dropzone-container">
      <div
        className={`dropzone ${isDragOver ? 'active' : ''}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={handleClick}
        id="dropzone"
        role="button"
        tabIndex={0}
        aria-label="Upload a file"
      >
        <div className="dropzone-icon-wrapper">
          <div className="dropzone-icon">
            <Upload size={28} strokeWidth={2} />
          </div>
        </div>
        <p className="dropzone-title">Drop your file here</p>
        <p className="dropzone-subtitle">or click to browse from your computer</p>
        <div className="dropzone-browse-btn" role="presentation">
          <FolderOpen size={15} />
          Browse Files
        </div>
        <div className="dropzone-formats">
          {FORMATS.map((f) => (
            <span className="format-pill" key={f}>{f}</span>
          ))}
        </div>
        <p className="dropzone-paste-hint">
          or paste from clipboard with <kbd>Ctrl</kbd> + <kbd>V</kbd>
        </p>
        <input
          ref={inputRef}
          type="file"
          className="dropzone-input"
          onChange={handleChange}
          id="file-input"
        />
      </div>

      {isUploading && currentFile && (
        <div className="upload-progress">
          <div className="progress-file-info">
            <FileUp size={18} className="progress-file-icon" />
            <span className="progress-file-name">{currentFile.name}</span>
            <span className="progress-file-size">{formatFileSize(currentFile.size)}</span>
          </div>
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="progress-percent">
            {progress < 100 ? `Uploading... ${progress}%` : 'Processing...'}
          </div>
        </div>
      )}
    </div>
  );
}
