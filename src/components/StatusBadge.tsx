import React from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  SearchCheck,
  Wrench,
} from 'lucide-react';
import type { ComplaintStatus } from '../types/civic';

const STATUS_META: Record<
  ComplaintStatus,
  { label: string; classes: string; icon: React.ReactNode }
> = {
  SUBMITTED: {
    label: 'Submitted',
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    icon: <SearchCheck className="h-3.5 w-3.5 shrink-0" />,
  },
  IN_PROGRESS: {
    label: 'In Progress',
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    icon: <Wrench className="h-3.5 w-3.5 shrink-0" />,
  },
  COMPLETED: {
    label: 'Completed',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />,
  },
  REJECTED: {
    label: 'Rejected',
    classes: 'bg-red-50 text-red-800 border-red-200',
    icon: <Ban className="h-3.5 w-3.5 shrink-0" />,
  },
};

export function StatusBadge({ status }: { status: ComplaintStatus | string }) {
  const meta = STATUS_META[status as ComplaintStatus] ?? {
    label: status || 'Submitted',
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    icon: <Clock className="h-3.5 w-3.5 shrink-0" />,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${meta.classes}`}
    >
      {meta.icon}
      <span>{meta.label}</span>
    </span>
  );
}
