import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Award,
  BookOpen,
  Activity,
  HeartHandshake,
  CheckCircle2,
  Calendar,
  Compass,
  ArrowUpRight,
  MapPin,
  Clock,
  Users
} from 'lucide-react';
// import labSpaceImg from '../assets/images/kinetic_lab_space_1788954694336.jpg';
import labSpaceImg from '../assets/images/hero_physiotherapy_1788460964008.jpg';
import { useLanguage } from '../context/LanguageContext';

interface AboutUsProps {
  onNavigateHome: () => void;
  onNavigateContact: () => void;
  onStartAssessment: () => void;
}

export const AboutUs: React.FC<AboutUsProps> = ({
  onNavigateHome,
  onNavigateContact,
  onStartAssessment
}) => {
  const { language, t } = useLanguage();
  const [activePrinciple, setActivePrinciple] = useState<number>(0);

  const clinicalPrinciples = [
    {
      num: '01',
      titleEN: 'Full-Body Alignment & Dynamic Balance',
      titleHI: 'स्वाभाविक शारीरिक संतुलन व गतिशीलता',
      meaningEN:
        'The human body is never mathematically identical on both sides. Imposing rigid, artificial symmetry causes joint impingement. We harmonize your lived asymmetry into effortless dynamic balance.',
      meaningHI:
        'मानव शरीर दोनों तरफ गणितीय रूप से बिल्कुल एक जैसा नहीं होता। कठोर कृत्रिम नियमों के बजाय हम आपके शरीर के स्वाभाविक लचीलेपन और संतुलन को पुनर्स्थापित करते हैं।',
      metricEN: 'Restoring natural balance & posture',
      metricHI: 'द्विपक्षीय गतिशील संतुलन'
    },
    {
      num: '02',
      titleEN: 'Hands-On Active Care',
      titleHI: 'स्पष्ट वैज्ञानिक उपचार: कोई दिखावा या खानापूर्ति नहीं',
      meaningEN:
        'Instead of leaving you on a heat pad or machine, your physiotherapist works hands-on with you and teaches exercises you can continue at home.',
      meaningHI:
        'मशीन या हीट-पैड पर छोड़ने के बजाय, आपके फिजियोथेरेपिस्ट हाथों से इलाज करते हैं और घर पर करने के व्यायाम सिखाते हैं।',
      metricEN: 'No passive machines or temporary fixes',
      metricHI: 'शून्य निष्क्रिय मशीनें'
    },
    {
      num: '03',
      titleEN: ' Spine & Joint Decompression',
      titleHI: 'प्राकृतिक अंतराल (MA): जोड़ों और नसों का तनाव-मुक्त होना',
      meaningEN:
        'Applying the principle of "Ma" (spatial pause and breathing room), compressed spinal nerves and cartilage heal when tension is released through precision vector mobilization.',
      meaningHI:
        'स्पेशल अंतराल सिद्धांत के अनुसार, जब संकुचित डिस्क और दबी हुई नसों के बीच का दबाव हटता है, तो शरीर प्राकृतिक रूप से दर्द से मुक्त होकर तेजी से ठीक होता है।',
      metricEN: 'Targeted relief for joints & compressed nerves',
      metricHI: 'माइक्रो-जॉइंट डीकंप्रेशन'
    },
    {
      num: '04',
      titleEN: 'Qualified Physiotherapists',
      titleHI: 'योग्य फिजियोथेरेपिस्ट',
      meaningEN:
        'Every session is with a qualified physiotherapist who examines you, explains the problem in plain words, and adjusts the plan as you improve.',
      meaningHI:
        'हमारा क्लिनिकल स्टाफ उच्च योग्यता प्राप्त फिजियोथेरेपिस्टों से युक्त है जो शांति और धैर्य के साथ हर मरीज की समस्या की जड़ तक जाकर उसका समाधान करते हैं।',
      metricEN: 'Treated by a qualified physiotherapist',
      metricHI: 'योग्य फिजियोथेरेपिस्ट द्वारा इलाज'
    },
    {
      num: '05',
      titleEN: 'Private Treatment Suites',
      titleHI: 'शांत और आरामदायक क्लिनिकल वातावरण',
      meaningEN:
        'No crowded halls. Treatment happens in a quiet, private room with one physiotherapist focused on you.',
      meaningHI:
        'अस्पताल के शोर-शराबे से दूर, इलाज एक शांत और निजी कमरे में होता है।',
      metricEN: '1-on-1 Suites',
      metricHI: 'निजी उपचार केबिन'
    },
    {
      num: '06',
      titleEN: 'Neuromuscular Reconditioning',
      titleHI: 'आत्मविश्वास से भरपूर गतिविधि और भय-मुक्त गति',
      meaningEN:
        'Recovery demands calming the nervous system. By cultivating calm physiological states during movement, the neuromuscular system safely integrates new patterns without pain guarding.',
      meaningHI:
        'दर्द के डर को दूर कर शरीर में दोबारा आत्मविश्वास जगाना आवश्यक है, ताकि आप दैनिक गतिविधियों में बिना किसी झिझक के स्वतंत्र रूप से चल-फिर सकें।',
      metricEN: 'Restoring functional strength & stability',
      metricHI: 'न्यूरोमस्कुलर री-एजुकेशन'
    }
  ];

  // How booking actually works in this app. (Replaces an invented company history: branches, years, patient counts.)
  const milestones = [
    { year: '01', titleEN: 'Tell us where it hurts', titleHI: 'बताइए दर्द कहां है', descriptionEN: 'Answer four short questions about the area, how long it has hurt and what makes it worse.', descriptionHI: 'चार छोटे सवाल: दर्द कहां है, कब से है और किस काम से बढ़ता है।' },
    { year: '02', titleEN: 'Pick a physiotherapist and time', titleHI: 'फिजियोथेरेपिस्ट और समय चुनें', descriptionEN: 'See who treats your problem, then choose a date and a time that suits you.', descriptionHI: 'आपकी समस्या का इलाज करने वाले फिजियोथेरेपिस्ट और अपनी सुविधा का दिन व समय चुनें।' },
    { year: '03', titleEN: 'Get your booking reference', titleHI: 'बुकिंग नंबर पाएं', descriptionEN: 'Your appointment is saved straight away with a reference number. The clinic may call to confirm.', descriptionHI: 'अपॉइंटमेंट तुरंत सेव होता है और आपको एक बुकिंग नंबर मिलता है।' },
    { year: '04', titleEN: 'Come in for 1-on-1 care', titleHI: '1-on-1 इलाज के लिए आएं', descriptionEN: 'One physiotherapist works with you for the whole session, hands-on and with guided exercise.', descriptionHI: 'पूरे सेशन में एक ही फिजियोथेरेपिस्ट आपके साथ रहते हैं।' },
  ];

  return (
    <section id="about-us" className="bg-[#F7F4EE] text-[#1F1F1F] min-h-screen py-10 lg:py-16">
      
      {/* Top Breadcrumb & Asymmetrical Hero Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-clinical-mono text-[#7A766E] mb-8 pb-4 border-b border-[#E8E3CE]">
          <button
            onClick={onNavigateHome}
            className="hover:text-[#181816] transition-colors cursor-pointer"
          >
            {t('navHome')}
          </button>
          <span>/</span>
          <span className="text-[#181816] font-bold">
            {language === 'HI' ? 'हमारे बारे में · क्लिनिकल दृष्टिकोण' : 'ABOUT RE-MOVE · HOW WE CARE'}
          </span>
        </div>

        {/* Asymmetrical Hero Grid: 7-col text + 5-col image balance */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center pb-10 lg:pb-24 border-b border-[#E8E3CE]">
          
          {/* Left Column (7 cols): Editorial Narrative */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#F4E8E4] border border-[#8C3B2F]/30 rounded-full text-xs font-clinical-mono text-[#8C3B2F] mb-4 font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#181816]" />
              <span className="uppercase tracking-widest">
                {language === 'HI' ? 'प्राकृतिक स्पेस और संतुलन' : 'DOCTOR-LED · 1-ON-1 CARE'}
              </span>
            </div>

            <h1 className="font-editorial-serif text-4xl sm:text-5xl lg:text-6xl font-normal tracking-tight text-[#181816] leading-[1.12] mb-6">
              {language === 'HI' 
                ? 'जहां जोड़ों का प्राकृतिक स्पेस और समर्पित डॉक्टर आपको बिना दर्द चलने की आजादी देते हैं।'
                : <>Move without pain. Recover with  <br></br> <span className="inline-block rounded-md border p-3 font-bold text-[#cd4530] my-3">Expert 1-on-1 care</span></>}
            </h1>

            <p className="font-editorial-sans text-base sm:text-lg text-[#5A5750] leading-relaxed mb-6 max-w-2xl">
              {language === 'HI'
                ? 'भीड़ नहीं, मशीनों पर निर्भरता नहीं। शांत और निजी कमरे में एक फिजियोथेरेपिस्ट आपके साथ, आपकी सामान्य गतिविधि वापस लाने के लिए।'
                : 'No crowded clinics or passive machines. Get dedicated, doctor-led orthopedic treatment in private, peaceful spaces designed to restore your natural movement.'}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                onClick={onStartAssessment}
                className="ui-btn ui-btn-primary"
              >
                <span>{t('bookSession')}</span>
                <ArrowRight size={13} />
              </button>

              <button
                onClick={onNavigateContact}
                className="ui-btn ui-btn-secondary"
              >
                <span>{language === 'HI' ? 'संपर्क करें' : 'Contact us'}</span>
                <Compass size={14} />
              </button>
            </div>
          </div>

          {/* Right Column (5 cols): Photographic Sanctuary Showcase */}
          <div className="hidden lg:block lg:col-span-5 relative">
            <div className="absolute -top-4 -right-4 w-full h-full bg-[#F2F0EB] rounded-3xl -z-10 border border-[#E3DED3] transform rotate-1" />
            
            <div className="bg-white p-3 rounded-3xl border-2 border-[#E8E3CE] real-shadow-xl overflow-hidden group">
              <div className="relative aspect-4/3 rounded-2xl overflow-hidden">
                <img
                  src={labSpaceImg}
                  alt="A calm, private physiotherapy treatment room (illustration)"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                />
                
                {/* Floating Architectural Annotation Tag */}
                <div className="absolute bottom-3 left-3 bg-[#1F1F1F]/95 backdrop-blur-md text-[#F7F4EE] px-3 py-1.5 rounded-xl border border-white/20 text-[11px] font-clinical-mono flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1F4E45] animate-pulse" />
                  <span>Illustration · demo clinic</span>
                </div>
              </div>

              <div className="p-4 flex items-center justify-between text-xs font-clinical-mono text-[#7A766E]">
                <span>Calm, private treatment rooms</span>
                <span className="text-[#181816] font-bold">Concept demo</span>
              </div>
            </div>
          </div>

        </div>

        {/* SECTION 2: THE 6 CLINICAL PRINCIPLES (INTERACTIVE) */}
        <div className="py-10 lg:py-24 border-b border-[#E8E3CE]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 lg:mb-12">
            <div>
              <div className="flex items-center gap-2 text-xs font-clinical-mono uppercase tracking-[0.2em] text-[#181816] mb-2 font-bold">
                <Sparkles size={13} className="text-[#181816]" />
                <span>{language === 'HI' ? 'उपचार के मूल सिद्धांत' : 'OUR TREATMENT METHOD'}</span>
              </div>
              <h2 className="font-editorial-serif text-3xl sm:text-4xl text-[#181816] font-normal">
                {language === 'HI' ? 'आपकी रिकवरी के 6 आधार' : 'The 6 Pillars of Your Recovery'}
              </h2>
            </div>
            <p className="text-lg text-[#5A5750] font-editorial-sans max-w-md leading-relaxed">
              {language === 'HI'
                ? 'हाथों से इलाज और व्यायाम, आपके अनुसार योजना, और सुधार के साथ बदलाव।'
                : 'Hands-on treatment and exercise, planned around you and adjusted as you improve.'}
            </p>
          </div>

          {/* Asymmetrical 2-Column Presentation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left Col (5 cols): Interactive Principles List */}
            <div className="lg:col-span-5 space-y-3">
              {clinicalPrinciples.map((p, idx) => {
                const isSelected = activePrinciple === idx;
                return (
                  <button
                    key={p.num}
                    onClick={() => setActivePrinciple(idx)}
                    aria-expanded={isSelected}
                    className={`w-full text-left p-4.5 rounded-2xl border transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-[#F4E8E4] border-2 border-[#8C3B2F] real-shadow-sm scale-[1.01]'
                        : 'bg-white border-[#E3DED3] hover:bg-[#F7F4EE] hover:border-[#8C3B2F]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="w-7 h-7 rounded-xl bg-[#1F4E45] text-white font-clinical-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {p.num}
                      </span>
                      <div className="min-w-0">
                        <div className="font-editorial-serif text-base text-[#181816] font-medium truncate">
                          {language === 'HI' ? p.titleHI : p.titleEN}
                        </div>
                        <div className="text-[11px] font-clinical-mono text-[#7A766E] truncate">
                          {language === 'HI' ? p.metricHI : p.metricEN}
                        </div>
                        {isSelected && (
                          <p className="mt-2 whitespace-normal text-sm leading-relaxed text-[#5A5750] lg:hidden">
                            {language === 'HI' ? p.meaningHI : p.meaningEN}
                          </p>
                        )}
                      </div>
                    </div>

                    <ArrowRight
                      size={14}
                      className={`shrink-0 transition-transform ${
                        isSelected ? 'text-[#181816] translate-x-1' : 'text-[#7A766E]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {/* Right Col (7 cols): Deep-Dive Principle Detail Card (desktop; on phones the item expands instead) */}
            <div className="hidden lg:block lg:col-span-7">
              {clinicalPrinciples[activePrinciple] && (
                <div className="bg-white rounded-3xl border-2 border-[#181816] p-7 sm:p-9 real-shadow-lg relative overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#E8E3CE] pb-4 mb-6">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-clinical-mono font-bold uppercase tracking-wider text-[#7A766E]">
                        {language === 'HI' ? 'विस्तृत विवरण' : 'How we treat'}
                      </span>
                      <span className="w-1.5 h-1.5 rounded-full bg-[#181816]" />
                      <span className="text-xs font-clinical-mono font-bold text-[#181816]">
                        #{clinicalPrinciples[activePrinciple].num}
                      </span>
                    </div>

                    <span className="text-xs font-clinical-mono font-bold bg-[#8C3B2F] text-white px-3 py-1 rounded-full border border-[#8C3B2F]">
                      {language === 'HI' ? clinicalPrinciples[activePrinciple].metricHI : clinicalPrinciples[activePrinciple].metricEN}
                    </span>
                  </div>

                  <h3 className="font-editorial-serif text-2xl sm:text-3xl text-[#181816] font-normal mb-4 leading-snug">
                    {language === 'HI' ? clinicalPrinciples[activePrinciple].titleHI : clinicalPrinciples[activePrinciple].titleEN}
                  </h3>

                  <p className="font-editorial-sans text-base text-[#5A5750] leading-relaxed mb-6">
                    {language === 'HI' ? clinicalPrinciples[activePrinciple].meaningHI : clinicalPrinciples[activePrinciple].meaningEN}
                  </p>

                  <div className="bg-[#F7F4EE] p-4 rounded-2xl border border-[#E3DED3] flex items-center justify-between gap-4">
                    <div className="text-xs font-clinical-mono text-[#5A5750]">
                      {language === 'HI' 
                        ? 'हर सेशन में एक ही फिजियोथेरेपिस्ट पूरे समय आपके साथ।'
                        : 'One physiotherapist stays with you for the whole session.'}
                    </div>
                    <button
                      onClick={onStartAssessment}
                      className="ui-btn ui-btn-primary px-4 py-2 text-[10px]"
                    >
                      {t('quickBookBtn')}
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

        {/* SECTION 3: MILESTONES & MUMBAI / THANE / BHIWANDI NETWORK */}
        <div className="py-10 lg:py-24">
          <div className="max-w-2xl mb-8 lg:mb-12">
            <div className="flex items-center gap-2 text-xs font-clinical-mono uppercase tracking-[0.2em] text-[#181816] mb-2 font-bold">
              <MapPin size={13} className="text-[#181816]" />
              <span>{language === 'HI' ? 'यह कैसे काम करता है' : 'How it works'}</span>
            </div>
            <h2 className="font-editorial-serif text-3xl sm:text-4xl text-[#181816] font-normal">
              {language === 'HI' ? 'दर्द से पहले सेशन तक, 4 आसान कदम' : 'From pain to your first session in 4 steps'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {milestones.map((m) => (
              <div
                key={m.year}
                className="bg-white p-6 rounded-3xl border border-[#E8E3CE] hover:border-[#181816] transition-all real-shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="font-clinical-mono text-2xl font-black text-[#181816] mb-2">
                    {m.year}
                  </div>
                  <h4 className="font-editorial-serif text-lg font-bold text-[#181816] mb-2">
                    {language === 'HI' ? m.titleHI : m.titleEN}
                  </h4>
                  <p className="font-editorial-sans text-xs text-[#5A5750] leading-relaxed">
                    {language === 'HI' ? m.descriptionHI : m.descriptionEN}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#E8E3CE] text-[11px] font-clinical-mono text-[#7A766E] flex items-center justify-between">
                  <span>Step {m.year}</span>
                  <CheckCircle2 size={13} className="text-emerald-600" />
                </div>
              </div>
            ))}
          </div>

          {/* Bottom Action CTA */}
          <div className="mt-14 bg-[#181816] text-[#F9F8F5] rounded-3xl p-8 sm:p-10 border-2 border-[#181816] flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="font-editorial-serif text-2xl sm:text-3xl text-white font-normal mb-2">
                {language === 'HI' ? 'क्या आप पुराने दर्द से मुक्ति चाहते हैं?' : 'Ready to restore your movement without pain?'}
              </h3>
              <p className="font-editorial-sans text-sm text-neutral-300 max-w-xl">
                {language === 'HI'
                  ? 'ऑनलाइन परामर्श बुक करें और अपनी सुविधा का दिन व समय चुनें।'
                  : 'Book a consultation online and choose a date and time that suits you.'}
              </p>
            </div>

            <button
              onClick={onStartAssessment}
              className="ui-btn ui-btn-primary shrink-0"
            >
              <span>{t('reserveSession')}</span>
              <ArrowRight size={14} className="text-[#181816]" />
            </button>
          </div>

        </div>

      </div>

    </section>
  );
};
