import React, { useEffect, useState } from 'react';
import { Phone } from 'lucide-react';
import { api } from '../../lib/api';
import { card, Notice, PageHeader, StatusPill, Tabs } from './shared';

type Inquiry = { id: string; fullName: string; phone: string; notes: string | null; status: 'new' | 'contacted' | 'closed'; createdAt: string };
type View = 'open' | 'all';

/** Call-back requests from the public "Request a call back" form. */
export function InquiriesPage() {
  const [rows, setRows] = useState<Inquiry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('open');

  const load = () => api.get<Inquiry[]>('/inquiries').then(setRows).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, []);

  const setStatus = async (i: Inquiry, status: Inquiry['status']) => {
    setError(null);
    try {
      const updated = await api.patch<Inquiry>(`/inquiries/${i.id}`, { status });
      setRows((list) => (list ?? []).map((x) => (x.id === i.id ? updated : x)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the inquiry');
    }
  };

  const open = (rows ?? []).filter((i) => i.status !== 'closed');
  const shown = view === 'open' ? open : rows ?? [];

  return (
    <div className="px-4 py-8 sm:px-8">
      <PageHeader title="Call-back requests" subtitle="Call the person, then mark the request contacted or closed." />
      <Tabs<View> value={view} onChange={setView} items={[['open', 'Open', open.length], ['all', 'All', rows?.length ?? 0]]} />
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      {rows === null ? <Notice>Loading requests…</Notice> : shown.length === 0 ? <Notice>No {view === 'open' ? 'open ' : ''}requests.</Notice> : (
        <ul className="grid gap-3">
          {shown.map((i) => (
            <li key={i.id} className={`${card} flex flex-wrap items-start justify-between gap-4 p-4`}>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><span className="font-medium">{i.fullName}</span><StatusPill status={i.status} /></div>
                <a href={`tel:${i.phone}`} className="mt-1 inline-flex items-center gap-1 text-sm text-[#1F4E45] hover:underline"><Phone size={13} />{i.phone}</a>
                {i.notes && <p className="mt-2 max-w-xl text-sm text-neutral-600">“{i.notes}”</p>}
                <p className="mt-2 font-clinical-mono text-[11px] text-neutral-400">{new Date(i.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}</p>
              </div>
              <label className="text-xs text-neutral-600">
                <span className="sr-only">Status for {i.fullName}</span>
                <select value={i.status} onChange={(e) => setStatus(i, e.target.value as Inquiry['status'])} className="rounded-lg border border-[#E3DED3] bg-white px-2.5 py-1.5 text-sm">
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
