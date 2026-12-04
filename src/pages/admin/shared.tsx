import React from 'react';

/** Appointment as returned by GET /appointments (joined read view). */
export type AppointmentRow = {
  id: string;
  patientId: string;
  therapistId: string;
  serviceId: string;
  appointmentAt: string;
  status: 'booked' | 'completed' | 'cancelled' | 'no_show';
  patientNote: string | null;
  therapistNote: string | null;
  patientName: string;
  patientPhone: string;
  therapistName: string;
  serviceName: string;
  durationMinutes: number;
};

const IST = 'Asia/Kolkata';
/** "Mon, 7 Dec · 4:00 pm" in India time, whatever the browser's timezone. */
export const formatWhen = (iso: string) => {
  const d = new Date(iso);
  const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: IST });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: IST });
  return `${day} · ${time}`;
};
/** YYYY-MM-DD of an instant, in India time. */
export const istDay = (iso: string | Date) => new Date(new Date(iso).getTime() + 330 * 60_000).toISOString().slice(0, 10);
export const todayIST = () => istDay(new Date());
/** India date + "6:30 PM" → UTC ISO string (the server stores UTC). */
export function istToIso(date: string, slot: string): string | null {
  const m = slot.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  const d = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m || !d) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  const ap = m[3]?.toLowerCase();
  if (ap === 'pm' && h !== 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return new Date(Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), h, min - 330)).toISOString();
}

const STATUS: Record<string, [string, string]> = {
  booked: ['Booked', 'bg-[#1F4E45]/10 text-[#1F4E45] border-[#1F4E45]/20'],
  completed: ['Completed', 'bg-neutral-100 text-neutral-700 border-neutral-200'],
  cancelled: ['Cancelled', 'bg-red-50 text-red-700 border-red-200'],
  no_show: ['No-show', 'bg-amber-50 text-amber-800 border-amber-200'],
  new: ['New', 'bg-[#8C3B2F]/10 text-[#8C3B2F] border-[#8C3B2F]/20'],
  contacted: ['Contacted', 'bg-[#1F4E45]/10 text-[#1F4E45] border-[#1F4E45]/20'],
  closed: ['Closed', 'bg-neutral-100 text-neutral-600 border-neutral-200'],
};
export function StatusPill({ status }: { status: string }) {
  const [label, cls] = STATUS[status] ?? [status, 'bg-neutral-100 text-neutral-700 border-neutral-200'];
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-clinical-mono font-bold uppercase tracking-wide ${cls}`}>{label}</span>;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-editorial-serif text-3xl font-bold text-[#181816]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string, number?][] }) {
  return (
    <div role="tablist" className="mb-4 flex flex-wrap gap-1 rounded-xl border border-[#E3DED3] bg-white p-1">
      {items.map(([k, label, n]) => (
        <button key={k} role="tab" type="button" aria-selected={value === k} onClick={() => onChange(k)}
          className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${value === k ? 'bg-[#181816] text-white' : 'text-[#4A4843] hover:bg-[#EFECE3]'}`}>
          {label}{n !== undefined && <span className="ml-1.5 opacity-70">{n}</span>}
        </button>
      ))}
    </div>
  );
}

export const card = 'rounded-2xl border border-[#E3DED3] bg-white';
export const input = 'rounded-xl border border-[#E3DED3] bg-white px-3 py-2 text-sm focus:border-[#8C3B2F] focus:outline-none';

export function Notice({ kind = 'info', children }: { kind?: 'info' | 'error'; children: React.ReactNode }) {
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${kind === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-[#E3DED3] bg-white text-neutral-600'}`}>{children}</p>;
}
