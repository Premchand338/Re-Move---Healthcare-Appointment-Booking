import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, X } from 'lucide-react';
import { api } from '../lib/api';
import { AppointmentRow, card, formatWhen, input, istDay, istToIso, Notice, StatusPill } from './admin/shared';

const CLINIC_SLOTS = ['10:00 AM', '12:00 PM', '4:00 PM', '6:30 PM'];
const indiaDate = (days: number) => new Date(Date.now() + 330 * 60_000 + days * 86_400_000).toISOString().slice(0, 10);

/** A patient's own bookings: see them, cancel, or move to another date and time. */
export function MyAppointmentsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<AppointmentRow[] | null>(null);
  const [slots, setSlots] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [moving, setMoving] = useState<{ id: string; date: string; slot: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get<AppointmentRow[]>('/appointments').then(setRows).catch((e: Error) => setError(e.message));
  useEffect(() => {
    load();
    api.get<{ id: string; availableSlots?: string[] }[]>('/therapists')
      .then((list) => setSlots(Object.fromEntries(list.map((t) => [String(t.id), t.availableSlots?.length ? t.availableSlots : CLINIC_SLOTS]))))
      .catch(() => {});
  }, []);

  const now = Date.now();
  const upcoming = (rows ?? []).filter((a) => a.status === 'booked' && new Date(a.appointmentAt).getTime() >= now);
  const past = (rows ?? []).filter((a) => !upcoming.includes(a)).reverse();

  const act = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try { await fn(); await load(); setNotice(done); setMoving(null); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); } finally { setBusy(false); }
  };
  const cancel = (a: AppointmentRow) => {
    if (!window.confirm(`Cancel your appointment on ${formatWhen(a.appointmentAt)}?`)) return;
    act(() => api.delete(`/appointments/${a.id}`), 'Appointment cancelled.');
  };
  const reschedule = (a: AppointmentRow) => {
    if (!moving) return;
    const iso = istToIso(moving.date, moving.slot);
    if (!iso) return setError('Choose a valid date and time.');
    act(() => api.patch(`/appointments/${a.id}`, { appointmentAt: iso }), `Moved to ${formatWhen(iso)}.`);
  };

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial-serif text-3xl font-bold text-[#181816]">My appointments</h1>
          <p className="mt-1 text-sm text-neutral-600">Times are India time. To change something else, request a call back.</p>
        </div>
        <button type="button" onClick={() => navigate('/')} className="ui-btn ui-btn-primary ui-btn-small">Book another</button>
      </div>

      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      {notice && <div className="mb-4"><Notice>{notice}</Notice></div>}

      {rows === null ? <Notice>Loading your appointments…</Notice> : rows.length === 0 ? (
        <Notice>You have no appointments yet. Use “Book a consultation” on the home page.</Notice>
      ) : (
        <>
          <h2 className="mb-3 font-clinical-mono text-xs font-bold uppercase tracking-wider text-neutral-500">Upcoming</h2>
          {upcoming.length === 0 ? <p className="mb-8 text-sm text-neutral-500">Nothing booked.</p> : (
            <ul className="mb-8 grid gap-3">
              {upcoming.map((a) => (
                <li key={a.id} className={`${card} p-4`}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold">{formatWhen(a.appointmentAt)}</div>
                      <div className="text-sm text-neutral-600">{a.therapistName} · {a.serviceName} · {a.durationMinutes} min</div>
                      <div className="mt-1 font-clinical-mono text-[11px] text-neutral-400">Ref #RM-{a.id}</div>
                    </div>
                    {moving?.id !== a.id && (
                      <div className="flex gap-2">
                        <button type="button" disabled={busy} onClick={() => setMoving({ id: a.id, date: istDay(a.appointmentAt) > indiaDate(0) ? istDay(a.appointmentAt) : indiaDate(1), slot: '' })} className="inline-flex items-center gap-1 rounded-lg border border-[#E3DED3] px-3 py-1.5 text-sm font-medium hover:bg-[#EFECE3] disabled:opacity-50"><CalendarClock size={14} />Change time</button>
                        <button type="button" disabled={busy} onClick={() => cancel(a)} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"><X size={14} />Cancel</button>
                      </div>
                    )}
                  </div>
                  {moving?.id === a.id && (
                    <div className="mt-4 grid gap-3 border-t border-[#EFECE3] pt-4">
                      <label className="grid gap-1 text-xs font-medium text-neutral-600 sm:w-60">New date
                        <input type="date" min={indiaDate(1)} max={indiaDate(60)} value={moving.date} onChange={(e) => setMoving({ ...moving, date: e.target.value })} className={input} />
                      </label>
                      <div role="group" aria-label="New time" className="flex flex-wrap gap-2">
                        {(slots[String(a.therapistId)] ?? CLINIC_SLOTS).map((s) => (
                          <button key={s} type="button" aria-pressed={moving.slot === s} onClick={() => setMoving({ ...moving, slot: s })} className={`rounded-lg border px-3 py-1.5 text-sm ${moving.slot === s ? 'border-[#8C3B2F] bg-[#8C3B2F] text-white' : 'border-[#E3DED3] hover:bg-[#EFECE3]'}`}>{s}</button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <button type="button" disabled={busy || !moving.slot} onClick={() => reschedule(a)} className="ui-btn ui-btn-primary ui-btn-small disabled:opacity-50">Confirm new time</button>
                        <button type="button" onClick={() => setMoving(null)} className="rounded-lg border border-[#E3DED3] px-3 py-1.5 text-sm">Keep current time</button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          <h2 className="mb-3 font-clinical-mono text-xs font-bold uppercase tracking-wider text-neutral-500">Past and cancelled</h2>
          {past.length === 0 ? <p className="text-sm text-neutral-500">None yet.</p> : (
            <ul className="grid gap-2">
              {past.map((a) => (
                <li key={a.id} className={`${card} flex flex-wrap items-center justify-between gap-3 p-3 text-sm`}>
                  <span><b className="font-medium">{formatWhen(a.appointmentAt)}</b> · {a.therapistName}</span>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
