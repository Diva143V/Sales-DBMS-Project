import React, { useEffect, useState } from 'react';
import { Download, History, RotateCcw, UploadCloud } from 'lucide-react';
import { apiClient } from '../api/client.js';
import { buildRejectedRowsCsv } from '../utils/format.js';

export function ImportExportTab({ onDataChanged, showToast }) {
  const [file, setFile] = useState(null);
  const [csvSheetName, setCsvSheetName] = useState('Sheet1');
  const [fillBlanksOnly, setFillBlanksOnly] = useState(false);
  const [dragover, setDragover] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [batches, setBatches] = useState([]);
  const [busy, setBusy] = useState(false);

  async function refreshBatches() {
    try {
      const res = await apiClient.listBatches();
      setBatches(res.batches || []);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refreshBatches();
  }, []);

  async function handlePreview(targetFile = file) {
    setError('');
    if (!targetFile) {
      setError('Choose an .xlsx or .csv file first.');
      return;
    }
    setBusy(true);
    try {
      const report = await apiClient.previewImport(targetFile, csvSheetName);
      setPreview(report);
    } catch (err) {
      setError(err.message);
      setPreview(null);
    } finally {
      setBusy(false);
    }
  }

  async function handleCommit() {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const res = await apiClient.commitImport(file, { csvSheetName, fillBlanksOnly });
      showToast(`Imported ${res.insertedContacts} contacts (Batch #${res.batchId})`);
      setPreview(null);
      await Promise.all([refreshBatches(), onDataChanged()]);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRollback(batchId) {
    setBusy(true);
    try {
      const res = await apiClient.rollbackBatch(batchId);
      showToast(`Rolled back batch #${batchId} (${res.deletedContacts} removed, ${res.keptContacts.length} kept)`);
      await Promise.all([refreshBatches(), onDataChanged()]);
    } catch (err) {
      showToast(err.message);
    } finally {
      setBusy(false);
    }
  }

  function downloadRejectedCsv() {
    if (!preview?.rejectedRows?.length) return;
    const csv = buildRejectedRowsCsv(preview.rejectedRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rejected_rows_${preview.fileName.replace(/\.[^.]+$/, '')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="anim-tab" data-tour="import" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <section className="widget-card">
        <div className="widget-head">
          <h2><UploadCloud size={18} /> Import Workbook (.xlsx or .csv)</h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <a href={apiClient.getWorkbookExportUrl()} className="btn btn-secondary btn-sm">
              <Download size={14} /> Export workbook (.xlsx)
            </a>
            <a href={apiClient.getDirectoryCsvUrl()} className="btn btn-secondary btn-sm">
              <Download size={14} /> Export directory (.csv)
            </a>
          </div>
        </div>

        <div
          className={`dropzone ${dragover ? 'dragover' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragover(true); }}
          onDragLeave={() => setDragover(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragover(false);
            const dropped = e.dataTransfer?.files?.[0];
            if (dropped) {
              setFile(dropped);
              handlePreview(dropped);
            }
          }}
        >
          <div>
            <strong>{file ? file.name : 'Drop Sales Database 2026.xlsx or .csv here'}</strong>
            <div className="muted">Dry-run preview runs first; nothing is saved until you confirm.</div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => {
                const chosen = e.target.files?.[0] || null;
                setFile(chosen);
                setPreview(null);
              }}
            />
            <input
              type="text"
              value={csvSheetName}
              onChange={(e) => setCsvSheetName(e.target.value)}
              placeholder="CSV tab name"
              style={{ width: 120, padding: '6px 8px', borderRadius: 5, border: '1px solid var(--border)' }}
            />
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
              <input
                type="checkbox"
                checked={fillBlanksOnly}
                onChange={(e) => setFillBlanksOnly(e.target.checked)}
              />
              Fill blanks only
            </label>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={busy}
              onClick={() => handlePreview(file)}
            >
              Preview import
            </button>
          </div>
        </div>

        {error && <div className="form-error" style={{ marginTop: 12 }}>{error}</div>}

        {preview && (
          <div style={{ marginTop: 14, padding: 14, background: 'var(--sea-glass)', borderRadius: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <strong>Profile Report: {preview.fileName}</strong>
                <div className="muted">
                  Read: {preview.rowsRead} · Will import: {preview.rowsImported} · Rejected: {preview.rowsRejected} ·{' '}
                  New companies: {preview.companiesCreated} · Matched: {preview.companiesMatched} · Phones split: {preview.phonesSplit}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {preview.rejectedRows?.length > 0 && (
                  <button type="button" className="btn btn-secondary btn-sm" onClick={downloadRejectedCsv}>
                    <Download size={14} /> Rejected rows (.csv)
                  </button>
                )}
                <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={handleCommit}>
                  Confirm import
                </button>
                <button type="button" className="btn btn-link btn-sm" onClick={() => setPreview(null)}>
                  Dismiss
                </button>
              </div>
            </div>

            {preview.tabs?.length > 0 && (
              <div className="chips-row" style={{ marginTop: 10 }}>
                {preview.tabs.map((t) => (
                  <span key={t.tabName} className="person-chip">
                    <strong>{t.tabName}</strong>:{' '}
                    {t.status === 'ok' ? `${t.rowsImported}/${t.rowsRead} ok (${t.rowsRejected} rejected)` : t.status}
                  </span>
                ))}
              </div>
            )}

            {preview.nearDuplicateCompanies?.length > 0 && (
              <div className="muted" style={{ marginTop: 8 }}>
                Near-duplicate companies (not auto-merged):{' '}
                {preview.nearDuplicateCompanies.map((n) => `${n.incoming} ≈ ${n.existing}`).join(', ')}
              </div>
            )}
          </div>
        )}
      </section>

      <section className="widget-card">
        <div className="widget-head">
          <h2><History size={18} /> Import Batch History</h2>
        </div>
        {batches.length === 0 ? (
          <p className="muted">No import batches recorded yet.</p>
        ) : (
          <div className="widget-list">
            {batches.map((b) => (
              <div
                key={b.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 10px',
                  border: '1px solid var(--border)',
                  borderRadius: 6
                }}
              >
                <div>
                  <strong>#{b.id} {b.file_name}</strong>
                  <div className="muted">
                    {b.rows_imported} imported · {b.rows_rejected} rejected · {b.imported_at} · Status: {b.status}
                  </div>
                </div>
                {b.status === 'committed' ? (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={busy}
                    onClick={() => handleRollback(b.id)}
                  >
                    <RotateCcw size={13} /> Rollback
                  </button>
                ) : (
                  <span className="muted">Rolled back</span>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
