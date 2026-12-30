import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Trash2,
  KeyRound,
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Pill,
  Volume2,
  Download,
  Share2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { PatientCase } from '../../types';
import { StorageService } from '../../services/storage';
import { speechService } from '../../services/speech';

interface MyDataPageProps {
  onBack: () => void;
  onPatientDeleted: () => void;
  initialCode?: string;
  initialPin?: string;
}

export const MyDataPage: React.FC<MyDataPageProps> = ({
  onBack,
  onPatientDeleted,
  initialCode = '',
  initialPin = '',
}) => {
  const [patientCode, setPatientCode] = useState(initialCode);
  const [accessPin, setAccessPin] = useState(initialPin);
  const [errorMsg, setErrorMsg] = useState('');
  const [activePatient, setActivePatient] = useState<PatientCase | null>(() => {
    if (initialCode && initialPin) {
      return StorageService.findPatientByCodeAndPin(initialCode, initialPin) || null;
    }
    return null;
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [deletionTimestamp, setDeletionTimestamp] = useState('');
  const [retentionChoiceSaved, setRetentionChoiceSaved] = useState(false);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!patientCode.trim()) {
      setErrorMsg('Please enter your 6-digit Patient Code or ABHA ID');
      return;
    }
    if (!accessPin.trim() || accessPin.trim().length !== 4) {
      setErrorMsg('Please enter your 4-digit PIN');
      return;
    }

    const found = StorageService.findPatientByCodeAndPin(patientCode, accessPin);
    if (!found) {
      setErrorMsg('No match found for this Patient Code and PIN. Please double-check and try again.');
      return;
    }

    setActivePatient(found);
  };

  const handleExecuteDeletion = () => {
    if (!activePatient) return;
    const now = new Date().toLocaleString();
    const success = StorageService.deleteAllPatientData(activePatient.id, 'Patient exercised DPDP Right to be Forgotten');
    if (success) {
      setDeletionTimestamp(now);
      setIsDeleted(true);
      setShowDeleteConfirm(false);
      onPatientDeleted();
    }
  };

  const handleSetRetention = (choice: 'now' | '7_days' | 'manual') => {
    if (!activePatient) return;
    if (choice === 'now') {
      handleExecuteDeletion();
      return;
    }

    const updated: PatientCase = {
      ...activePatient,
      demographics: {
        ...activePatient.demographics,
        dataRetentionChoice: choice,
        scheduledDeletionDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
    StorageService.upsertCase(updated);
    setActivePatient(updated);
    setRetentionChoiceSaved(true);
  };

  if (isDeleted) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center animate-in zoom-in-95 duration-200">
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-xl">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">All Your Data Has Been Deleted</h2>
          <p className="text-xs text-slate-500 mb-6">
            In compliance with the Digital Personal Data Protection (DPDP) Act 2023, every record related to your case has been permanently erased.
          </p>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-left space-y-2 text-xs mb-6">
            <div className="flex justify-between">
              <span className="text-slate-400">Timestamp:</span>
              <span className="font-semibold text-slate-800">{deletionTimestamp}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Items Purged:</span>
              <span className="font-semibold text-slate-800">
                Interview audio/transcripts, documents, OCR extracts, queue entries & timeline
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Anonymous Log:</span>
              <span className="font-mono text-[10px] text-teal-700">DPDP-WIPE-VERIFIED</span>
            </div>
          </div>

          <button
            onClick={onBack}
            className="w-full py-3.5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm shadow-md transition-colors cursor-pointer"
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200 shadow-xs transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>DPDP Act 2023 Patient Portal</span>
          </span>
        </div>
      </div>

      {!activePatient ? (
        /* Code & PIN Login Form */
        <div className="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200 shadow-xl max-w-md mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center mb-4 mx-auto">
            <KeyRound className="w-7 h-7" />
          </div>

          <h2 className="text-2xl font-black text-slate-900 text-center mb-1">
            Access My Health Data
          </h2>
          <p className="text-xs text-slate-500 text-center mb-6">
            Enter your 6-digit Patient Code and 4-digit PIN provided upon case submission
          </p>

          <form onSubmit={handleLookup} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                Patient Code or ABHA ID
              </label>
              <input
                type="text"
                value={patientCode}
                onChange={(e) => setPatientCode(e.target.value)}
                placeholder="e.g. 849201 or ABHA"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
                4-Digit Security PIN
              </label>
              <input
                type="password"
                maxLength={4}
                value={accessPin}
                onChange={(e) => setAccessPin(e.target.value)}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50 text-lg font-mono text-slate-900 text-center tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 font-semibold p-2.5 bg-red-50 rounded-xl border border-red-200">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm shadow-md shadow-teal-700/20 transition-all cursor-pointer"
            >
              View My Stored Records
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              Only you and your attending doctor hold access keys. Data is strictly isolated.
            </p>
          </div>
        </div>
      ) : (
        /* Patient Data Record View */
        <div className="space-y-6 animate-in fade-in duration-150">
          {/* Top Bar with Patient Identity & Total Wipe Button */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-extrabold text-slate-900">
                  {activePatient.demographics.name}
                </h2>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                  Token #{activePatient.tokenNumber}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  Code: {activePatient.demographics.patientCode}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {activePatient.demographics.gender}, {activePatient.demographics.age}y • Dept: <span className="capitalize font-semibold text-slate-700">{activePatient.department}</span> • Status: <span className="font-semibold text-teal-700 capitalize">{activePatient.status}</span>
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowDeleteConfirm(true)}
                className="py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-red-600" />
                <span>Delete All My Data</span>
              </button>
            </div>
          </div>

          {/* Consultation Complete Prompt (Requirement 6) */}
          {activePatient.status === 'completed' && (
            <div className="p-5 bg-gradient-to-r from-teal-50 via-white to-teal-50 rounded-3xl border-2 border-teal-300 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-teal-700" />
                <h3 className="font-extrabold text-sm sm:text-base text-teal-950">
                  Your Consultation is Complete
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Your doctor has finished reviewing your case. In accordance with your data privacy rights, choose what happens to your case history next:
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="py-2 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Delete My Data Now
                </button>
                <button
                  onClick={() => handleSetRetention('7_days')}
                  className="py-2 px-4 rounded-xl bg-teal-100 hover:bg-teal-200 text-teal-900 font-bold text-xs transition-colors cursor-pointer"
                >
                  Keep for 7 Days (Auto-Expire)
                </button>
                <button
                  onClick={() => handleSetRetention('manual')}
                  className="py-2 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
                >
                  Keep Until I Delete
                </button>
              </div>

              {retentionChoiceSaved && (
                <p className="text-xs text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Preference saved successfully.
                </p>
              )}
            </div>
          )}

          {/* Section 1: Post-Consultation Discharge Summary if available */}
          {activePatient.postConsultationSummary && (
            <div className="bg-white rounded-3xl p-5 sm:p-7 border border-teal-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                    Post-Consultation Care Plan
                  </span>
                  <h3 className="text-base font-extrabold text-slate-900 mt-1">
                    Doctor's Verified Instructions
                  </h3>
                </div>
                <button
                  onClick={() =>
                    speechService.speakText(
                      activePatient.postConsultationSummary?.patientFriendlyRestatement ||
                        `Doctor diagnosis: ${activePatient.postConsultationSummary?.doctorDiagnosis}`,
                      activePatient.interviewTurns[0]?.questionLang || 'en'
                    )
                  }
                  className="p-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Listen Aloud</span>
                </button>
              </div>

              {/* Patient friendly restatement */}
              {activePatient.postConsultationSummary.patientFriendlyRestatement && (
                <div className="p-4 bg-teal-50/70 rounded-2xl border border-teal-200 text-xs sm:text-sm text-teal-950 leading-relaxed">
                  <p className="font-medium">
                    {activePatient.postConsultationSummary.patientFriendlyRestatement}
                  </p>
                </div>
              )}

              {/* Medicines schedule with icons */}
              {activePatient.postConsultationSummary.medicines.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Prescribed Medicines Schedule
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activePatient.postConsultationSummary.medicines.map((med, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
                        <p className="font-extrabold text-slate-900 text-sm">{med.name}</p>
                        <p className="text-slate-600 font-medium mt-0.5">{med.dose} • {med.timing}</p>
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-200 text-[11px] font-bold">
                          <span className={`px-2 py-0.5 rounded-lg ${med.schedule.morning ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-400 line-through'}`}>
                            🌅 Morning
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg ${med.schedule.afternoon ? 'bg-orange-100 text-orange-900' : 'bg-slate-200 text-slate-400 line-through'}`}>
                            ☀️ Afternoon
                          </span>
                          <span className={`px-2 py-0.5 rounded-lg ${med.schedule.night ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-400 line-through'}`}>
                            🌙 Night
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 2: Chief Complaint & Verified Interview Turns */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              Verified Interview Answers ({activePatient.interviewTurns.length})
            </h3>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
              <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                Chief Complaint
              </span>
              <p className="font-extrabold text-sm text-slate-900">
                {activePatient.chiefComplaint.summary}
              </p>
              <p className="text-slate-500 mt-1">
                Duration: {activePatient.chiefComplaint.duration} • Severity: {activePatient.chiefComplaint.severityScore}/5
              </p>
            </div>

            <div className="space-y-2.5 max-h-[350px] overflow-y-auto pr-1 text-xs">
              {activePatient.interviewTurns.map((turn, i) => (
                <div key={turn.id || i} className="p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <p className="font-bold text-slate-500 text-[11px] mb-0.5">Q: {turn.question}</p>
                  <p className="font-extrabold text-slate-900">A: {turn.answer}</p>
                  {turn.verifiedParaphrase && (
                    <p className="text-[10px] text-teal-700 font-semibold mt-1">
                      Verified paraphrase: "{turn.verifiedParaphrase}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Section 3: Uploaded Documents & OCR extractions */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              Medical Documents & Extractions ({activePatient.documents.length})
            </h3>

            {activePatient.documents.length === 0 ? (
              <p className="text-xs text-slate-400">No documents uploaded for this case.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {activePatient.documents.map((doc) => (
                  <div key={doc.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-extrabold text-slate-900 truncate">{doc.fileName}</p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800 capitalize">
                        {doc.extractedData?.documentType || 'Document'}
                      </span>
                    </div>

                    {doc.fileUrl && (
                      <div className="h-32 bg-slate-200 rounded-xl overflow-hidden flex items-center justify-center">
                        <img
                          src={doc.fileUrl}
                          alt={doc.fileName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    {doc.extractedData && (
                      <div className="text-[11px] text-slate-600 space-y-1 pt-1">
                        <p>Confidence: <strong className="text-teal-800">{doc.extractedData.confidenceScore}%</strong></p>
                        {doc.extractedData.diagnosesMentioned?.length > 0 && (
                          <p>Diagnoses: {doc.extractedData.diagnosesMentioned.join(', ')}</p>
                        )}
                        {doc.extractedData.medicines?.length > 0 && (
                          <p>Medicines: {doc.extractedData.medicines.map((m) => m.name).join(', ')}</p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Timeline */}
          <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">
              Medical Timeline ({activePatient.timeline.length} Events)
            </h3>
            <div className="space-y-2 text-xs">
              {activePatient.timeline.map((item) => (
                <div key={item.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-2xl border border-slate-200">
                  <span className="font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-lg shrink-0">
                    {item.date}
                  </span>
                  <div>
                    <p className="font-extrabold text-slate-900">{item.title}</p>
                    <p className="text-slate-600 mt-0.5">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Permanent Wipe */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7" />
            </div>

            <h3 className="text-lg font-black text-slate-900 mb-2">
              Confirm Permanent Deletion
            </h3>

            <p className="text-xs text-slate-600 leading-relaxed mb-6">
              This permanently removes your answers, documents, and timeline from this device and the hospital queue.
              <strong className="block text-red-700 mt-2 font-bold">This cannot be undone.</strong>
            </p>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="w-1/2 py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteDeletion}
                className="w-1/2 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
              >
                Yes, Delete Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
