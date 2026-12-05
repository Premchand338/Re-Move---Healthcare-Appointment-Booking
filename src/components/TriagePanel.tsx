import { useEffect, useState } from 'react';
import { AlertTriangle, Phone, Sparkles } from 'lucide-react';
import { api } from '../lib/api';
import { TRIAGE_TEXT_MAX, TRIAGE_TEXT_MIN, type TriageResult } from '../../shared/triageOptions';

const DURATION_LABEL: Record<string, string> = { acute: 'under 2 weeks', subacute: '2–12 weeks', chronic: 'over 3 months', recurrent: 'comes and goes' };
const AREA_LABEL: Record<string, string> = { knee: 'Knee', spine: 'Lower back', shoulder: 'Shoulder', hip: 'Hip & groin', ankle: 'Ankle & foot', cervical: 'Neck' };

type Props = {
  loggedIn: boolean;
  result: TriageResult | null;
  onResult: (r: TriageResult | null) => void;
  onLogin: () => void;
};

/**
 * Optional "describe it in your own words" box at the top of step 1. The AI fills steps 1–3 from
 * the description; the patient can change everything. Hidden when the clinic has no AI key.
 */
export function TriagePanel({ loggedIn, result, onResult, onLogin }: Props) {
  const [enabled, setEnabled] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ enabled: boolean }>('/triage/status').then((s) => setEnabled(s.enabled)).catch(() => setEnabled(false));
  }, []);

  if (!enabled) return null;

  if (!loggedIn) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3DED3] bg-white p-4 text-xs text-[#5A5750]">
        <span className="flex items-center gap-2"><Sparkles size={15} className="text-[#8C3B2F]" />Prefer to describe it in your own words? Log in and we will fill the form for you.</span>
        <button type="button" onClick={onLogin} className="ui-btn ui-btn-secondary ui-btn-small">Log in</button>
      </div>
    );
  }

  if (result?.urgency === 'emergency') {
    return (
      <div role="alert" className="mb-5 rounded-2xl border-2 border-red-300 bg-red-50 p-5 text-sm text-red-900">
        <p className="flex items-center gap-2 font-bold"><AlertTriangle size={18} />Please don't wait for a physiotherapy visit</p>
        <p className="mt-2">What you described can be a sign of something that needs a doctor today:</p>
        <ul className="mt-2 list-disc pl-5">{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        <p className="mt-3 flex items-center gap-2 font-semibold"><Phone size={15} />Call 112 or go to the nearest hospital emergency department.</p>
        <button type="button" onClick={() => onResult(null)} className="mt-4 text-xs font-semibold underline underline-offset-2">I described it wrongly, let me edit</button>
      </div>
    );
  }

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      onResult(await api.post<TriageResult>('/triage', { text }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI help is not available right now. Please pick the options below.');
    } finally {
      setBusy(false);
    }
  };

  const filled = result && [
    result.bodyPart && AREA_LABEL[result.bodyPart],
    result.painDuration && DURATION_LABEL[result.painDuration],
    result.painScale !== null && `pain ${result.painScale}/10`,
  ].filter(Boolean).join(' · ');

  return (
    <div className="mb-5 rounded-2xl border border-[#8C3B2F]/25 bg-white p-4">
      <label htmlFor="triage-text" className="flex items-center gap-2 text-xs font-bold text-[#1F1F1F]">
        <Sparkles size={15} className="text-[#8C3B2F]" />Describe it in your own words <span className="font-normal text-[#7A766E]">(optional, English or Hinglish)</span>
      </label>
      <textarea
        id="triage-text"
        rows={3}
        maxLength={TRIAGE_TEXT_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="e.g. seedhi utarte waqt ghutne mein dard, 3 hafte se, football ke baad shuru hua"
        className="mt-2 w-full rounded-xl border border-[#E3DED3] bg-[#F7F4EE] p-3 text-sm text-[#1F1F1F] placeholder:text-[#9A968C] focus:border-[#8C3B2F] focus:outline-none"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-[#7A766E]">Sent to an AI service to fill the form, not stored. No names or phone numbers please. Not a diagnosis.</p>
        <button type="button" disabled={busy || text.trim().length < TRIAGE_TEXT_MIN} onClick={submit} className="ui-btn ui-btn-primary ui-btn-small disabled:opacity-50">
          {busy ? 'Reading…' : 'Fill the form for me'}
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-xs text-red-700">{error}</p>}
      {result && (
        <p role="status" className="mt-3 rounded-xl bg-[#1F4E45]/8 px-3 py-2 text-xs text-[#1F4E45]">
          {filled ? <>Filled from your description: <strong>{filled}</strong>. Please check each step and change anything that is wrong.</> : 'We could not tell much from that. Please pick the options below.'}
        </p>
      )}
    </div>
  );
}

/** Shown on every step when a doctor should check first; booking is still allowed. */
export function DoctorFirstBanner({ reasons }: { reasons: string[] }) {
  return (
    <div role="note" className="mb-4 flex gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900">
      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
      <div>
        <strong>Please see a doctor before or alongside physiotherapy.</strong> You mentioned: {reasons.join('; ').toLowerCase()}. You can still book; tell your physiotherapist about this at the visit.
      </div>
    </div>
  );
}
