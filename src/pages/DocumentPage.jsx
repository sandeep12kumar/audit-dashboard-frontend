import { useEffect, useState } from 'react';
import { api } from '../services/api';

// Shows one document, opened from a link in the exported CSV.
export default function DocumentPage({ doc, id, type }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    (doc === 'kyc' ? api.kycEsign(id) : api.rekycDoc(id, type))
      .then((f) => { if (live) { setFile(f); document.title = f.fileName; } })
      .catch((err) => { if (live) setError(err.message); });
    return () => { live = false; };
  }, [doc, id, type]);

  return (
    <div className="doc-page">
      <header className="doc-page-bar">
        <strong>{file ? file.fileName : 'Document'}</strong>
        <a className="link" href={`/#${doc}`}>Go to dashboard</a>
      </header>
      {error && <div className="error-box">{error}</div>}
      {!error && !file && <p className="muted pad">Loading document…</p>}
      {file && <iframe title={file.fileName} src={file.url} />}
    </div>
  );
}
