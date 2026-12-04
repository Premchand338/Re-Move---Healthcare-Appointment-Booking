import React, { useEffect, useState } from 'react';
import { Phone, Search } from 'lucide-react';
import { api } from '../../lib/api';
import { card, input, Notice, PageHeader } from './shared';

type PatientRow = { id: string; fullName: string; phone: string; email: string | null; createdAt: string };

export function PatientsPage() {
  const [rows, setRows] = useState<PatientRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => { api.get<PatientRow[]>('/patients').then(setRows).catch((e: Error) => setError(e.message)); }, []);

  const needle = q.trim().toLowerCase();
  const shown = (rows ?? []).filter((p) => !needle || `${p.fullName} ${p.phone} ${p.email ?? ''}`.toLowerCase().includes(needle));

  return (
    <div className="px-4 py-8 sm:px-8">
      <PageHeader
        title="Patients"
        subtitle={rows ? `${rows.length} registered` : undefined}
        action={
          <label className="relative">
            <span className="sr-only">Search patients</span>
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone or email" className={`${input} w-64 pl-9`} />
          </label>
        }
      />
      {error && <div className="mb-4"><Notice kind="error">{error}</Notice></div>}
      {rows === null ? <Notice>Loading patients…</Notice> : shown.length === 0 ? <Notice>{needle ? 'No patients match your search.' : 'No patients yet. They appear here when someone signs up or books.'}</Notice> : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-[#E3DED3] font-clinical-mono text-[11px] uppercase tracking-wide text-neutral-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Mobile</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Joined</th></tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE3]">
              {shown.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">{p.fullName}</td>
                  <td className="px-4 py-3">{p.phone ? <a href={`tel:${p.phone}`} className="inline-flex items-center gap-1 text-[#1F4E45] hover:underline"><Phone size={12} />{p.phone}</a> : '—'}</td>
                  <td className="px-4 py-3 text-neutral-600">{p.email ?? '—'}</td>
                  <td className="px-4 py-3 text-neutral-600">{new Date(p.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
