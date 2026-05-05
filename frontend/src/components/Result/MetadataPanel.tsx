import { useState } from 'react';
import { Info, Copy, Check } from 'lucide-react';
import { copyToClipboard, useToast } from '../common/utils';

interface MetadataPanelProps {
  metadata: Record<string, string | string[]>;
}

/** Keys to display first (in order), rest are alphabetical */
const PRIORITY_KEYS = [
  'Content-Type',
  'Content-Type-Override',
  'Content-Length',
  'width',
  'height',
  'X-OneOCR-Engine',
];

function MetadataRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const { show: showToast } = useToast(); // If useToast works this way, or we can just rely on the component state. Actually, we'll just show the Check icon.

  const handleCopy = async () => {
    await copyToClipboard(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="metadata-row" onClick={handleCopy} title="Click to copy value">
      <div className="metadata-key">{label}</div>
      <div className="metadata-value">
        {value}
        <button 
          className="metadata-copy-btn" 
          onClick={(e) => { e.stopPropagation(); handleCopy(); }}
          aria-label="Copy value"
        >
          {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
        </button>
      </div>
    </div>
  );
}

export function MetadataPanel({ metadata }: MetadataPanelProps) {
  const entries = Object.entries(metadata);
  if (entries.length === 0) return null;

  // Sort: priority keys first, then alphabetical
  const sorted = entries.sort(([a], [b]) => {
    const ai = PRIORITY_KEYS.indexOf(a);
    const bi = PRIORITY_KEYS.indexOf(b);
    if (ai !== -1 && bi !== -1) return ai - bi;
    if (ai !== -1) return -1;
    if (bi !== -1) return 1;
    return a.localeCompare(b);
  });

  return (
    <div className="panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div className="panel-header">
        <div className="panel-title">
          <Info size={14} className="panel-title-icon" />
          File Metadata
        </div>
        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
          {entries.length} fields
        </span>
      </div>
      <div className="metadata-table" style={{ flex: 1, overflowY: 'auto' }}>
        {sorted.map(([key, value]) => (
          <MetadataRow 
            key={key} 
            label={key} 
            value={Array.isArray(value) ? value.join(', ') : String(value)} 
          />
        ))}
      </div>
    </div>
  );
}
