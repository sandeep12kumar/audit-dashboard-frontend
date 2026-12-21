const DT_RE = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/;

export function formatDate(value) {
  if (!value) return '';
  const m = DT_RE.exec(String(value));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : String(value);
}

export function formatDateTime(value) {
  if (!value) return '';
  const m = DT_RE.exec(String(value));
  if (!m) return String(value);
  return m[4] ? `${m[3]}/${m[2]}/${m[1]} ${m[4]}:${m[5]}` : `${m[3]}/${m[2]}/${m[1]}`;
}

export function isEmpty(v) {
  return v === null || v === undefined || v === '';
}

export function toText(value, kind) {
  if (isEmpty(value)) return '';
  if (kind === 'datetime') return formatDateTime(value);
  if (kind === 'date') return formatDate(value);
  if (kind === 'boolean') return value ? 'Yes' : 'No';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

// Colour family for a status-like value.
export function tone(value) {
  const v = String(value || '').toLowerCase();
  if (!v) return 'muted';
  if (/(complete|approved|verified|success|signed|sign_complete|active|yes|done|captured|paid|^true$)/.test(v)) return 'green';
  if (/(reject|fail|error|expired|cancel|declin|^no$|^false$)/.test(v)) return 'red';
  if (/(pending|progress|await|hold|review|initiated|started|created|new)/.test(v)) return 'amber';
  return 'blue';
}
