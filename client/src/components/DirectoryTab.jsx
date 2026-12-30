import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowUpDown, Download, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { apiClient } from '../api/client.js';
import { BOOKING_STATUSES, formatShortDate } from '../utils/format.js';
import { StatusBadge } from './StatusBadge.jsx';

const EMPTY_FILTERS = {
  account_manager: '',
  source_sheet: '',
  booking_status: '',
  city: '',
  followup_due: ''
};

export function DirectoryTab({
  query,
  filterIntent,
  lookups,
  refreshVersion,
  onClearQuery,
  onOpenCompany,
  showToast
}) {
  const [filters, setFilters] = useState(() => ({ ...EMPTY_FILTERS, ...(filterIntent || {}) }));
  const [sort, setSort] = useState('company_name');
  const [dir, setDir] = useState('asc');
  const [offset, setOffset] = useState(0);
  const limit = 25;

  const [searchResults, setSearchResults] = useState({ totalCompanies: 0, companies: [] });
  const [directoryData, setDirectoryData] = useState({ total: 0, contacts: [] });

  // Sync incoming navigation filter intent from Overview KPIs / Chart
  useEffect(() => {
    if (!filterIntent) return;
    setFilters({ ...EMPTY_FILTERS, ...filterIntent });
    setOffset(0);
  }, [filterIntent]);

  // Fetch debounced company-grouped search when query is active
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      apiClient.searchCompanies(trimmed, 25, 0, { signal: ctrl.signal })
        .then(setSearchResults)
        .catch((err) => {
          if (err.name !== 'AbortError') showToast(err.message);
        });
    }, 150);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [query, refreshVersion, showToast]);

  // Fetch filtered directory only when not in search mode
  useEffect(() => {
    if (query.trim()) return;
    const ctrl = new AbortController();
    apiClient.listContacts({ ...filters, sort, dir, limit, offset }, { signal: ctrl.signal })
      .then(setDirectoryData)
      .catch((err) => {
        if (err.name !== 'AbortError') showToast(err.message);
      });
    return () => ctrl.abort();
  }, [query, filters, sort, dir, offset, refreshVersion, showToast]);

  const isSearching = query.trim().length > 0;
  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setOffset(0);
  };

  const toggleSort = (col) => {
    if (sort === col) setDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSort(col); setDir('asc'); }
  };

  const sortHeader = (colKey, label, isNum = false) => {
    const ariaSort = sort === colKey ? (dir === 'asc' ? 'ascending' : 'descending') : undefined;
    return (
      <th scope="col" className={isNum ? 'num' : undefined} aria-sort={ariaSort}>
        <button type="button" className="sort-btn" onClick={() => toggleSort(colKey)}>
          {label} <ArrowUpDown size={12} aria-hidden="true" />
        </button>
      </th>
    );
  };

  return (
    <div className="dir-layout anim-tab" data-tour="directory">
      <aside className="filter-rail" aria-label="Directory filters">
        <div className="panel-head" style={{ marginBottom: 10 }}>
          <h2 style={{ fontSize: '0.95rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <SlidersHorizontal size={15} strokeWidth={2} /> Filters
          </h2>
          <button
            type="button"
            className="btn btn-link btn-sm"
            onClick={() => { setFilters(EMPTY_FILTERS); setOffset(0); }}
          >
            <RotateCcw size={13} /> Reset
          </button>
        </div>

        <div className="filter-group">
          <label htmlFor="flt-manager">Account manager</label>
          <select id="flt-manager" value={filters.account_manager} onChange={(e) => updateFilter('account_manager', e.target.value)}>
            <option value="">All managers</option>
            {(lookups?.account_managers || []).map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="flt-sheet">Source sheet</label>
          <select id="flt-sheet" value={filters.source_sheet} onChange={(e) => updateFilter('source_sheet', e.target.value)}>
            <option value="">All sheets</option>
            {(lookups?.source_sheets || []).map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="flt-status">Booking status</label>
          <select id="flt-status" value={filters.booking_status} onChange={(e) => updateFilter('booking_status', e.target.value)}>
            <option value="">All statuses</option>
            <option value="open">Open inquiries</option>
            {BOOKING_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="flt-city">City</label>
          <select id="flt-city" value={filters.city} onChange={(e) => updateFilter('city', e.target.value)}>
            <option value="">All cities</option>
            {(lookups?.cities || []).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="flt-followup">Follow-up due</label>
          <select id="flt-followup" value={filters.followup_due} onChange={(e) => updateFilter('followup_due', e.target.value)}>
            <option value="">Any time</option>
            <option value="overdue">Overdue</option>
            <option value="due">Due today or earlier</option>
          </select>
        </div>
      </aside>

      <main className="panel-card">
        {isSearching ? (
          <div>
            <div className="panel-head">
              <h2>
                {searchResults.totalCompanies}{' '}
                {searchResults.totalCompanies === 1 ? 'company' : 'companies'} matching "{query.trim()}"
              </h2>
              <button type="button" className="btn btn-link btn-sm" onClick={onClearQuery}>
                Back to directory
              </button>
            </div>

            {searchResults.companies.length === 0 ? (
              <p className="muted">No matching companies or contacts found. Try searching by phone number or a shorter name.</p>
            ) : (
              <div className="search-list">
                {searchResults.companies.map((comp) => (
                  <div
                    key={comp.id}
                    className="company-card"
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenCompany(comp.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenCompany(comp.id)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ fontSize: '1rem' }}>{comp.name}</strong>
                        {comp.city && <span className="muted"> · {comp.city}</span>}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        {comp.pinned_notes?.length > 0 && (
                          <span className="caution-pill">
                            <AlertTriangle size={12} /> {comp.pinned_notes.length} pinned
                          </span>
                        )}
                        <StatusBadge status={comp.booking_status} />
                      </div>
                    </div>

                    <div className="muted" style={{ fontSize: '0.82rem', marginTop: 4 }}>
                      {comp.people_count} {comp.people_count === 1 ? 'person' : 'people'} ·{' '}
                      {comp.total_contact_count} total calls · First: {comp.first_contacted_by || '—'} · Handling: {comp.handled_by || '—'}
                    </div>

                    <div className="chips-row">
                      {comp.contacts.map((c) => (
                        <span key={c.id} className={`person-chip ${c.matched ? 'matched' : ''}`}>
                          {c.full_name || '(Company contact)'}
                          {c.phones?.[0] ? ` · ${c.phones[0].phone_number}` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div className="panel-head">
              <h2 id="dir-table-title">Directory ({directoryData.total} contacts)</h2>
              <a href={apiClient.getDirectoryCsvUrl(filters)} className="btn btn-secondary btn-sm">
                <Download size={14} /> Export CSV
              </a>
            </div>

            <div tabIndex={0} role="region" aria-labelledby="dir-table-title" className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    {sortHeader('company_name', 'Company')}
                    {sortHeader('full_name', 'Contact')}
                    <th scope="col">Phone</th>
                    {sortHeader('city', 'City')}
                    {sortHeader('account_manager', 'Manager')}
                    {sortHeader('handled_by', 'Handled by')}
                    {sortHeader('contact_count', 'Calls', true)}
                    {sortHeader('booking_status', 'Status')}
                    {sortHeader('last_contacted_at', 'Last contact')}
                  </tr>
                </thead>
                <tbody>
                  {directoryData.contacts.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="muted">No contacts match these filters.</td>
                    </tr>
                  ) : directoryData.contacts.map((c) => (
                    <tr
                      key={c.id}
                      tabIndex={0}
                      onClick={() => onOpenCompany(c.company_id)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenCompany(c.company_id)}
                    >
                      <td><strong>{c.company_name}</strong></td>
                      <td>{c.full_name || '—'}</td>
                      <td>{(c.phones || []).map((p) => p.phone_number).join(', ') || '—'}</td>
                      <td>{c.city || '—'}</td>
                      <td>{c.account_manager || '—'}</td>
                      <td>{c.handled_by || '—'}</td>
                      <td className="num">{c.contact_count ?? 0}</td>
                      <td><StatusBadge status={c.booking_status} /></td>
                      <td>{formatShortDate(c.last_contacted_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span className="muted">
                Page {Math.floor(offset / limit) + 1} of {Math.max(1, Math.ceil(directoryData.total / limit))}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - limit))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={offset + limit >= directoryData.total}
                  onClick={() => setOffset(offset + limit)}
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
