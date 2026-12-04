import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, PhoneCall } from 'lucide-react';
import { api } from '../../lib/api';
import { AppointmentRow, card, formatWhen, istDay, Notice, StatusPill, todayIST } from './shared';

type InquiryRow = { id: string; fullName: string; phone: string; notes: string | null; status: string; createdAt: string };
type Data = { patients: number; therapists: number; appointments: AppointmentRow[]; inquiries: InquiryRow[] };

/** What the clinic needs today first: today's visits and new call-back requests, then totals. "Today" is India time. */
export function OverviewPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<unknown[]>('/patients'),
      api.get<unknown[]>('/therapists'),
      api.get<AppointmentRow[]>('/appointments'),
      api.get<InquiryRow[]>('/inquiries'),
    ])
      .then(([p, t, a, i]) => setData({ patients: p.length, therapists: t.length, appointments: a, inquiries: i }))
      .catch((e: Error) => setError(e.message));
  }, []);

  if (error) return <div className="px-4 py-8 sm:px-8"><Notice kind="error">{error}</Notice></div>;
  if (!data) return <div className="px-4 py-8 sm:px-8"><Notice>Loading…</Notice></div>;

  const today = todayIST();
  const todays = data.appointments.filter((a) => istDay(a.appointmentAt) === today && a.status !== 'cancelled');
  const upcoming = data.appointments.filter((a) => a.status === 'booked' && new Date(a.appointmentAt).getTime() >= Date.now()).length;
  const fresh = data.inquiries.filter((i) => i.status === 'new');
  const openRequests = data.inquiries.filter((i) => i.status !== 'closed').length;

  const Stat = ({ label, value, path }: { label: string; value: number; path: string }) => (
    <button type="button" onClick={() => navigate(path)} className={`${card} p-4 text-left hover:border-[#8C3B2F]`}>
      <div className="font-editorial-serif text-3xl font-bold text-[#181816]">{value}</div>
      <div className="mt-1 font-clinical-mono text-[11px] uppercase tracking-wider text-neutral-600">{label}</div>
    </button>
  );
  const More = ({ to }: { to: string }) => (
    <button type="button" onClick={() => navigate(to)} className="inline-flex items-center gap-1 text-sm font-medium text-[#1F4E45] hover:underline">All <ArrowRight size={13} /></button>
  );

  return (
    <div className="px-4 py-8 sm:px-8">
      <h1 className="mb-1 font-editorial-serif text-3xl font-bold text-[#181816]">Today</h1>
      <p className="mb-6 text-sm text-neutral-600">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}</p>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className={`${card} p-5`} aria-labelledby="today-appts">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="today-appts" className="font-semibold">Appointments today <span className="text-neutral-400">{todays.length}</span></h2>
            <More to="/admin/appointments" />
          </div>
          {todays.length === 0 ? <p className="text-sm text-neutral-500">No appointments today.</p> : (
            <ul className="divide-y divide-[#EFECE3]">
              {todays.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <b className="font-medium">{formatWhen(a.appointmentAt).split(' · ')[1]}</b> · {a.patientName}
                    <span className="block truncate text-xs text-neutral-500">{a.therapistName} · {a.serviceName}</span>
                  </span>
                  <StatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`${card} p-5`} aria-labelledby="new-inq">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="new-inq" className="font-semibold">New call-back requests <span className="text-neutral-400">{fresh.length}</span></h2>
            <More to="/admin/inquiries" />
          </div>
          {fresh.length === 0 ? <p className="text-sm text-neutral-500">Nobody is waiting for a call.</p> : (
            <ul className="divide-y divide-[#EFECE3]">
              {fresh.slice(0, 6).map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><b className="font-medium">{i.fullName}</b>{i.notes && <span className="block truncate text-xs text-neutral-500">{i.notes}</span>}</span>
                  <a href={`tel:${i.phone}`} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#1F4E45]/30 px-2.5 py-1 text-xs font-medium text-[#1F4E45] hover:bg-[#1F4E45]/5"><PhoneCall size={12} />{i.phone}</a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Upcoming bookings" value={upcoming} path="/admin/appointments" />
        <Stat label="Patients" value={data.patients} path="/admin/patients" />
        <Stat label="Physiotherapists" value={data.therapists} path="/admin/therapists" />
        <Stat label="Open requests" value={openRequests} path="/admin/inquiries" />
      </div>
    </div>
  );
}
