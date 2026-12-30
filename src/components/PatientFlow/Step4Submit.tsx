import React, { useState } from 'react';
import {
  CheckCircle2,
  Ticket,
  Clock,
  ArrowRight,
  ArrowLeft,
  FileCheck,
  ShieldCheck,
  Stethoscope,
  Volume2,
  Share2,
  Download,
  AlertTriangle,
  KeyRound,
  Printer,
  Copy,
  Check,
} from 'lucide-react';
import { PatientCase, LanguageCode } from '../../types';
import { TRANSLATIONS } from '../../i18n/translations';
import { speechService } from '../../services/speech';
import { QRCodeDisplay } from '../QRCodeDisplay';

interface Step4SubmitProps {
  language: LanguageCode;
  caseData: PatientCase;
  isAlreadySubmitted?: boolean;
  onSubmitCase: () => void;
  onBack: () => void;
  onGoToDoctorDashboard: () => void;
  onGoToMyData: () => void;
}

export const Step4Submit: React.FC<Step4SubmitProps> = ({
  language,
  caseData,
  isAlreadySubmitted,
  onSubmitCase,
  onBack,
  onGoToDoctorDashboard,
  onGoToMyData,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;
  // Only start in submitted view if explicitly marked submitted or case is non-draft
  const [isSubmitted, setIsSubmitted] = useState(
    isAlreadySubmitted ?? (caseData.id !== 'draft-case' && Boolean(caseData.tokenNumber) && caseData.status !== 'draft')
  );
  const [copiedCode, setCopiedCode] = useState(false);

  const handleConfirmAndSubmit = () => {
    onSubmitCase();
    setIsSubmitted(true);
    // Audio chime or notification
    speechService.speakText(
      language === 'hi'
        ? `पंजीकरण पूरा हुआ। आपका टोकन नंबर है ${caseData.tokenNumber}। कृपया अपना कोड और पिन सुरक्षित रखें।`
        : `Case intake complete. Your token number is ${caseData.tokenNumber}. Please save your Patient Code and PIN.`,
      language
    );
  };

  const handleCopyCredentials = () => {
    const text = `Vritta Patient Code: ${caseData.demographics.patientCode}\nSecurity PIN: ${caseData.demographics.accessPin}\nToken Number: #${caseData.tokenNumber}`;
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {!isSubmitted ? (
        <>
          {/* Header Info */}
          <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">
                  Step 4 of 4
                </span>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
                  {t.finalReview}
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Please review your structured case sheet. Once you tap confirm, it will be sent directly to your doctor's queue.
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1 shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                <span>Patient Verified</span>
              </span>
            </div>
          </section>

          {/* Full Structured Case Sheet Preview */}
          <div className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm mb-6 space-y-6">
            {/* Patient Header Card */}
            <div className="p-4 bg-teal-50/70 rounded-2xl border border-teal-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-slate-900">{caseData.demographics.name}</h3>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-teal-800 border border-teal-300 capitalize">
                    {caseData.demographics.gender}, {caseData.demographics.age}y
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Dept: <strong className="text-teal-900 capitalize">{caseData.department}</strong> • Phone: {caseData.demographics.phone.replace(/.(?=.{4})/g, '*')}
                </p>
              </div>

              {caseData.demographics.abhaId && (
                <div className="bg-white px-3 py-1.5 rounded-xl border border-teal-200 text-right">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">ABHA ID</span>
                  <span className="text-xs font-bold text-teal-900">{caseData.demographics.abhaId}</span>
                </div>
              )}
            </div>

            {/* Red flag notice if present */}
            {caseData.redFlag?.isUrgent && (
              <div className="p-4 bg-red-50 rounded-2xl border-2 border-red-300 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-extrabold text-xs uppercase tracking-wide text-red-900">
                    High Priority Triage Triggered
                  </h4>
                  <p className="text-xs text-red-700 mt-0.5">{caseData.redFlag.reason}</p>
                </div>
              </div>
            )}

            {/* 1. Chief Complaint */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-1">
                1. Chief Presenting Complaint
              </span>
              <p className="text-sm font-bold text-slate-900">{caseData.chiefComplaint.summary}</p>
              <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
                <span>Duration: <strong>{caseData.chiefComplaint.duration}</strong></span>
                <span>Severity: <strong>{caseData.chiefComplaint.severityScore} / 5</strong></span>
              </div>
            </div>

            {/* 2. Key Verified Answers */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2.5">
                2. Verified Interview Questions ({caseData.interviewTurns.length})
              </span>
              <div className="space-y-2 text-xs">
                {caseData.interviewTurns.map((turn, i) => (
                  <div key={turn.id || i} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100">
                    <p className="text-slate-500 text-[11px] font-bold">Q: {turn.question}</p>
                    <p className="font-extrabold text-slate-900 mt-0.5">A: {turn.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Medicines List */}
            {caseData.medicinesList.length > 0 && (
              <div className="border border-slate-200 rounded-2xl p-4">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2.5">
                  3. Current & Prior Medicines
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {caseData.medicinesList.map((m, i) => (
                    <div key={i} className="p-2.5 bg-teal-50/50 rounded-xl border border-teal-100 text-xs">
                      <p className="font-extrabold text-teal-900">{m.name}</p>
                      <p className="text-[11px] text-slate-600">
                        {m.dose && `${m.dose} `}{m.frequency && `• ${m.frequency} `}{m.timing && `(${m.timing})`}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. Timeline Milestones */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2.5">
                4. Medical History Timeline
              </span>
              <div className="space-y-2">
                {caseData.timeline.slice(-4).map((node) => (
                  <div key={node.id} className="flex items-start gap-2.5 text-xs">
                    <span className="font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200 shrink-0">
                      {node.date}
                    </span>
                    <div>
                      <p className="font-extrabold text-slate-900">{node.title}</p>
                      <p className="text-[11px] text-slate-500">{node.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="py-3 px-5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 font-bold text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Timeline</span>
            </button>

            <button
              type="button"
              onClick={handleConfirmAndSubmit}
              className="py-4 px-8 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm sm:text-base flex items-center gap-2.5 shadow-lg shadow-teal-700/20 scale-[1.02] transition-all cursor-pointer"
            >
              <span>{t.submitCase}</span>
              <Ticket className="w-5 h-5" />
            </button>
          </div>
        </>
      ) : (
        /* Token Generated + "Save this" Patient Credentials Screen (Requirement 6) */
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl text-center max-w-xl mx-auto animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            {t.tokenGenerated}
          </h2>

          {/* Big Token Number Display */}
          <div className="my-5 p-6 rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 text-white shadow-xl shadow-teal-900/20 max-w-xs mx-auto border-2 border-teal-500">
            <p className="text-xs uppercase tracking-widest font-extrabold text-teal-200">
              Consultation Token Number
            </p>
            <p className="text-4xl sm:text-5xl font-black tracking-tight my-2">
              #{caseData.tokenNumber}
            </p>
            <p className="text-xs text-teal-200 font-semibold capitalize">
              {caseData.department} Department
            </p>
          </div>

          {/* "Save This" Credentials Card for Patient Data Control (Requirement 6) */}
          <div className="p-4 bg-teal-50 rounded-2xl border-2 border-teal-200 max-w-md mx-auto mb-6 text-left">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-900 flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5 text-teal-700" />
                Save This: Your Private Access Keys
              </span>
              <button
                onClick={handleCopyCredentials}
                className="text-[10px] font-bold text-teal-800 hover:text-teal-950 flex items-center gap-1 cursor-pointer bg-white px-2 py-0.5 rounded-md border border-teal-200"
              >
                {copiedCode ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCode ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-2.5 rounded-xl border border-teal-100">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Patient Code</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {caseData.demographics.patientCode}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-xl border border-teal-100">
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Security PIN</span>
                <span className="font-mono text-base font-black text-slate-900">
                  {caseData.demographics.accessPin}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 mt-2">
              Use these to view your answers, timeline, and doctor summary or exercise your right to <strong>permanently delete all data</strong>.
            </p>
          </div>

          {/* Real Scannable Smartphone Transfer QR Code */}
          <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-200 max-w-md mx-auto mb-6">
            <QRCodeDisplay
              value={typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?code=${caseData.demographics.patientCode}&pin=${caseData.demographics.accessPin}` : `https://vritta.health?code=${caseData.demographics.patientCode}`}
              size={150}
              title="Smartphone Quick Scan"
              description="Scan with any mobile phone camera or WhatsApp scanner to access your medical records & token on your phone."
              showCopy={true}
            />
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto mb-6 text-xs">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-semibold block">Estimated Wait</span>
              <span className="font-extrabold text-slate-900 text-sm flex items-center justify-center gap-1 mt-0.5">
                <Clock className="w-3.5 h-3.5 text-teal-600" />
                ~10 - 15 Mins
              </span>
            </div>
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
              <span className="text-slate-400 font-semibold block">Case Sheet Status</span>
              <span className="font-extrabold text-emerald-700 text-sm flex items-center justify-center gap-1 mt-0.5">
                <FileCheck className="w-3.5 h-3.5" />
                Ready for Doctor
              </span>
            </div>
          </div>

          {/* Main Tagline Display on Patient Final Screen (Requirement 2) */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 mb-6">
            <p className="text-xs sm:text-sm font-extrabold text-teal-900 leading-snug">
              "We don't just collect history. We verify it, prove where it came from, and send the patient home understanding the plan."
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={onGoToMyData}
              className="w-full sm:w-auto py-3.5 px-5 rounded-2xl border-2 border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-slate-600" />
              <span>Open My Data Portal</span>
            </button>

            <button
              onClick={onGoToDoctorDashboard}
              className="w-full sm:w-auto py-3.5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <Stethoscope className="w-4 h-4" />
              <span>Open Doctor Dashboard</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
