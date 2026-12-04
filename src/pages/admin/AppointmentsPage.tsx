import React, { useEffect, useMemo, useState } from 'react';
import { Phone, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { AppointmentRow, card, formatWhen, input, istDay, Notice, PageHeader, StatusPill, Tabs, todayIST } from './shared';

type View = 'today' | 'upcoming' | 'past' | 'cancelled';

export function AppointmentsPage() {
  const [rows, setRows] = useState<AppointmentRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('today');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => api.get<AppointmentRow[]>('/appointments').then(setRows).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, []);

  const today = todayIST();
  const groups = useMemo(() => {
    const list = rows ?? [];
    const now = Date.now();
    return {
      today: list.filter((a) => istDay(a.appointmentAt) === today && a.status !== 'cancelled'),
      upcoming: list.filter((a) => a.status === 'booked' && new Date(a.appointmentAt).getTime() >= now),
      past: list.filter((a) => a.status !== 'cancelled' && (a.status !== 'booked' || new Date(a.appointmentAt).getTime() < now)).reverse(),
      cancelled: list.filter((a) => a.status === 'cancelled').reverse(),
    };
  }, [rows, today]);

  const needle = q.trim().toLowerCase();
  const shown = groups[view].filter((a) => !needle || `${a.patientName} ${a.patientPhone} ${a.therapistName}`.toLowerCase().includes(needle));

  const setStatus = async (a: AppointmentRow, status: AppointmentRow['status']) => {
    if (status === 'cancelled' && !window.confirm(`Cancel ${a.patientName}'s appointment on ${formatWhen(a.appointmentAt)}?`)) return;
    setBusy(a.id);
    setError(null);
    try {
      await api.patch(`/appointments/${a.id}`, { status });
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the appointment');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="px-4 py-8 sm:px-8">
      <PageHeader title="Appointments" subtitle="Times are India time. Mark visits completed or no-show after the session." />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Tabs<View> value={view} onChange={setView} items={[['today', 'Today', groups.today.length], ['upcoming', 'Upcoming', groups.upcoming.length], ['past', 'Past', groups.past.length], ['cancelled', 'Cancelled', groups.cancelled.length]]} />
        <label className="relative ml-auto">
          <span className="sr-only">Search appointments</span>
          <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Patient, phone or therapist" className={`${input} w-64 pl-9`} />
        </label>
      </div>
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      {rows === null ? <Notice>Loading appointments…</Notice> : shown.length === 0 ? (
        <Notice>{needle ? 'No appointments match your search.' : view === 'today' ? 'No appointments today.' : 'Nothing here yet.'}</Notice>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-[#E3DED3] font-clinical-mono text-[11px] uppercase tracking-wide text-neutral-500">
              <tr><th className="px-4 py-3">When</th><th className="px-4 py-3">Patient</th><th className="px-4 py-3">Physiotherapist</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {shown.map((a) => (
                <tr key={a.id} className="align-top">
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{formatWhen(a.appointmentAt)}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{a.patientName}</div>
                    {a.patientPhone && <a href={`tel:${a.patientPhone}`} className="inline-flex items-center gap-1 text-xs text-[#1F4E45] hover:underline"><Phone size={11} />{a.patientPhone}</a>}
                    {a.patientNote && <div className="mt-1 max-w-xs text-xs text-neutral-500">“{a.patientNote}”</div>}
                  </td>
                  <td className="px-4 py-3">{a.therapistName}</td>
                  <td className="px-4 py-3">{a.serviceName}<div className="text-xs text-neutral-500">{a.durationMinutes} min</div></td>
                  <td className="px-4 py-3"><StatusPill status={a.status} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {a.status === 'booked' && (
                      <div className="inline-flex gap-1.5">
                        <button type="button" disabled={busy === a.id} onClick={() => setStatus(a, 'completed')} className="rounded-lg border border-[#1F4E45]/30 px-2.5 py-1 text-xs font-medium text-[#1F4E45] hover:bg-[#1F4E45]/5 disabled:opacity-50">Completed</button>
                        <button type="button" disabled={busy === a.id} onClick={() => setStatus(a, 'no_show')} className="rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-50">No-show</button>
                        <button type="button" disabled={busy === a.id} onClick={() => setStatus(a, 'cancelled')} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">Cancel</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
