import { useEffect, useRef, useState } from 'react';
import { IconChevron } from './Icons';

export default function ColumnPicker({ columns, visible, onChange }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const toggle = (key) => {
    // Keep the table's column order stable: follow the server's column order.
    const set = new Set(visible);
    if (set.has(key)) set.delete(key); else set.add(key);
    onChange(columns.map((c) => c.key).filter((k) => set.has(k)));
  };

  const shown = columns.filter((c) => !q || c.label.toLowerCase().includes(q.toLowerCase()) || c.key.includes(q.toLowerCase()));

  return (
    <div className="picker" ref={ref}>
      <button type="button" className="btn btn-outline picker-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        Columns ({visible.length}/{columns.length}) <IconChevron />
      </button>
      {open && (
        <div className="picker-menu card">
          <input className="input" placeholder="Find column…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <div className="picker-actions">
            <button type="button" className="link" onClick={() => onChange(columns.filter((c) => c.default).map((c) => c.key))}>Default</button>
            <button type="button" className="link" onClick={() => onChange(columns.map((c) => c.key))}>All</button>
            <button type="button" className="link" onClick={() => onChange([])}>None</button>
          </div>
          <div className="picker-list">
            {shown.map((c) => (
              <label key={c.key} className="picker-item">
                <input type="checkbox" checked={visible.includes(c.key)} onChange={() => toggle(c.key)} />
                <span>{c.label}</span>
              </label>
            ))}
            {!shown.length && <div className="muted pad">No match</div>}
          </div>
        </div>
      )}
    </div>
  );
}
