import { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import ColumnPicker from '../components/ColumnPicker';
import { Cell, DocButton } from '../components/Cells';
import { IconDownload } from '../components/Icons';
import { useToast } from '../components/Toast';

const FILTER_LABELS = {
  change_type: 'All Change Types',
};

const EMPTY_FILTERS = { search: '', from: '', to: '' };

function useDebounced(value, ms) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export default function AuditPage({ kind }) {
  const toast = useToast();
  const storageKey = `audit_cols_${kind}`;
  const [meta, setMeta] = useState(null);
  const [metaError, setMetaError] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [visible, setVisible] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [sort, setSort] = useState({ key: '', dir: 'desc' });
  const [data, setData] = useState({ rows: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const search = useDebounced(filters.search.trim(), 300);

  // Load columns + filter options.
  useEffect(() => {
    let live = true;
    setMeta(null); setMetaError(''); setFilters(EMPTY_FILTERS); setPage(1); setSort({ key: '', dir: 'desc' });
    api.meta(kind).then((m) => {
      if (!live) return;
      setMeta(m);
      let saved = null;
      try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { /* ignore */ }
      const keys = new Set(m.columns.map((c) => c.key));
      const valid = Array.isArray(saved) ? saved.filter((k) => keys.has(k)) : [];
      setVisible(valid.length ? valid : m.columns.filter((c) => c.default).map((c) => c.key));
    }).catch((err) => live && setMetaError(err.message));
    return () => { live = false; };
  }, [kind, storageKey]);

  const changeVisible = (keys) => {
    setVisible(keys);
    localStorage.setItem(storageKey, JSON.stringify(keys));
  };

  // Built from the settled search text, so typing does not send a request per key.
  const { search: _typing, ...otherFilters } = filters;
  const queryKey = JSON.stringify({ ...otherFilters, search, sort: sort.key, dir: sort.dir, columns: visible.join(',') });
  const queryParams = useMemo(() => JSON.parse(queryKey), [queryKey]);

  // A newer request cancels the older one, so late replies never replace fresh results.
  useEffect(() => {
    if (!meta) return undefined;
    const controller = new AbortController();
    setLoading(true); setError('');
    api.list(kind, { ...queryParams, page, pageSize }, controller.signal)
      .then((result) => { setData(result); setLoading(false); })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(err.message); setLoading(false);
      });
    return () => controller.abort();
  }, [kind, meta, queryParams, page, pageSize]);

  const setFilter = (key, value) => { setFilters((f) => ({ ...f, [key]: value })); setPage(1); };

  const toggleSort = (key) => {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: 'desc' }));
    setPage(1);
  };

  const doExport = async () => {
    setExporting(true);
    try {
      await api.exportCsv(kind, { ...queryParams, search: filters.search.trim() });
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setExporting(false);
    }
  };

  if (metaError) return <div className="card pad error-box">Could not load {kind.toUpperCase()} data: {metaError}</div>;
  if (!meta) return <div className="card pad muted">Loading…</div>;

  const columns = visible.map((k) => meta.columns.find((c) => c.key === k)).filter(Boolean);
  const totalPages = Math.max(1, Math.ceil(data.total / pageSize));
  const hasFilters = filters.search || filters.from || filters.to || Object.keys(meta.filters).some((k) => filters[k]);
  const searchHint = kind === 'kyc'
    ? 'Search Name, PAN, Email, Mobile, Client Code, BOID, ID'
    : 'Search Client Code, Name, PAN, Email, Mobile, BOID';

  return (
    <>
      <section className="card filters">
        <input className="input search" placeholder={searchHint} value={filters.search}
          onChange={(e) => setFilter('search', e.target.value)} />
        {Object.entries(meta.filters).map(([key, options]) => (
          <select key={key} className="input select" value={filters[key] || ''} onChange={(e) => setFilter(key, e.target.value)}>
            <option value="">{FILTER_LABELS[key] || key} ({options.length})</option>
            {options.map((o) => (
              <option key={o.value} value={o.value}>{o.label}{o.count != null ? ` (${o.count})` : ''}</option>
            ))}
          </select>
        ))}
        <label className="date-field" title={`${meta.dateLabel} from`}>
          <span>From</span>
          <input className="input" type="date" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from', e.target.value)} />
        </label>
        <label className="date-field" title={`${meta.dateLabel} to`}>
          <span>To</span>
          <input className="input" type="date" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to', e.target.value)} />
        </label>
        <div className="filter-actions">
          <button type="button" className="btn btn-primary" onClick={doExport} disabled={exporting || !visible.length}>
            <IconDownload /> {exporting ? 'Exporting…' : 'Export'}
          </button>
          <ColumnPicker columns={meta.columns} visible={visible} onChange={changeVisible} />
          {hasFilters && <button type="button" className="btn btn-ghost" onClick={() => { setFilters(EMPTY_FILTERS); setPage(1); }}>Reset</button>}
          <span className="muted count">{loading ? 'Loading…' : `${data.total.toLocaleString('en-IN')} records`}</span>
        </div>
      </section>

      <section className="card table-card">
        {error && <div className="error-box pad">{error}</div>}
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                {columns.map((c) => (
                  <th key={c.key} onClick={() => toggleSort(c.key)} className="sortable" title="Sort">
                    {c.label}{sort.key === c.key ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''}
                  </th>
                ))}
                <th>{kind === 'kyc' ? 'eSign PDF' : 'Documents'}</th>
              </tr>
            </thead>
            <tbody className={loading ? 'is-loading' : ''}>
              {data.rows.map((row) => (
                <tr key={row._id}>
                  {columns.map((c) => <td key={c.key}><Cell column={c} row={row} /></td>)}
                  <td className="docs-cell">
                    {kind === 'kyc'
                      ? <DocButton label="eSign PDF" signed fetcher={() => api.kycEsign(row._id)} />
                      : <RekycDocs row={row} meta={meta} />}
                  </td>
                </tr>
              ))}
              {!loading && !data.rows.length && (
                <tr><td colSpan={columns.length + 1} className="empty">No records match these filters.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <footer className="pager">
          <label className="muted">Rows
            <select className="input select-sm" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
              {[10, 25, 50, 100, 200].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <span className="muted">Page {page} of {totalPages}</span>
          <div className="pager-btns">
            <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(1)}>«</button>
            <button type="button" className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
            <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
            <button type="button" className="btn btn-outline btn-sm" disabled={page >= totalPages} onClick={() => setPage(totalPages)}>»</button>
          </div>
        </footer>
      </section>
    </>
  );
}

// Documents for each change type the client requested in this ReKYC.
function RekycDocs({ row, meta }) {
  const groups = meta.groups.filter((g) => row[`_g_${g.key}`]);
  if (!groups.length) return <span className="na">No changes</span>;
  return (
    <div className="doc-groups">
      {groups.map((g) => (
        <div key={g.key} className="doc-group">
          <span className="doc-group-label">{g.label}</span>
          {meta.documents.filter((d) => d.group === g.key && (!d.requires || row[d.requires])).map((d) => (
            <DocButton key={d.key} label={d.label}
              signed={d.esign ? /complete|signed/i.test(row[`_es_${d.esign}`] || '') : false}
              fetcher={() => api.rekycDoc(row._id, d.key)} />
          ))}
        </div>
      ))}
    </div>
  );
}
