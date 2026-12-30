import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass, FileSpreadsheet, LayoutDashboard, Plus, Search, UploadCloud, UserCheck, Users, ZoomIn, ZoomOut
} from 'lucide-react';
import { apiClient } from './api/client.js';
import { clampZoom } from './utils/format.js';
import { OverviewTab } from './components/OverviewTab.jsx';
import { DirectoryTab } from './components/DirectoryTab.jsx';
import { ExcelSheetTab } from './components/ExcelSheetTab.jsx';
import { ImportExportTab } from './components/ImportExportTab.jsx';
import { CompanyDrawer } from './components/CompanyDrawer.jsx';
import { ContactModal } from './components/ContactModal.jsx';
import { GuidedTour } from './components/GuidedTour.jsx';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, shortcut: 'Alt+1' },
  { id: 'directory', label: 'Directory & Search', icon: Users, shortcut: 'Alt+2' },
  { id: 'sheet', label: 'Excel Sheet', icon: FileSpreadsheet, shortcut: 'Alt+3' },
  { id: 'import', label: 'Import & Export', icon: UploadCloud, shortcut: 'Alt+4' }
];

export function App() {
  const [activeTab, setActiveTab] = useState('overview');
  const [activeSheet, setActiveSheet] = useState('');
  const [kpis, setKpis] = useState(null);
  const [lookups, setLookups] = useState(null);

  const [query, setQuery] = useState('');
  const [filterIntent, setFilterIntent] = useState(null);

  const [drawerCompanyId, setDrawerCompanyId] = useState(null);
  const [contactModal, setContactModal] = useState({ open: false, contact: null });
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [currentUser, setCurrentUser] = useState(
    () => localStorage.getItem('resort_sales_last_user') || 'Sarah'
  );
  const [zoomPct, setZoomPct] = useState(
    () => clampZoom(localStorage.getItem('angsana_ui_zoom') || 100)
  );
  const [tourOpen, setTourOpen] = useState(false);

  const searchInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.style.fontSize = `${(zoomPct / 100) * 16}px`;
    localStorage.setItem('angsana_ui_zoom', String(zoomPct));
  }, [zoomPct]);

  const showToast = useCallback((message) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const loadMeta = useCallback(async (signal) => {
    const [k, l] = await Promise.all([
      apiClient.getKpis({ signal }),
      apiClient.getLookups({ signal })
    ]);
    setKpis(k);
    setLookups(l);
  }, []);

  const reloadWorkspace = useCallback(async () => {
    setRefreshVersion((v) => v + 1);
    await loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const ctrl = new AbortController();
    loadMeta(ctrl.signal).catch((err) => {
      if (err.name !== 'AbortError') showToast(err.message);
    });
    return () => ctrl.abort();
  }, [loadMeta, showToast]);

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(tag);

      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setActiveTab('directory');
        setTimeout(() => searchInputRef.current?.focus(), 0);
      } else if (e.altKey && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        setActiveTab(TABS[Number(e.key) - 1].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleUserChange(name) {
    setCurrentUser(name);
    localStorage.setItem('resort_sales_last_user', name);
  }

  return (
    <div className="app-frame">
      <aside className="sidebar" data-tour="sidebar" aria-label="Primary navigation">
        <div className="sidebar-brand">
          <img src="/angsana-logo.png" alt="Angsana Resort" className="brand-logo" width="46" height="46" />
          <div>
            <h1 className="brand-title">Angsana Sales</h1>
            <span className="brand-sub">Resort Sales DBMS</span>
          </div>
        </div>

        <div className="nav-section-label">Workspace</div>
        <nav className="sidebar-nav" role="tablist" aria-label="Workspace sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className="nav-item"
                onClick={() => setActiveTab(t.id)}
              >
                <span className="nav-item-left">
                  <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  <span>{t.label}</span>
                </span>
                <span className="nav-kbd">{t.shortcut}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {kpis && (
            <div className="sidebar-stat-card">
              <div style={{ fontSize: '0.72rem', color: 'var(--nav-muted)', fontWeight: 700 }}>LIVE DATABASE</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#fff', marginTop: 2 }}>
                {kpis.total_contacts} contacts
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--nav-muted)' }}>
                {kpis.unique_companies} companies · {kpis.booked} booked
              </div>
            </div>
          )}

          <label className="sidebar-identity" title="Pre-fills Handled By when logging calls">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--nav-muted)' }}>
              <UserCheck size={14} /> Acting as
            </span>
            <select value={currentUser} onChange={(e) => handleUserChange(e.target.value)}>
              {Array.from(new Set(['Sarah', 'Dolly', 'Monica', 'Kavita', 'Kaushik', ...(lookups?.people || [])])).map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="search-box" data-tour="search">
            <Search size={16} className="search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              aria-label="Search companies, contacts, phones, emails, cities, or managers"
              placeholder="Search company, person, phone, email, city… (press /)"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                if (activeTab !== 'directory') setActiveTab('directory');
              }}
            />
            <kbd className="kbd-hint" aria-hidden="true">/</kbd>
          </div>

          <div className="topbar-right">
            <div className="zoom-pill" role="group" aria-label="Interface zoom">
              <button
                type="button"
                className="btn btn-icon"
                aria-label="Zoom out interface"
                title="Zoom out"
                disabled={zoomPct <= 90}
                onClick={() => setZoomPct((z) => clampZoom(z - 10))}
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                className="zoom-reset-btn"
                title="Reset zoom to 100%"
                onClick={() => setZoomPct(100)}
              >
                {zoomPct}%
              </button>
              <button
                type="button"
                className="btn btn-icon"
                aria-label="Zoom in interface"
                title="Zoom in"
                disabled={zoomPct >= 120}
                onClick={() => setZoomPct((z) => clampZoom(z + 10))}
              >
                <ZoomIn size={14} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTourOpen(true)}
              title="Interactive introduction tour"
            >
              <Compass size={15} /> Guide
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setActiveTab('sheet')}
            >
              <FileSpreadsheet size={15} /> Excel Sheet
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setContactModal({ open: true, contact: null })}
            >
              <Plus size={15} /> Add contact
            </button>
          </div>
        </header>

        <main className="page-content">
          {activeTab === 'overview' && (
            <OverviewTab
              kpis={kpis}
              currentUser={currentUser}
              onFilterDirectory={(patch) => {
                setQuery('');
                setFilterIntent({ ...patch, _nonce: Date.now() });
                setActiveTab('directory');
              }}
              onOpenSheet={(sheet) => {
                setActiveSheet(sheet);
                setActiveTab('sheet');
              }}
              onOpenImport={() => setActiveTab('import')}
              onAddContact={() => setContactModal({ open: true, contact: null })}
              onOpenCompany={(id) => setDrawerCompanyId(id)}
              onStartTour={() => setTourOpen(true)}
            />
          )}

          {activeTab === 'directory' && (
            <DirectoryTab
              query={query}
              filterIntent={filterIntent}
              lookups={lookups}
              refreshVersion={refreshVersion}
              onClearQuery={() => setQuery('')}
              onOpenCompany={(id) => setDrawerCompanyId(id)}
              showToast={showToast}
            />
          )}

          {activeTab === 'sheet' && (
            <ExcelSheetTab
              activeSheet={activeSheet}
              onSelectSheet={setActiveSheet}
              lookups={lookups}
              refreshToken={refreshVersion}
              onOpenCompany={(id) => setDrawerCompanyId(id)}
              onDataChanged={reloadWorkspace}
              showToast={showToast}
            />
          )}

          {activeTab === 'import' && (
            <ImportExportTab onDataChanged={reloadWorkspace} showToast={showToast} />
          )}
        </main>
      </div>

      <CompanyDrawer
        companyId={drawerCompanyId}
        currentUser={currentUser}
        onUserUsed={handleUserChange}
        onClose={() => setDrawerCompanyId(null)}
        onEditContact={(c) => setContactModal({ open: true, contact: c })}
        onDataChanged={reloadWorkspace}
        showToast={showToast}
      />

      <ContactModal
        open={contactModal.open}
        initialContact={contactModal.contact}
        onClose={() => setContactModal({ open: false, contact: null })}
        onSaved={reloadWorkspace}
        showToast={showToast}
      />

      <GuidedTour
        open={tourOpen}
        onClose={() => {
          setTourOpen(false);
          localStorage.setItem('angsana_tour_seen', '1');
        }}
        onNavigateTab={setActiveTab}
      />

      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">{t.message}</div>
        ))}
      </div>
    </div>
  );
}
