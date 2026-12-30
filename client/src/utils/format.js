export const BOOKING_STATUSES = [
  { value: 'not_booked', label: 'Not booked' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'follow_up_later', label: 'Follow-up later' },
  { value: 'booked', label: 'Booked' },
  { value: 'lost', label: 'Lost' }
];

export const STATUS_LABELS = Object.fromEntries(
  BOOKING_STATUSES.map((s) => [s.value, s.label])
);

export function formatShortDate(value) {
  if (!value) return '—';
  return String(value).slice(0, 10);
}

export function buildRejectedRowsCsv(rejectedRows = []) {
  const esc = (v) => {
    const s = String(v ?? '');
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const lines = ['Tab,Row Number,Reason'];
  for (const r of rejectedRows) {
    lines.push([esc(r.tab), esc(r.rowNumber), esc(r.reason)].join(','));
  }
  return lines.join('\r\n');
}

export function clampZoom(pct) {
  return Math.min(120, Math.max(90, Number(pct) || 100));
}

export const TOUR_STEPS = [
  {
    id: 'overview-big-picture',
    tab: 'overview',
    target: null,
    mode: 'Full View',
    title: 'Welcome to Angsana Sales Desk',
    body: 'Keep all your sales leads, calls, and notes in one place on this computer.',
    tip: 'Press Next to see each part of the screen.'
  },
  {
    id: 'search-control',
    tab: 'overview',
    target: 'search',
    mode: 'Search',
    title: 'Search any company or person',
    body: 'Type a name, company, phone number, or city. You will see everyone at that company together.',
    tip: 'Press / on your keyboard anytime to search.'
  },
  {
    id: 'sidebar-controls',
    tab: 'overview',
    target: 'sidebar',
    mode: 'Menu',
    title: 'Switch views and pick your name',
    body: 'Use the menu to move between screens. Pick your name under "Acting as" before logging calls.',
    tip: 'Your name stays saved for next time.'
  },
  {
    id: 'kpis-data',
    tab: 'overview',
    target: 'kpis',
    mode: 'Summary',
    title: 'Check your numbers',
    body: 'See total leads, booked deals, and follow-ups at a glance. Click any card to filter the list.',
    tip: 'Call counts update by themselves when you log a call.'
  },
  {
    id: 'directory-drawer',
    tab: 'directory',
    target: 'directory',
    mode: 'Directory',
    title: 'Filter and open any company',
    body: 'Filter leads by manager, sheet, status, or city. Click any row to see warnings, phones, and call history.',
    tip: 'Press Esc to close the side panel.'
  },
  {
    id: 'excel-grid',
    tab: 'sheet',
    target: 'excel',
    mode: 'Excel View',
    title: 'View sheets and edit cells',
    body: 'Browse your tabs like Excel. Click "+ Insert row" to add a lead, or double-click a cell to change it.',
    tip: 'All edits save right away.'
  },
  {
    id: 'import-export',
    tab: 'import',
    target: 'import',
    mode: 'Upload & Export',
    title: 'Upload files safely',
    body: 'Drop an Excel or CSV file to preview it first. You can undo an upload anytime or export your data back to Excel.',
    tip: 'Use the - and + buttons at the top right to zoom the screen.'
  }
];
