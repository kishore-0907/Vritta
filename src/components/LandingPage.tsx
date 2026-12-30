import React from 'react';
import {
  Mic,
  FileText,
  CheckCircle2,
  Stethoscope,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Monitor,
  HeartPulse,
  Clock,
  Layers,
  Award,
  KeyRound,
  RotateCcw,
} from 'lucide-react';
import { UserRole } from '../types';
import { VrittaLogo } from './VrittaLogo';

interface LandingPageProps {
  onSelectRole: (role: UserRole) => void;
  onToggleKiosk: () => void;
  onOpenMyData: () => void;
  onOpenBenchmark: () => void;
  onReturningPatient: () => void;
  onScanQr?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onSelectRole,
  onToggleKiosk,
  onOpenMyData,
  onOpenBenchmark,
  onReturningPatient,
  onScanQr,
}) => {
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
      {/* Hero Banner with Brand & Taglines */}
      <div className="text-center max-w-4xl mx-auto mb-10 sm:mb-12">
        <div className="flex justify-center mb-4">
          <VrittaLogo size={64} />
        </div>

        <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight">
          Vritta
        </h1>

        {/* Primary Statement */}
        <p className="text-xl sm:text-3xl font-extrabold text-teal-800 mt-4 max-w-3xl mx-auto leading-snug">
          "We don't just collect history. We verify it, prove where it came from, and send the patient home understanding the plan."
        </p>

        {/* Smaller Secondary Line */}
        <p className="text-sm sm:text-base font-semibold text-teal-700 mt-3">
          Speak. Upload. Verified. Ready for the doctor.
        </p>

        <p className="text-xs sm:text-sm text-slate-600 mt-4 max-w-2xl mx-auto leading-relaxed">
          An AI-based pre-consultation intake system that collects medical history{' '}
          <strong className="text-slate-900 font-bold">BEFORE</strong> meeting the doctor, reads old medical documents via multimodal OCR, detects discrepancies, and gives the clinician a verified, one-page structured summary.
        </p>
      </div>

      {/* Two Main Role Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-10">
        {/* Role 1: Patient / Kiosk Mode */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-teal-200 hover:border-teal-500 shadow-lg shadow-teal-700/5 transition-all flex flex-col justify-between group">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white flex items-center justify-center mb-5 shadow-md shadow-teal-700/20 group-hover:scale-105 transition-transform">
              <Mic className="w-7 h-7" />
            </div>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 uppercase tracking-wider">
                Patient Mode
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Voice, Touch & Documents</span>
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">
              Patient Intake & Kiosk
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              Step-by-step intake for patients in 10 Indian languages: voice interview, touch fallback, medicine strip photo OCR, and "Explain Before You Save" self-verification.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700 mb-6 font-medium">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>10 Indian languages with audio read-aloud</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Touch fallback (body-part diagram, emoji pain scale)</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>Medicine blister pack & physical box camera scan</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>6-digit Patient Code & 4-digit PIN for full data control</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={() => onSelectRole('patient')}
              className="w-full py-4 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-teal-800/20 transition-all cursor-pointer"
            >
              <span>Start New Patient Intake</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                onClick={onReturningPatient}
                className="py-2.5 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-teal-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Returning Patient</span>
              </button>

              <button
                onClick={onOpenMyData}
                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-slate-300"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>My Data Portal</span>
              </button>
            </div>

            <button
              onClick={onToggleKiosk}
              className="w-full py-2.5 px-4 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-purple-200 mt-1"
            >
              <Monitor className="w-3.5 h-3.5 text-purple-700" />
              <span>Launch in Hospital Tablet / Kiosk Mode</span>
            </button>
          </div>
        </div>

        {/* Role 2: Doctor Dashboard */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 hover:border-teal-500 shadow-lg shadow-slate-900/5 transition-all flex flex-col justify-between group">
          <div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-950 text-white flex items-center justify-center mb-5 shadow-md shadow-slate-900/20 group-hover:scale-105 transition-transform">
              <Stethoscope className="w-7 h-7" />
            </div>

            <div className="flex items-center gap-2 mb-2">
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 uppercase tracking-wider">
                Doctor Mode
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Verified Clinical Triage</span>
            </div>

            <h2 className="text-2xl font-extrabold text-slate-900 mb-2">
              Doctor Dashboard
            </h2>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              One-page verified summary with red-flags pinned to top, tap-to-source provenance badges, discrepancy warnings, and patient discharge plan builder.
            </p>

            <ul className="space-y-2.5 text-xs text-slate-700 mb-6 font-medium">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Urgent red-flag emergency detection & pinned queue</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Tap-to-source provenance for every clinical fact</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Discrepancy warnings with doctor clarifying questions</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>ABDM FHIR R4 Bundle export & post-consultation plan</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2 pt-2">
            <button
              onClick={() => onSelectRole('doctor')}
              className="w-full py-4 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-slate-900/20 transition-all cursor-pointer"
            >
              <span>Open Doctor Clinical Dashboard</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              onClick={onOpenBenchmark}
              className="w-full py-2.5 px-4 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-900 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-teal-200"
            >
              <Award className="w-3.5 h-3.5 text-teal-700" />
              <span>Run Clinical Safety & Accuracy Benchmark (30 Cases)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trust & Architecture Badges */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
        <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <ShieldCheck className="w-5 h-5 text-teal-700 mx-auto mb-1.5" />
          <p className="font-bold text-slate-800">DPDP Act 2023</p>
          <p className="text-[10px] text-slate-400">Code & PIN with 1-tap wipe</p>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <HeartPulse className="w-5 h-5 text-emerald-700 mx-auto mb-1.5" />
          <p className="font-bold text-slate-800">ABDM Compliant</p>
          <p className="text-[10px] text-slate-400">FHIR R4 Bundle standards</p>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <Layers className="w-5 h-5 text-purple-700 mx-auto mb-1.5" />
          <p className="font-bold text-slate-800">Offline-First PWA</p>
          <p className="text-[10px] text-slate-400">IndexedDB local storage</p>
        </div>

        <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-2xs">
          <Clock className="w-5 h-5 text-amber-700 mx-auto mb-1.5" />
          <p className="font-bold text-slate-800">Clinical Safety Mandate</p>
          <p className="text-[10px] text-slate-400">History only • Zero diagnosis/Rx</p>
        </div>
      </div>
    </div>
  );
};
