/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { JointId, Modality } from './types';
import type { Therapist } from './types/therapist';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
// import { SymptomLocalization } from './components/SymptomLocalization';
import { SpecialistFaculty, SpecialistDossierModal } from './components/TherapistListPage';
// import { ClinicalStandards } from './components/ClinicalStandards';
import { Footer } from './components/Footer';
import { AssessmentModal } from './components/AssessmentModal';
import { ClinicalEvidenceModal } from './components/ClinicalEvidenceModal';
import { AboutUs } from './components/AboutUs';
import { ContactUs } from './components/ContactUs';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { TherapistListPage } from './pages/TherapistListPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StickyBookingBar } from './components/StickyBookingBar';
import { AdminLayout } from './pages/AdminDashboard';
import { OverviewPage } from './pages/admin/OverviewPage';
import { AppointmentsPage } from './pages/admin/AppointmentsPage';
import { InquiriesPage } from './pages/admin/InquiriesPage';
import { PatientsPage } from './pages/admin/PatientsPage';
import { ServicesPage } from './pages/admin/ServicesPage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';

function NotFound() {
  return (
    <section className="mx-auto max-w-md px-4 py-24 text-center">
      <h1 className="font-editorial-serif text-4xl font-bold text-[#181816]">Page not found</h1>
      <p className="mt-2 text-sm text-neutral-600">This page does not exist. It may have moved.</p>
      <a href="/" className="ui-btn ui-btn-primary mt-6 inline-flex">Go to the home page</a>
    </section>
  );
}

function LandingExperience() {
  const [selectedJoint, setSelectedJoint] = useState<JointId>('knee');
  const [isAssessmentOpen, setIsAssessmentOpen] = useState(false);
  const [bookingSpecialist, setBookingSpecialist] = useState<Therapist | null>(null);
  const [bookingSlot, setBookingSlot] = useState<string>('6:30 PM');
  const [dossierSpecialist, setDossierSpecialist] = useState<Therapist | null>(null);
  const [evidenceModality, setEvidenceModality] = useState<Modality | null>(null);

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const header = document.querySelector('header');
    const headerHeight = header ? Math.round(header.getBoundingClientRect().height) : 82;
    const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 8;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string) => {
    scrollToSection(sectionId);
  };

  const handleStartAssessment = (jointId?: JointId) => {
    if (jointId) setSelectedJoint(jointId);
    setBookingSpecialist(null);
    setIsAssessmentOpen(true);
  };

  const handleBookAppointment = (specialist: Therapist, slot: string) => {
    setBookingSpecialist(specialist);
    setBookingSlot(slot);
    setIsAssessmentOpen(true);
  };

  const handleOpenDossier = (specialist: Therapist) => {
    setDossierSpecialist(specialist);
  };

  const handleOpenEvidence = (modality: Modality) => {
    setEvidenceModality(modality);
  };

  return (
    <>
      <main className="flex-1">
        <HeroSection
          selectedJoint={selectedJoint}
          onSelectJoint={setSelectedJoint}
          onStartAssessment={handleStartAssessment}
          onExploreBody={() => handleNavigateSection('symptom-localization')}
        />

        <AboutUs
          onNavigateHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          onNavigateContact={() => handleNavigateSection('contact-us')}
          onStartAssessment={(joint?: JointId) => handleStartAssessment(joint)}
        />

        <SpecialistFaculty
          onOpenDossier={handleOpenDossier}
          onBookAppointment={handleBookAppointment}
        />

        <ContactUs
          onNavigateHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          onStartAssessment={(joint?: JointId) => handleStartAssessment(joint)}
        />
      </main>

      <Footer onNavigateSection={handleNavigateSection} />

      <StickyBookingBar onQuickBook={handleBookAppointment} />

      <AssessmentModal
        isOpen={isAssessmentOpen}
        onClose={() => setIsAssessmentOpen(false)}
        initialJoint={selectedJoint}
        preselectedSpecialist={bookingSpecialist}
        preselectedSlot={bookingSlot}
      />

      <SpecialistDossierModal
        specialist={dossierSpecialist}
        onClose={() => setDossierSpecialist(null)}
        onBook={(specialist, slot) => {
          setDossierSpecialist(null);
          handleBookAppointment(specialist, slot);
        }}
      />

      <ClinicalEvidenceModal
        modality={evidenceModality}
        onClose={() => setEvidenceModality(null)}
      />
    </>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [selectedJoint, setSelectedJoint] = useState<JointId>('knee');
  const role = localStorage.getItem('role');
  const isAdmin = role === 'admin';

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const header = document.querySelector('header');
    const headerHeight = header ? Math.round(header.getBoundingClientRect().height) : 82;
    const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 8;
    window.scrollTo({ top, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => scrollToSection(sectionId), 60);
      return;
    }
    scrollToSection(sectionId);
  };

  const handleStartAssessment = (jointId?: JointId) => {
    if (jointId) setSelectedJoint(jointId);
    navigate('/');
  };

  const handleLogin = () => navigate('/login');
  const handleRegister = () => navigate('/register');
  const handleNavigateHome = () => navigate('/');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('email');
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-(--paper) text-(--ink) font-editorial-sans selection:bg-[#8C3B2F]/20 selection:text-[#1F1F1F] flex flex-col bg-washi-grain">
      {/* ✅ FIX: Header ab sirf non-admin ke liye render hoga */}
      {!isAdmin && (
        <Header
          onFindTherapist={() => handleStartAssessment(selectedJoint)}
          onNavigateSection={handleNavigateSection}
          onNavigateHome={handleNavigateHome}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onLogout={handleLogout}
        />
      )}

      <Routes>
        <Route
          path="/"
          element={isAdmin ? <Navigate to="/admin" replace /> : <LandingExperience />}
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          path="/my-appointments"
          element={
            <ProtectedRoute allowedRoles={['patient']}>
              <MyAppointmentsPage />
            </ProtectedRoute>
          }
        />
        {([
          ['/admin', <OverviewPage />],
          ['/admin/appointments', <AppointmentsPage />],
          ['/admin/inquiries', <InquiriesPage />],
          ['/admin/patients', <PatientsPage />],
          ['/admin/therapists', <TherapistListPage />],
          ['/admin/services', <ServicesPage />],
        ] as const).map(([path, page]) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <AdminLayout>{page}</AdminLayout>
              </ProtectedRoute>
            }
          />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </div>
  );
}