import React, { useState } from 'react';
import { ArrowRight, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api';
import type { LoginResponse } from './LoginPage';

const field =
  'w-full rounded-2xl border border-[#E3DED3] bg-[#F7F4EE] px-4 py-3 outline-none transition focus:border-[#8C3B2F] focus:ring-2 focus:ring-[#8C3B2F]/20 disabled:opacity-50';
const label = 'mb-2 block font-clinical-mono text-[11px] uppercase tracking-widest text-[#5A5750]';

/** Patient sign-up: creates the login and the patient profile, then signs in. */
export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) return setError('Use a password of at least 8 characters.');
    setBusy(true);
    try {
      const fullName = form.fullName.trim();
      const phone = form.phone.trim();
      await api.post('/auth/register', { email: form.email.trim(), password: form.password, fullName, phone });
      const data = await api.post<LoginResponse>('/auth/login', { email: form.email.trim(), password: form.password });
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('email', form.email.trim());
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="min-h-[70vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-[#E3DED3] bg-white p-8 shadow-xl shadow-[#1F1F1F]/10">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1F4E45] text-white">
            <UserRound size={24} />
          </div>
          <div>
            <span className="font-clinical-mono text-[11px] uppercase tracking-[0.24em] text-[#7A766E]">Kinetic Care</span>
            <h1 className="font-editorial-serif text-3xl font-bold text-[#181816]">Create Account</h1>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-5">
          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          <div>
            <label htmlFor="reg-name" className={label}>Full name</label>
            <input id="reg-name" type="text" required maxLength={120} autoComplete="name" value={form.fullName} onChange={set('fullName')} placeholder="e.g. Asha Patil" className={field} disabled={busy} />
          </div>
          <div>
            <label htmlFor="reg-email" className={label}>Email address</label>
            <input id="reg-email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" className={field} disabled={busy} />
          </div>
          <div>
            <label htmlFor="reg-phone" className={label}>Mobile number</label>
            <input id="reg-phone" type="tel" required inputMode="tel" autoComplete="tel" pattern="^\+?[0-9 \-]{7,20}$" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" className={field} disabled={busy} />
          </div>
          <div>
            <label htmlFor="reg-password" className={label}>Password</label>
            <input id="reg-password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="reg-password-hint" value={form.password} onChange={set('password')} className={field} disabled={busy} />
            <p id="reg-password-hint" className="mt-1.5 text-[11px] text-[#7A766E]">At least 8 characters.</p>
          </div>

          <button type="submit" disabled={busy} className="ui-btn ui-btn-primary mt-6 w-full disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Creating account…' : 'Create My Account'}
            {!busy && <ArrowRight size={14} />}
          </button>

          <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-[#5A5750]">
            <span>Already have an account?</span>
            <button type="button" className="ui-link font-bold" onClick={() => navigate('/login')}>Login here</button>
          </div>
        </form>
      </div>
    </section>
  );
};
