import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { JointId } from '../types';
import { 
  Search, MapPin, ShieldCheck, ArrowRight, Star, Clock, 
  CheckCircle2, Calendar, Activity, Sparkles, UserCheck, 
  ChevronRight, Layers, ArrowUpRight, Zap
} from 'lucide-react';
import heroPhysioImage from '../assets/images/hero.png';
import { api } from '../lib/api';
import type { Therapist } from '../types/therapist';

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');

// What the clinic treats, in the words patients use. The medical term is the small label.
const KINETIC_SERVICES = [
  { id: 'knee', title: 'Knee Pain & Sports Injuries', subtext: 'Pain on stairs, swelling, or a knee that gives way when you run or play.', category: 'Knee', code: 'Knee' },
  { id: 'acl-meniscus', title: 'Recovery After Knee Surgery', subtext: 'Step-by-step rehab after ACL or meniscus surgery, until you walk and run with confidence.', category: 'Post-surgery', code: 'Rehab' },
  { id: 'spine', title: 'Back Pain & Sciatica', subtext: 'Lower back pain, or pain that runs down the leg, treated without surgery.', category: 'Back', code: 'Spine' },
  { id: 'shoulder', title: 'Shoulder Pain & Frozen Shoulder', subtext: 'Pain when lifting your arm, stiffness, or a shoulder that will not move fully.', category: 'Shoulder', code: 'Shoulder' },
  { id: 'neck', title: 'Neck Pain & Desk Posture', subtext: 'Stiff neck, headaches and shoulder tension from long hours at a desk or phone.', category: 'Neck', code: 'Neck' },
  { id: 'hands-on', title: 'Hands-On 1-on-1 Physiotherapy', subtext: 'Manual therapy and guided exercise with one physiotherapist for the whole session.', category: 'Every visit', code: '1-on-1' },
];

interface HeroSectionProps {
  selectedJoint: JointId;
  onSelectJoint: (id: JointId) => void;
  onStartAssessment: (id?: JointId) => void;
  onExploreBody: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  selectedJoint,
  onSelectJoint,
  onStartAssessment,
  onExploreBody
}) => {
  const [searchJoint, setSearchJoint] = useState<JointId>(selectedJoint);
  const [activeServiceIndex, setActiveServiceIndex] = useState(0);
  const [team, setTeam] = useState<Therapist[]>([]);

  useEffect(() => {
    api.get<Therapist[]>('/therapists').then((list) => setTeam(list.filter((t) => t.active !== false))).catch(() => setTeam([]));
  }, []);

  // Automatic ticker for service rotation every 2.8 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveServiceIndex((prev) => (prev + 1) % KINETIC_SERVICES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  const quickCategories: { id: JointId; label: string }[] = [
    { id: 'knee', label: 'Knee & ACL' },
    { id: 'spine', label: 'Spine & Sciatica' },
    { id: 'shoulder', label: 'Shoulder & Rotator Cuff' },
    { id: 'hip', label: 'Hip & Pelvis' },
    { id: 'ankle', label: 'Ankle & Achilles' },
    { id: 'cervical', label: 'Neck & Cervical' }
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSelectJoint(searchJoint);
    const specialistsSection = document.getElementById('specialists');
    if (specialistsSection) {
      specialistsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handlePillClick = (jointId: JointId) => {
    setSearchJoint(jointId);
    onSelectJoint(jointId);
  };

  const currentService = KINETIC_SERVICES[activeServiceIndex] || KINETIC_SERVICES[0];

  return (
    <section className="relative w-full overflow-hidden border-b border-neutral-200 bg-neutral-950">
      
      {/* 🛑 FULL-WIDTH ANIMATING PHYSIOTHERAPY BACKGROUND STAGE 🛑 */}
      <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none z-0">
        <motion.img
          src={heroPhysioImage}
          alt="A physiotherapist guiding a patient through a rehabilitation exercise"
          referrerPolicy="no-referrer"
          animate={{ scale: [1, 1.025, 1] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="w-full h-full object-cover object-center md:object-[center_35%]"
        />

        {/* Clean daylight scrims keep the clinical image visible while protecting text contrast. */}
        <div className="absolute inset-0 bg-linear-to-r from-neutral-950/70 via-neutral-950/34 to-neutral-950/8" />
        <div className="absolute inset-0 bg-linear-to-b from-neutral-950/20 via-transparent to-neutral-950/54" />
        <div className="absolute inset-0 bg-white/5 mix-blend-soft-light" />
      </div>

      {/* 🛑 CORE EDITORIAL CONTAINER 🛑 */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 md:pt-18 md:pb-20">
        
        {/* ══════════════════════════════════════════════════════════════════
            1. UPPER HERO CONTENT WITH THEME BORDER & ROTATING MOTION SERVICES
            ══════════════════════════════════════════════════════════════════ */}
        <div className="relative border-2 border-white/35 bg-neutral-950/48 p-7 sm:p-10 lg:p-12 overflow-hidden mb-8">
          
          {/* Theme Architectural Corner Crosshair Accents */}
          <div className="absolute top-3 left-3 text-neutral-600 font-clinical-mono text-xs select-none pointer-events-none">
            +
          </div>
          <div className="absolute top-3 right-3 text-neutral-600 font-clinical-mono text-xs select-none pointer-events-none">
            +
          </div>
          <div className="absolute bottom-3 left-3 text-neutral-600 font-clinical-mono text-xs select-none pointer-events-none">
            +
          </div>
          <div className="absolute bottom-3 right-3 text-neutral-600 font-clinical-mono text-xs select-none pointer-events-none">
            +
          </div>

          {/* Glowing Ambient Radial Backdrop with Kintsugi Warmth */}
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-white/5 blur-3xl pointer-events-none -z-10" />

          {/* Top Status & Accreditation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10 mb-6">
            
            <div className="flex items-center gap-2.5">
              <span className="flex items-center gap-1.5 bg-white/15 backdrop-blur-md border border-white/30 px-3 py-1 rounded-full text-xs font-clinical-mono text-white font-bold tracking-wider shadow-lg shadow-black/10">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                PHYSIOTHERAPY · BOOK ONLINE
              </span>
            </div>

            {/* Area currently shown in the rotating headline */}
            <div className="flex items-center gap-2 text-xs font-clinical-mono text-[#F7F4EE] bg-white/10 px-3 py-1 rounded-full border border-white/20" aria-hidden>
              <Activity size={13} className="text-[#F7F4EE]" />
              <span className="font-bold uppercase tracking-wider">We treat:</span>
              <span className="text-white font-bold">{currentService.code}</span>
            </div>
          </div>

          {/* Hero Grid: Main Display Typography + Live Motion Services Display */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            
            {/* Left 8 Cols: Display Headline with Smooth Rotating Services Motion */}
            <div className="lg:col-span-8">
              
              

              {/* Main Headline with Animated Rotating Text */}
              <h1 className="font-editorial-serif text-3xl sm:text-4xl md:text-5xl lg:text-[3.4rem] font-normal tracking-tight text-white leading-[1.1] mb-4">
              Physiotherapy for{' '}
                <span className="inline-block relative min-h-[1.25em] align-top text-[#F7F4EE]">
                  <AnimatePresence mode="wait">
                    <motion.span
                      key={currentService.id}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      variants={{
                        hidden: {},
                        visible: {},
                        exit: { opacity: 0, y: -8, transition: { duration: 0.18 } }
                      }}
                      className="font-editorial-serif italic inline-block font-semibold text-[#F7F4EE]"
                      aria-label={`${currentService.title}.`}
                    >
                      {`${currentService.title}.`.split(' ').map((word, index) => (
                        <span key={`${currentService.id}-${word}-${index}`} className="inline-block overflow-hidden align-bottom">
                          <motion.span
                            initial={{ opacity: 0, y: '100%' }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: 0.38,
                              delay: index * 0.065,
                              ease: [0.22, 1, 0.36, 1]
                            }}
                            className="inline-block"
                          >
                            {word}
                          </motion.span>
                          {index < currentService.title.split(' ').length - 1 && ' '}
                        </span>
                      ))}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </h1>

              {/* Dynamic Service Sub-Description with Fade Transition */}
              <div className="min-h-10 mb-5">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentService.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3, delay: 0.28 }}
                    className="flex items-center gap-2 text-sm sm:text-base text-neutral-100 font-editorial-sans"
                  >
                    <span className="px-2 py-0.5 rounded-md bg-[#8C3B2F] font-clinical-mono text-xs font-bold text-white border border-[#8C3B2F]">
                      {currentService.category}
                    </span>
                    <span>{currentService.subtext}</span>
                  </motion.div>
                </AnimatePresence>
              </div>

              

            </div>

            {/* Right 4 Cols: Live Clinical Telemetry Snapshot & Immediate Slot */}
            <div className="lg:col-span-4 flex flex-col gap-3.5">
              
              {/* Physiotherapists on the team: real records from the API, nothing invented. Hidden when there are none. */}
              {team.length > 0 && (
                <div className="bg-white/16 border border-white/30 rounded-2xl p-4 real-shadow-lg shadow-black/20">
                  <div className="text-[11px] font-clinical-mono text-neutral-200 mb-2 pb-2 border-b border-white/10 font-bold uppercase tracking-wider">
                    Our physiotherapists
                  </div>
                  <ul className="space-y-2">
                    {team.slice(0, 2).map((t) => (
                      <li key={t.id} className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-700 text-white flex items-center justify-center font-editorial-serif text-sm font-bold shrink-0" aria-hidden>
                          {initials(t.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-white text-sm font-editorial-sans truncate">{t.fullName}</div>
                          <div className="text-xs text-neutral-200 font-editorial-sans truncate">{t.specialization}</div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {team.length > 2 && <div className="mt-2 text-[11px] text-neutral-300">+{team.length - 2} more</div>}
                </div>
              )}

              <div className="group rounded-2xl border border-[#8C3B2F]/50 bg-[#1F1F1F]/85 p-4 text-[#F7F4EE] shadow-black/25 real-shadow-lg backdrop-blur-md">
  {/* Header */}
  <div className="flex items-start justify-between gap-3">
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#1F4E45]/50 bg-[#1F4E45]/15">
        <Calendar size={15} />
      </div>

      <div>
        <div className="font-clinical-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#B8B2A8]">
          Book online
        </div>
        <div className="mt-0.5 font-clinical-mono text-sm font-bold text-white">
          From tomorrow · pick your time
        </div>
      </div>
    </div>

    <span className="mt-1 h-2 w-2 rounded-full bg-[#5F9F8A] shadow-[0_0_8px_#5F9F8A]" />
  </div>

  {/* Divider */}
  <div className="my-4 h-px bg-white/8" />

  {/* Availability context */}
  <div className="flex items-center justify-between gap-3">
    <div>
      <div className="font-clinical-mono text-[9px] uppercase tracking-[0.12em] text-[#8F8A82]">
        Initial consultation
      </div>
      <div className="mt-1 text-xs text-[#D8D3CA]">
        At the clinic · 1-on-1
      </div>
    </div>

    <button
      type="button"
      onClick={() => onStartAssessment(selectedJoint)}
      className="ui-btn ui-btn-primary min-h-10 shrink-0 justify-center gap-2 px-4 text-[10px] font-bold uppercase tracking-[0.08em]"
    >
      <span>Book A Consultation</span>
      <ArrowRight size={12} />
    </button>
  </div>
</div>

            </div>

          </div>

          {/* What the product actually does — no ratings, counts or insurer claims it cannot back up. */}
          <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-clinical-mono text-neutral-200">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-emerald-400 shrink-0" />
              <span><strong className="text-white">2-minute</strong> online booking</span>
            </div>
            <div className="flex items-center gap-2">
              <UserCheck size={14} className="text-[#F7F4EE] shrink-0" />
              <span><strong className="text-white">One</strong> physiotherapist per session</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar size={14} className="text-emerald-400 shrink-0" />
              <span><strong className="text-white">Choose</strong> your date and time</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
              <span><strong className="text-white">Demo</strong> clinic · fictional data</span>
            </div>
          </div>

        </div>


        {/* ══════════════════════════════════════════════════════════════════
            2. FULL-WIDTH FIND CARE CONSOLE (MA INTERVAL & WASHI TEXTURE)
            ══════════════════════════════════════════════════════════════════ */}
      

      </div>

      

    </section>
  );
};
