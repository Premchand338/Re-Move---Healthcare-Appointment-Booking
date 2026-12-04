import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '../../lib/api';
import { card, input, Notice, PageHeader } from './shared';

type Service = { id: string; name: string; description: string | null; durationMinutes: number; price: string; mode: 'clinic' | 'home' | 'tele' | null; active: boolean };
type Draft = { name: string; durationMinutes: string; price: string; mode: 'clinic' | 'home' | 'tele' };
const EMPTY: Draft = { name: '', durationMinutes: '45', price: '', mode: 'clinic' };
const MODE = { clinic: 'At clinic', home: 'Home visit', tele: 'Video call' } as const;

/** What patients can book. Online booking uses the active service named "consultation" first. */
export function ServicesPage() {
  const [rows, setRows] = useState<Service[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [editing, setEditing] = useState<{ id: string; durationMinutes: string; price: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => api.get<Service[]>('/services/all').then(setRows).catch((e: Error) => setError(e.message));
  useEffect(() => { load(); }, []);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try { await fn(); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong'); } finally { setBusy(false); }
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      await api.post('/services', { name: draft.name.trim(), durationMinutes: Number(draft.durationMinutes), price: Number(draft.price), mode: draft.mode });
      setDraft(EMPTY);
    });
  };
  const save = () => editing && run(async () => {
    await api.patch(`/services/${editing.id}`, { durationMinutes: Number(editing.durationMinutes), price: Number(editing.price) });
    setEditing(null);
  });
  const toggle = (s: Service) => run(() => (s.active ? api.delete(`/services/${s.id}`) : api.patch(`/services/${s.id}`, { active: true })));

  return (
    <div className="px-4 py-8 sm:px-8">
      <PageHeader title="Services" subtitle="Online booking uses the active service with “consultation” in its name." />

      <form onSubmit={add} className={`${card} mb-6 grid gap-3 p-4 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] sm:items-end`}>
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Name<input required maxLength={120} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Initial consultation" className={input} /></label>
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Minutes<input required type="number" min={5} max={240} value={draft.durationMinutes} onChange={(e) => setDraft({ ...draft, durationMinutes: e.target.value })} className={input} /></label>
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Price (₹)<input required type="number" min={0} step={50} value={draft.price} onChange={(e) => setDraft({ ...draft, price: e.target.value })} className={input} /></label>
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Where
          <select value={draft.mode} onChange={(e) => setDraft({ ...draft, mode: e.target.value as Draft['mode'] })} className={input}>
            {Object.entries(MODE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <button type="submit" disabled={busy} className="ui-btn ui-btn-primary ui-btn-small justify-center disabled:opacity-50"><Plus size={14} />Add service</button>
      </form>

      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      {rows === null ? <Notice>Loading services…</Notice> : rows.length === 0 ? <Notice>No services yet. Add an initial consultation so patients can book online.</Notice> : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="border-b border-[#E3DED3] font-clinical-mono text-[11px] uppercase tracking-wide text-neutral-500">
              <tr><th className="px-4 py-3">Service</th><th className="px-4 py-3">Minutes</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Where</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {rows.map((s) => {
                const isEditing = editing?.id === s.id;
                return (
                  <tr key={s.id} className={s.active ? '' : 'text-neutral-400'}>
                    <td className="px-4 py-3 font-medium">{s.name}{!s.active && <span className="ml-2 text-xs font-normal">(off)</span>}</td>
                    <td className="px-4 py-3">{isEditing ? <input aria-label={`Minutes for ${s.name}`} type="number" min={5} max={240} value={editing.durationMinutes} onChange={(e) => setEditing({ ...editing, durationMinutes: e.target.value })} className={`${input} w-20`} /> : s.durationMinutes}</td>
                    <td className="px-4 py-3">{isEditing ? <input aria-label={`Price for ${s.name}`} type="number" min={0} step={50} value={editing.price} onChange={(e) => setEditing({ ...editing, price: e.target.value })} className={`${input} w-24`} /> : `₹${Number(s.price).toLocaleString('en-IN')}`}</td>
                    <td className="px-4 py-3">{s.mode ? MODE[s.mode] : '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex gap-1.5">
                        {isEditing ? (
                          <>
                            <button type="button" disabled={busy} onClick={save} className="rounded-lg bg-[#181816] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-50">Save</button>
                            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-[#E3DED3] px-2.5 py-1 text-xs font-medium">Cancel</button>
                          </>
                        ) : (
                          <>
                            {s.active && <button type="button" onClick={() => setEditing({ id: s.id, durationMinutes: String(s.durationMinutes), price: String(Number(s.price)) })} className="rounded-lg border border-[#E3DED3] px-2.5 py-1 text-xs font-medium hover:bg-[#EFECE3]">Edit</button>}
                            <button type="button" disabled={busy} onClick={() => toggle(s)} className={`rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${s.active ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-[#1F4E45]/30 text-[#1F4E45] hover:bg-[#1F4E45]/5'}`}>{s.active ? 'Turn off' : 'Turn on'}</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
