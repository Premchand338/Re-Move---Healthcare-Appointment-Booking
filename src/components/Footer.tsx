import React from 'react';

interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
}

const link = 'hover:text-[#F7F4EE] transition-colors cursor-pointer text-left';

export const Footer: React.FC<FooterProps> = ({ onNavigateSection }) => {
  return (
    <footer className="bg-[#12161A] text-neutral-300 pt-16 pb-28 border-t border-neutral-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 border-b border-neutral-800 pb-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2 mb-2">
              <span className="font-editorial-serif text-3xl font-extrabold tracking-tight text-white">RE-MOVE</span>
              <span className="bg-[#8C3B2F] text-white text-[10px] font-bold px-2 py-0.5 rounded-sm">PHYSIO</span>
            </div>
            <div className="font-clinical-mono text-[11px] uppercase tracking-[0.2em] text-neutral-400 mb-3 font-semibold">
              Physiotherapy booking · concept demo
            </div>
            <p className="text-sm text-neutral-400 font-editorial-sans leading-relaxed max-w-sm">
              Re-Move lets patients describe their pain, pick a physiotherapist and book a time online, and gives the clinic one place to manage therapists and appointments.
            </p>
          </div>

          <nav className="md:col-span-7 grid grid-cols-2 gap-8 text-xs font-clinical-mono" aria-label="Footer">
            <div>
              <span className="text-white uppercase tracking-wider font-bold block mb-3">Patients</span>
              <ul className="space-y-2 text-neutral-400">
                <li><button type="button" onClick={() => onNavigateSection('specialists')} className={link}>Find a physiotherapist</button></li>
                <li><button type="button" onClick={() => onNavigateSection('about-us')} className={link}>How booking works</button></li>
                <li><button type="button" onClick={() => onNavigateSection('contact-us')} className={link}>Request a call back</button></li>
              </ul>
            </div>
            <div>
              <span className="text-white uppercase tracking-wider font-bold block mb-3">About this project</span>
              <ul className="space-y-2 text-neutral-400">
                <li>React · TypeScript · Express · PostgreSQL</li>
                <li>Clinic, people and data are fictional</li>
                <li><a className={link} href="https://github.com/Premchand338/Re-Move---Healthcare-Appointment-Booking" target="_blank" rel="noreferrer">Source on GitHub ↗</a></li>
              </ul>
            </div>
          </nav>
        </div>

        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-[11px] font-clinical-mono text-neutral-500 gap-4">
          <p className="max-w-2xl leading-relaxed">
            Re-Move is a portfolio concept, not a medical service. The online assessment helps choose a physiotherapist and is not a diagnosis. If you have severe or sudden pain, numbness, weakness, or loss of bladder or bowel control, see a doctor or go to emergency care.
          </p>
          <span className="shrink-0 font-medium">© 2026 Re-Move · concept by Premchand</span>
        </div>
      </div>
    </footer>
  );
};
