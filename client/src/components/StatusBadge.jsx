import React from 'react';
import { CalendarClock, CheckCircle2, CircleDot, Clock, XCircle } from 'lucide-react';
import { STATUS_LABELS } from '../utils/format.js';

const STATUS_ICONS = {
  booked: CheckCircle2,
  in_progress: Clock,
  follow_up_later: CalendarClock,
  not_booked: CircleDot,
  lost: XCircle
};

export function StatusBadge({ status }) {
  const key = status || 'not_booked';
  const Icon = STATUS_ICONS[key] || CircleDot;
  return (
    <span className={`status-badge status-${key}`} style={{ gap: 5 }}>
      <Icon size={12} strokeWidth={2.2} aria-hidden="true" />
      <span>{STATUS_LABELS[key] || key}</span>
    </span>
  );
}
