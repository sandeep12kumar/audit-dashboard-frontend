import { useState } from 'react';
import { IconCheck, IconCopy, IconFile } from './Icons';
import { isEmpty, toText, tone } from '../utils/format';
import { useToast } from './Toast';

// Columns that get a Copy button.
const COPYABLE = new Set([
  'unique_id', 'client_code', 'pan_number', 'ecd_pan_no', 'boid', 'ecd_boid', 'email', 'ecd_email',
  'mobile_number', 'ecd_mobile', 'client_ref_no', 'bank_account_number', 'new_account_number',
]);
// Columns shown as coloured badges.
const BADGE = /(status|stage|rekyc_complete|kyc_type|account_opening)/;

export function CopyButton({ value }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(String(value));
      setDone(true);
      setTimeout(() => setDone(false), 1200);
    } catch { /* clipboard blocked */ }
  };
  return (
    <button type="button" className="copy-btn" onClick={copy} title="Copy">
      {done ? <IconCheck /> : <IconCopy />} {done ? 'Copied' : 'Copy'}
    </button>
  );
}

export function Badge({ value, toneOverride }) {
  return <span className={`badge badge-${toneOverride || tone(value)}`}>{String(value).replace(/_/g, ' ')}</span>;
}

export function Cell({ column, row }) {
  const value = row[column.key];
  if (column.kind === 'changes') {
    if (isEmpty(value)) return <span className="na">N/A</span>;
    return <span className="chips">{value.split(', ').map((v) => <Badge key={v} value={v} toneOverride="blue" />)}</span>;
  }
  if (isEmpty(value)) return <span className="na">N/A</span>;
  if (column.kind === 'boolean') return <Badge value={value ? 'Yes' : 'No'} />;
  const text = toText(value, column.kind);
  if (BADGE.test(column.key) && column.kind === 'text') return <Badge value={text} />;
  if (COPYABLE.has(column.key)) {
    return <span className="with-copy"><span>{text}</span><CopyButton value={text} /></span>;
  }
  if (text.length > 60) return <span className="truncate" title={text}>{text}</span>;
  return <span>{text}</span>;
}

/**
 * Opens a document in a new tab. The tab is opened synchronously (inside the
 * click) so popup blockers allow it, then pointed at the presigned S3 URL.
 */
export function DocButton({ label, fetcher, signed }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const open = async () => {
    const win = window.open('', '_blank');
    if (win) win.document.write('<p style="font-family:sans-serif;padding:24px">Loading document…</p>');
    setBusy(true);
    try {
      const doc = await fetcher();
      if (win) { win.opener = null; win.location.replace(doc.url); } else window.open(doc.url, '_blank', 'noopener');
    } catch (err) {
      if (win) win.close();
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };
  return (
    <button type="button" className={`doc-btn ${signed ? 'doc-signed' : ''}`} onClick={open} disabled={busy}
      title={signed ? 'eSign completed' : 'Open from S3'}>
      <IconFile /> {busy ? '…' : label}
    </button>
  );
}
