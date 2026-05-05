import { Copy, Download, FileText } from 'lucide-react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import { copyToClipboard, downloadAsText } from '../common/utils';

// Force Monaco to use local bundle instead of CDN
loader.config({ monaco });
import { useTheme } from '../../hooks/useTheme';

interface TextResultProps {
  text: string;
  fileName: string;
  onCopy: () => void;
  onDownload: () => void;
}

export function TextResult({ text, fileName, onCopy, onDownload }: TextResultProps) {
  const { theme } = useTheme();

  const handleCopy = async () => {
    await copyToClipboard(text);
    onCopy();
  };

  const handleDownload = () => {
    const baseName = fileName.replace(/\.[^/.]+$/, '');
    downloadAsText(text, `${baseName}_extracted.txt`);
    onDownload();
  };

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <div className="panel-title">
          <FileText size={14} className="panel-title-icon" />
          Extracted Text
          <span style={{ fontSize: 11, color: 'var(--text-tertiary)', marginLeft: 8, fontWeight: 'normal' }}>
            (Press Ctrl+F to search)
          </span>
        </div>
        <div className="panel-actions">
          <button className="icon-btn" onClick={handleCopy} id="copy-text-btn" aria-label="Copy text">
            <Copy size={14} />
            <span className="icon-btn-tooltip">Copy All</span>
          </button>
          <button className="icon-btn" onClick={handleDownload} id="download-text-btn" aria-label="Download text">
            <Download size={14} />
            <span className="icon-btn-tooltip">Download .txt</span>
          </button>
        </div>
      </div>
      {text ? (
        <div style={{ flex: 1, minHeight: 0, padding: '10px 0' }}>
          <Editor
            height="100%"
            language="plaintext"
            theme={theme === 'dark' ? 'vs-dark' : 'light'}
            value={text}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              padding: { top: 10, bottom: 10 },
              fontSize: 14,
              fontFamily: "'Inter', 'Consolas', monospace",
            }}
          />
        </div>
      ) : (
        <div className="text-result-empty">No text was extracted from this file.</div>
      )}
    </div>
  );
}
