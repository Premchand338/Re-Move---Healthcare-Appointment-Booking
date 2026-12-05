// components/StickyBookingBar.tsx
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../lib/api';
import type { Therapist } from '../types/therapist';
import { shownRating } from '../lib/rating';

type StickyBookingBarProps = {
  onQuickBook: (specialist: Therapist, slot: string) => void;
};

export function StickyBookingBar({ onQuickBook }: StickyBookingBarProps) {
  const [therapist, setTherapist] = useState<Therapist | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    api.get<Therapist[]>('/therapists')
      .then((list) => {
        const sorted = [...list].sort(
          (a, b) => Number(b.rating ?? 0) - Number(a.rating ?? 0)
        );
        if (sorted[0]) setTherapist(sorted[0]);
      })
      .catch(() => {});
  }, []);

  if (!therapist || dismissed) return null;

  const firstSlot = therapist.availableSlots?.[0] ?? '';
  const rating = shownRating(therapist);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 sm:inset-x-auto sm:right-6 sm:bottom-6">
      {/* Mobile: full-width slim bar */}
      <div className="sm:hidden bg-[#1F1F1F] text-[#F7F4EE] px-4 py-3 flex items-center justify-between border-t border-[#8C3B2F]/50">
        <div className="min-w-0">
          <p className="text-sm font-editorial-serif truncate">{therapist.fullName}</p>
          <p className="text-[11px] font-clinical-mono text-[#F7F4EE]/80">
            {rating ? `★ ${rating} · ` : ''}{firstSlot ? `Times from ${firstSlot}` : 'Book online'}
          </p>
        </div>
        <button
          onClick={() => onQuickBook(therapist, firstSlot)}
          className="ui-btn ui-btn-primary ui-btn-small ml-3 shrink-0"
        >
          Book
        </button>
      </div>

      {/* Desktop: floating corner card */}
      <div className="hidden sm:flex items-center gap-3 bg-white border border-neutral-200 shadow-xl rounded-2xl p-3 pr-4 w-80">
        {therapist.avatarUrl ? (
          <img
            src={therapist.avatarUrl}
            alt=""
            className="w-12 h-12 rounded-full object-cover border border-neutral-200 shrink-0"
          />
        ) : (
          <span aria-hidden="true" className="w-12 h-12 rounded-full bg-[#1F1F1F] text-[#F7F4EE] font-editorial-serif flex items-center justify-center shrink-0">
            {therapist.fullName.replace(/^Dr\.?\s+/i, '').split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-editorial-serif font-semibold text-neutral-900 truncate">
            {therapist.fullName}
          </p>
          <p className="text-[11px] font-clinical-mono text-neutral-500">
            {rating ? `★ ${rating}` : therapist.specialization}
            {Number(therapist.pricePerSession) > 0 ? ` · ₹${Number(therapist.pricePerSession).toLocaleString('en-IN')}` : ''}
          </p>
          <p className="text-[11px] font-clinical-mono text-[#9B6A3D]">{firstSlot ? `Times from ${firstSlot}` : 'Book online · pick your time'}</p>
        </div>
        <button
          onClick={() => onQuickBook(therapist, firstSlot)}
          className="ui-btn ui-btn-primary ui-btn-small shrink-0"
        >
          Book
        </button>
        <button
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="absolute -top-2 -right-2 bg-neutral-900 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]"
        >
          <X size={11} />
        </button>
      </div>
    </div>
  );
}