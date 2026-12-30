import React, { useEffect, useState } from 'react';
import {
  Building2, CalendarClock, CheckCircle2, Compass, FileSpreadsheet,
  PhoneOutgoing, Users, ArrowRight, PieChart, Sparkles, Plus, UploadCloud
} from 'lucide-react';
import { apiClient } from '../api/client.js';
import { StatusBadge } from './StatusBadge.jsx';
import { PipelineChart } from './PipelineChart.jsx';
import { formatShortDate } from '../utils/format.js';

function useCountUp(target, duration = 550) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const end = Number(target) || 0;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || end === 0) {
      setVal(end);
      return;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(end * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

function getInitials(name) {
  return String(name || 'U')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function OverviewTab({
  kpis,
  currentUser,
  onFilterDirectory,
  onOpenSheet,
  onOpenImport,
  onAddContact,
  onOpenCompany,
  onStartTour
}) {
  const [followups, setFollowups] = useState([]);

  useEffect(() => {
    let active = true;
    apiClient.listContacts({ booking_status: 'follow_up_later', limit: 6, sort: 'last_contacted_at', dir: 'asc' })
      .then((res) => {
        if (active) setFollowups(res.contacts || []);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [kpis]);

  const totalContacts = useCountUp(kpis?.total_contacts || 0);
  const uniqueCompanies = useCountUp(kpis?.unique_companies || 0);
  const bookedCount = useCountUp(kpis?.booked || 0);
  const openCount = useCountUp(kpis?.open_inquiries || 0);
  const followupCount = useCountUp(kpis?.follow_ups || 0);

  if (!kpis) {
    return <div className="muted">Loading dashboard widgets…</div>;
  }

  return (
    <div className="anim-tab">
      {/* Resort Hero Command Banner */}
      <section className="hero-banner" aria-label="Welcome and quick actions">
        <svg className="hero-art" viewBox="0 0 1200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <radialGradient id="sunGlow" cx="82%" cy="42%" r="32%">
              <stop offset="0%" stopColor="#D99A00" stopOpacity="0.48" />
              <stop offset="60%" stopColor="#D99A00" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#D99A00" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="280" fill="url(#sunGlow)" />
          <circle cx="990" cy="118" r="46" fill="#D99A00" fillOpacity="0.28" />
          <path d="M0 215 Q 240 175 490 210 T 980 198 T 1200 215 L1200 280 L0 280 Z" fill="#1B6E86" fillOpacity="0.24" />
          <path d="M0 238 Q 310 210 640 236 T 1200 228 L1200 280 L0 280 Z" fill="#0A2026" fillOpacity="0.35" />
          <path d="M1060 220 C1050 155, 1095 110, 1140 92 C1102 125, 1085 168, 1078 220 Z" fill="#0A2026" fillOpacity="0.38" />
          <path d="M1065 138 C1020 112, 972 115, 945 128 C988 126, 1026 136, 1062 152 Z" fill="#0A2026" fillOpacity="0.32" />
        </svg>

        <div className="hero-content">
          <div className="hero-kicker">
            <Sparkles size={13} /> Angsana Sales Desk · Local Workspace
          </div>
          <h2 className="hero-title">
            Welcome back, {currentUser}. {kpis.open_inquiries} open inquiries active.
          </h2>
          <p className="hero-sub">
            {kpis.unique_companies} companies tracked across {kpis.by_source_sheet?.length || 0} workbook tabs
            {kpis.overdue_follow_ups > 0 ? ` · ${kpis.overdue_follow_ups} overdue follow-ups need attention` : ''}.
          </p>
        </div>

        <div className="hero-actions">
          <button type="button" className="btn btn-gold" onClick={onAddContact}>
            <Plus size={15} /> Add lead
          </button>
          <button type="button" className="btn btn-glass" onClick={() => onOpenSheet('')}>
            <FileSpreadsheet size={15} /> Excel Sheet
          </button>
          <button type="button" className="btn btn-glass" onClick={onOpenImport}>
            <UploadCloud size={15} /> Import .xlsx
          </button>
          <button type="button" className="btn btn-glass" onClick={onStartTour}>
            <Compass size={15} /> 60s Tour
          </button>
        </div>
      </section>

      {/* KPI Strip */}
      <div className="kpi-grid" data-tour="kpis">
        <button type="button" className="kpi-card" onClick={() => onFilterDirectory({ booking_status: '' })}>
          <div className="kpi-top">
            <span>Total contacts</span>
            <span className="kpi-icon-badge kpi-icon-lagoon"><Users size={15} strokeWidth={2} /></span>
          </div>
          <div className="kpi-val">{totalContacts}</div>
        </button>

        <button type="button" className="kpi-card" onClick={() => onFilterDirectory({ booking_status: '' })}>
          <div className="kpi-top">
            <span>Unique companies</span>
            <span className="kpi-icon-badge kpi-icon-ink"><Building2 size={15} strokeWidth={2} /></span>
          </div>
          <div className="kpi-val">{uniqueCompanies}</div>
        </button>

        <button type="button" className="kpi-card" onClick={() => onFilterDirectory({ booking_status: 'booked' })}>
          <div className="kpi-top">
            <span>Booked</span>
            <span className="kpi-icon-badge kpi-icon-booked"><CheckCircle2 size={15} strokeWidth={2} /></span>
          </div>
          <div className="kpi-val">{bookedCount}</div>
        </button>

        <button type="button" className="kpi-card" onClick={() => onFilterDirectory({ booking_status: 'open' })}>
          <div className="kpi-top">
            <span>Open inquiries</span>
            <span className="kpi-icon-badge kpi-icon-lagoon"><PhoneOutgoing size={15} strokeWidth={2} /></span>
          </div>
          <div className="kpi-val">{openCount}</div>
        </button>

        <button type="button" className="kpi-card" onClick={() => onFilterDirectory({ booking_status: 'follow_up_later' })}>
          <div className="kpi-top">
            <span>Follow-ups</span>
            <span className="kpi-icon-badge kpi-icon-marigold"><CalendarClock size={15} strokeWidth={2} /></span>
          </div>
          <div className="kpi-val">{followupCount}</div>
          {kpis.overdue_follow_ups > 0 && (
            <span className="kpi-badge-warn">{kpis.overdue_follow_ups} overdue</span>
          )}
        </button>
      </div>

      {/* Main Bento Widgets Grid */}
      <div className="widgets-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Widget 1: Animated Pipeline Donut Chart */}
          <section className="widget-card" aria-label="Pipeline conversion chart">
            <div className="widget-head">
              <h2>
                <span className="widget-icon-pill"><PieChart size={15} strokeWidth={2} /></span>
                Pipeline Distribution
              </h2>
              <span className="muted">Click any slice to filter</span>
            </div>
            <PipelineChart
              kpis={kpis}
              onSelectSegment={(key) => {
                const map = {
                  booked: 'booked',
                  open_inquiries: 'open',
                  follow_ups: 'follow_up_later',
                  lost: 'lost'
                };
                onFilterDirectory({ booking_status: map[key] || '' });
              }}
            />
          </section>

          {/* Widget 2: Follow-ups Queue */}
          <section className="widget-card" aria-label="Follow-up queue widget">
            <div className="widget-head">
              <h2>
                <span className="widget-icon-pill marigold"><CalendarClock size={15} strokeWidth={2} /></span>
                Follow-up Queue
              </h2>
              <button
                type="button"
                className="btn btn-link btn-sm"
                onClick={() => onFilterDirectory({ booking_status: 'follow_up_later' })}
              >
                View all <ArrowRight size={14} className="m-arrow" />
              </button>
            </div>
            <div className="ledger-list">
              {followups.length === 0 ? (
                <p className="muted">No contacts currently marked Follow-up later.</p>
              ) : followups.map((c) => (
                <div
                  key={c.id}
                  className="followup-row"
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenCompany(c.company_id)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onOpenCompany(c.company_id)}
                >
                  <div>
                    <strong>{c.company_name}</strong>
                    <div className="muted">
                      {c.full_name || 'Company contact'} · {c.account_manager || 'Unassigned'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <StatusBadge status={c.booking_status} />
                    <div className="muted" style={{ fontSize: '0.75rem', marginTop: 3 }}>
                      Next: {formatShortDate(c.next_followup_at)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Widget 3: Account Manager Leaderboard */}
          <section className="widget-card" aria-label="Account manager leaderboard">
            <div className="widget-head">
              <h2>
                <span className="widget-icon-pill"><Users size={15} strokeWidth={2} /></span>
                Account Manager Leaderboard
              </h2>
            </div>
            <div className="ledger-list">
              {(kpis.by_account_manager || []).map((m) => {
                const total = Math.max(m.total || 1, 1);
                const bookedPct = Math.round(((m.booked || 0) / total) * 100);
                const openPct = Math.round(((m.open || 0) / total) * 100);
                return (
                  <div
                    key={m.account_manager}
                    className="mgr-bar-row"
                    role="button"
                    tabIndex={0}
                    onClick={() => onFilterDirectory({
                      account_manager: m.account_manager === 'Unassigned' ? '' : m.account_manager
                    })}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onFilterDirectory({
                      account_manager: m.account_manager === 'Unassigned' ? '' : m.account_manager
                    })}
                  >
                    <div className="avatar-badge" aria-hidden="true">{getInitials(m.account_manager)}</div>
                    <div style={{ flex: 1 }}>
                      <div className="mgr-bar-top">
                        <span>{m.account_manager}</span>
                        <span className="muted">{m.booked} booked · {m.open} open ({bookedPct}% win)</span>
                      </div>
                      <div className="bar-track" aria-hidden="true">
                        <div className="bar-booked" style={{ width: `${bookedPct}%` }} />
                        <div className="bar-open" style={{ width: `${openPct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Widget 4: Source Sheet Deck */}
          <section className="widget-card" aria-label="Workbook tabs widget">
            <div className="widget-head">
              <h2>
                <span className="widget-icon-pill"><FileSpreadsheet size={15} strokeWidth={2} /></span>
                Workbook Tabs
              </h2>
              <button type="button" className="btn btn-link btn-sm" onClick={() => onOpenSheet('')}>
                Open Excel view <ArrowRight size={14} className="m-arrow" />
              </button>
            </div>
            <div className="sheet-pill-grid">
              {(kpis.by_source_sheet || []).map((s) => (
                <button
                  key={s.source_sheet}
                  type="button"
                  className="sheet-widget-tile"
                  onClick={() => onOpenSheet(s.source_sheet === 'Direct' ? '' : s.source_sheet)}
                >
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{s.source_sheet}</div>
                  <div className="muted" style={{ fontSize: '0.78rem', marginTop: 2 }}>
                    {s.total} rows · {s.booked} booked
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
