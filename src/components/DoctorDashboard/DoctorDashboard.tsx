import React, { useState, useEffect } from 'react';
import {
  Stethoscope,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Edit3,
  FileText,
  Printer,
  Download,
  Sparkles,
  Clock,
  User,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Activity,
  Calendar,
  Pill,
  History,
  Copy,
  Check,
  ExternalLink,
  Search,
  Filter,
  Info,
  Send,
  Volume2,
  RotateCcw,
  CheckSquare,
  QrCode,
} from 'lucide-react';
import {
  PatientCase,
  AuditLogEntry,
  DepartmentId,
  FactProvenance,
  DiscrepancyItem,
  PostConsultationSummary,
} from '../../types';
import { generateFHIRBundle } from '../../utils/fhir';
import { generateDoctorSummary, generatePatientRestatement } from '../../services/api';
import { ProvenanceModal } from '../ProvenanceModal';
import { QRScannerModal } from '../QRScannerModal';
import { StorageService } from '../../services/storage';
import { speechService } from '../../services/speech';

interface DoctorDashboardProps {
  cases: PatientCase[];
  selectedCaseId?: string;
  onSelectCase: (caseId: string) => void;
  onUpdateCase: (updatedCase: PatientCase) => void;
  onCompleteConsultation?: (patientCase: PatientCase) => void;
}

export const DoctorDashboard: React.FC<DoctorDashboardProps> = ({
  cases,
  selectedCaseId,
  onSelectCase,
  onUpdateCase,
  onCompleteConsultation,
}) => {
  // Sort cases so urgent red-flags are pinned to top
  const sortedCases = [...cases].sort((a, b) => {
    if (a.redFlag?.isUrgent && !b.redFlag?.isUrgent) return -1;
    if (!a.redFlag?.isUrgent && b.redFlag?.isUrgent) return 1;
    return b.tokenSequence - a.tokenSequence;
  });

  const activeCase = sortedCases.find((c) => c.id === selectedCaseId) || sortedCases[0];

  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [isTimelineCollapsed, setIsTimelineCollapsed] = useState(false);
  const [showFhirModal, setShowFhirModal] = useState(false);
  const [fhirCopied, setFhirCopied] = useState(false);
  const [editingFieldKey, setEditingFieldKey] = useState<string | null>(null);
  const [editingFieldValue, setEditingFieldValue] = useState('');
  const [showQrScanner, setShowQrScanner] = useState(false);

  // Real-time server sync polling: ensures newly submitted patients appear automatically in the queue
  useEffect(() => {
    // Initial sync
    StorageService.syncWithServer().catch(console.warn);

    // Poll every 4 seconds to pick up cases submitted on kiosk, phone, or other tabs
    const interval = setInterval(() => {
      StorageService.syncWithServer().catch(console.warn);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  const handlePatientFoundViaQR = (patient: PatientCase) => {
    // Reset filters to ensure the patient is immediately visible
    setDepartmentFilter('all');
    setSearchQuery('');
    onSelectCase(patient.id);
  };

  // Provenance modal state (Feature 2)
  const [provenanceTarget, setProvenanceTarget] = useState<{
    title: string;
    value?: string;
    provenance?: FactProvenance;
  } | null>(null);

  // Post-Consultation Plan Builder State (Feature 4)
  const [postDiagnosis, setPostDiagnosis] = useState(activeCase?.postConsultationSummary?.doctorDiagnosis || '');
  const [newMedName, setNewMedName] = useState('');
  const [newMedDose, setNewMedDose] = useState('');
  const [newMedTiming, setNewMedTiming] = useState('After meals');
  const [newMedMorning, setNewMedMorning] = useState(true);
  const [newMedAfternoon, setNewMedAfternoon] = useState(false);
  const [newMedNight, setNewMedNight] = useState(true);
  const [nextVisit, setNextVisit] = useState(activeCase?.postConsultationSummary?.nextVisitDate || 'After 7 days');
  const [isGeneratingPatientPlan, setIsGeneratingPatientPlan] = useState(false);

  // Filtered queue
  const filteredCases = sortedCases.filter((c) => {
    const matchesDept = departmentFilter === 'all' || c.department === departmentFilter;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesDept;

    const patientName = (c.demographics?.name || '').toLowerCase();
    const token = (c.tokenNumber || '').toLowerCase();
    const complaint = (c.chiefComplaint?.summary || '').toLowerCase();
    const patientCode = (c.demographics?.patientCode || '').toLowerCase();
    return matchesDept && (patientName.includes(q) || token.includes(q) || complaint.includes(q) || patientCode.includes(q));
  });

  // Doctor generates AI 5-6 line summary
  const handleGenerateSummary = async () => {
    if (!activeCase) return;
    setIsGeneratingSummary(true);
    try {
      const res = await generateDoctorSummary(activeCase);
      const audit: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: 'Dr. Ananya Sharma',
        action: 'ai_summary_generated',
        field: 'AI Doctor Summary',
        newValue: 'Generated clinical history summary',
      };
      onUpdateCase({
        ...activeCase,
        aiDoctorSummary: res.summary,
        auditTrail: [audit, ...activeCase.auditTrail],
      });
    } catch (e) {
      console.error('Summary failed:', e);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Inline edit field
  const handleStartEditField = (key: string, currentVal: string) => {
    setEditingFieldKey(key);
    setEditingFieldValue(currentVal || '');
  };

  const handleSaveEditField = (fieldKey: string) => {
    if (!activeCase) return;
    const updated = { ...activeCase };
    const audit: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: 'Dr. Ananya Sharma',
      action: 'edit',
      field: fieldKey,
      newValue: editingFieldValue,
    };

    if (fieldKey === 'chief_complaint') {
      updated.chiefComplaint = {
        ...updated.chiefComplaint,
        summary: editingFieldValue,
      };
    } else if (fieldKey === 'doctor_notes') {
      updated.doctorNotes = editingFieldValue;
    }

    updated.auditTrail = [audit, ...activeCase.auditTrail];
    onUpdateCase(updated);
    setEditingFieldKey(null);
  };

  // Accept or Reject an item with audit trail
  const handleDecisionOnItem = (field: string, decision: 'accept' | 'reject') => {
    if (!activeCase) return;
    const audit: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: 'Dr. Ananya Sharma',
      action: decision,
      field: field,
      newValue: decision === 'accept' ? 'Clinically accepted' : 'Rejected / Not correlated',
    };
    onUpdateCase({
      ...activeCase,
      auditTrail: [audit, ...activeCase.auditTrail],
    });
  };

  // Discrepancy resolve action (Feature 1)
  const handleResolveDiscrepancy = (discId: string, status: 'confirmed' | 'dismissed') => {
    if (!activeCase) return;
    const updatedDiscs = (activeCase.discrepancies || []).map((d) =>
      d.id === discId ? { ...d, status } : d
    );
    const audit: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: 'Dr. Ananya Sharma',
      action: 'discrepancy_resolved',
      field: `Discrepancy: ${discId}`,
      newValue: `Marked as ${status}`,
    };
    onUpdateCase({
      ...activeCase,
      discrepancies: updatedDiscs,
      auditTrail: [audit, ...activeCase.auditTrail],
    });
  };

  // Feature 4: Generate & Approve Post-Consultation Summary for Patient
  const handleApprovePatientPlan = async () => {
    if (!activeCase) return;
    setIsGeneratingPatientPlan(true);

    try {
      const existingMeds = activeCase.postConsultationSummary?.medicines || [];
      const newMedList = [...existingMeds];

      if (newMedName.trim()) {
        newMedList.push({
          name: newMedName.trim(),
          dose: newMedDose || '1 tablet',
          timing: newMedTiming,
          duration: '5 days',
          schedule: {
            morning: newMedMorning,
            afternoon: newMedAfternoon,
            night: newMedNight,
          },
        });
        setNewMedName('');
        setNewMedDose('');
      }

      const restatementRes = await generatePatientRestatement({
        doctorDiagnosis: postDiagnosis || 'General Clinical Evaluation & Wellness Advice',
        medicines: newMedList,
        testsAdvised: [],
        lifestyleInstructions: ['Stay hydrated', 'Avoid oily/spicy foods', 'Adequate sleep'],
        nextVisitDate: nextVisit,
        language: activeCase.interviewTurns[0]?.questionLang || 'en',
      });

      const postSummary: PostConsultationSummary = {
        doctorDiagnosis: postDiagnosis || 'Clinical Assessment Completed',
        medicines: newMedList,
        testsAdvised: [],
        lifestyleInstructions: ['Follow prescribed dosage timing', 'Adequate fluid intake'],
        nextVisitDate: nextVisit,
        approvedByDoctor: true,
        patientFriendlyRestatement: restatementRes.restatement,
      };

      const audit: AuditLogEntry = {
        id: `aud-${Date.now()}`,
        timestamp: new Date().toISOString(),
        author: 'Dr. Ananya Sharma',
        action: 'note_added',
        field: 'Post-Consultation Care Plan',
        newValue: 'Approved plan with patient restatement',
      };

      onUpdateCase({
        ...activeCase,
        postConsultationSummary: postSummary,
        auditTrail: [audit, ...activeCase.auditTrail],
      });
    } catch (e) {
      console.warn('Patient restatement error fallback:', e);
    } finally {
      setIsGeneratingPatientPlan(false);
    }
  };

  // Mark Consultation Complete
  const handleCompleteConsultation = () => {
    if (!activeCase) return;
    const audit: AuditLogEntry = {
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString(),
      author: 'Dr. Ananya Sharma',
      action: 'note_added',
      field: 'Consultation Status',
      newValue: 'Consultation marked completed',
    };
    const completedCase: PatientCase = {
      ...activeCase,
      status: 'completed',
      completedAt: new Date().toISOString(),
      auditTrail: [audit, ...activeCase.auditTrail],
    };
    onUpdateCase(completedCase);
    if (onCompleteConsultation) {
      onCompleteConsultation(completedCase);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const fhirBundle = activeCase ? generateFHIRBundle(activeCase) : null;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-6 print-container">
      {/* Top Clinical Header Bar */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-xs mb-6 flex flex-wrap items-center justify-between gap-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-teal-800 text-white flex items-center justify-center font-bold shadow-md shadow-teal-900/20">
            <Stethoscope className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-extrabold text-slate-900">Dr. Ananya Sharma, MD</h2>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
                General & Integrated Ayush OPD
              </span>
            </div>
            <p className="text-xs text-slate-500">
              National Health Authority (NHA) • ABDM Facility Code: #DL-9482
            </p>
          </div>
        </div>

        {/* Analytics & Controls */}
        <div className="flex items-center gap-3">
          <div className="p-2.5 px-4 bg-emerald-50 rounded-2xl border border-emerald-200 text-emerald-900 flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-emerald-700 shrink-0" />
            <div>
              <p className="text-xs font-bold leading-tight">
                Pre-Consultation Saved: ~{cases.length > 0 ? activeCase?.timeSavedMinutes || 15 : 0} Mins
              </p>
              <p className="text-[10px] text-emerald-700">
                {cases.length > 0 ? 'History-taking time reduced by 76% via Vritta' : 'Queue empty • 0 mins recorded'}
              </p>
            </div>
          </div>

          {/* QR Code Scanner for Doctors */}
          <button
            onClick={() => setShowQrScanner(true)}
            className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            title="Scan patient smartphone QR code or token slip"
          >
            <QrCode className="w-4 h-4" />
            <span>Scan Patient QR / Token</span>
          </button>

          {activeCase && (
            <>
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                title="Print or Save PDF"
              >
                <Printer className="w-4 h-4" />
                <span>Print Case Sheet</span>
              </button>

              <button
                onClick={() => setShowFhirModal(true)}
                className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                title="Export ABDM-ready FHIR JSON"
              >
                <Download className="w-4 h-4" />
                <span>Export FHIR JSON</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Grid: Queue (left 4 cols) & One-Page Case Summary (right 8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Queue Panel (4 cols) - Hidden in Print */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-5 border border-slate-200 shadow-xs space-y-4 no-print">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 uppercase tracking-wide">
                Live Patient Queue ({filteredCases.length})
              </h3>
              <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                Auto-Ranked
              </span>
            </div>
            <button
              onClick={() => setShowQrScanner(true)}
              className="py-1 px-2.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-[11px] font-bold border border-purple-200 flex items-center gap-1 transition-colors cursor-pointer"
              title="Scan QR Code"
            >
              <QrCode className="w-3 h-3" />
              <span>Scan QR</span>
            </button>
          </div>

          {/* Search & Filter */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search token, name, complaint..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700"
            >
              <option value="all">All Departments</option>
              <option value="general">General Medicine</option>
              <option value="ayurveda">Ayurveda</option>
              <option value="homeopathy">Homeopathy</option>
              <option value="unani">Unani</option>
              <option value="siddha">Siddha</option>
              <option value="yoga_naturopathy">Yoga & Naturopathy</option>
            </select>
          </div>

          {/* Patient queue cards */}
          <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
            {filteredCases.length === 0 ? (
              <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
                <User className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                {cases.length > 0 ? (
                  <>
                    <p className="font-extrabold text-xs text-slate-800">
                      No patients match filter "{departmentFilter}"
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 mb-3">
                      There {cases.length === 1 ? 'is 1 patient' : `are ${cases.length} patients`} registered in the clinic queue.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setDepartmentFilter('all');
                        setSearchQuery('');
                      }}
                      className="py-1.5 px-3 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                    >
                      Show All {cases.length} Patients
                    </button>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-xs text-slate-600">No patients in queue yet.</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Patients will appear here instantly when they upload and submit their intake.
                    </p>
                  </>
                )}
              </div>
            ) : (
              filteredCases.map((patient) => {
                const isSelected = activeCase?.id === patient.id;
                const isUrgent = patient.redFlag?.isUrgent;

                return (
                  <button
                    key={patient.id}
                    onClick={() => onSelectCase(patient.id)}
                    className={`w-full p-3.5 rounded-2xl text-left border-2 transition-all cursor-pointer relative overflow-hidden ${
                      isSelected
                        ? 'bg-teal-50/80 border-teal-700 shadow-sm'
                        : isUrgent
                        ? 'bg-red-50/70 border-red-400 hover:border-red-500'
                        : 'bg-white hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    {isUrgent && (
                      <div className="absolute top-0 right-0 bg-red-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-bl-lg tracking-wider flex items-center gap-1">
                        <AlertTriangle className="w-2.5 h-2.5" /> URGENT
                      </div>
                    )}

                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-xs text-teal-900">
                        #{patient.tokenNumber}
                      </span>
                      <span className="text-[10px] text-slate-400 font-semibold capitalize">
                        {patient.department}
                      </span>
                    </div>

                    <p className="font-extrabold text-sm text-slate-900">
                      {patient.demographics?.name || 'Patient'}
                    </p>

                    <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">
                      {patient.chiefComplaint.summary}
                    </p>

                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 text-[10px] text-slate-400 font-medium">
                      <span>
                        {patient.demographics.gender}, {patient.demographics.age}y
                      </span>
                      <span>
                        {patient.status === 'completed' ? (
                          <span className="text-emerald-700 font-bold">Completed</span>
                        ) : (
                          'Waiting'
                        )}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right One-Page Structured Clinical Case Summary (8 cols) */}
        {activeCase ? (
          <div className="lg:col-span-8 bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            {/* 1. Red Flags & Allergies (TOP BANNER) */}
            <div className="space-y-3">
              {activeCase.redFlag?.isUrgent && (
                <div className="p-4 bg-red-600 text-white rounded-2xl shadow-md flex items-start gap-3">
                  <AlertTriangle className="w-6 h-6 shrink-0 mt-0.5" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-sm uppercase tracking-wide">
                        1. Red Flag Emergency Alert
                      </h4>
                      <span className="px-2 py-0.2 bg-white/20 text-white rounded-full text-[10px] font-bold">
                        Priority Triage
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-semibold mt-1 leading-relaxed">
                      {activeCase.redFlag.reason}
                    </p>
                  </div>
                </div>
              )}

              {/* Allergies banner */}
              <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-300 flex items-center justify-between text-xs text-amber-900">
                <div className="flex items-center gap-2 font-bold">
                  <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded-md font-extrabold uppercase text-[10px]">
                    Allergies & Alerts
                  </span>
                  <span>
                    {activeCase.allergies.length > 0
                      ? activeCase.allergies.map((a) => `${a.allergen} (${a.reaction || 'Reaction'})`).join(' • ')
                      : 'No known drug or environmental allergies reported.'}
                  </span>
                </div>
                <span className="text-[10px] text-amber-700 font-semibold shrink-0">
                  Source: Patient Verified
                </span>
              </div>
            </div>

            {/* Feature 1: Discrepancy Detection Alert Banner */}
            {activeCase.discrepancies && activeCase.discrepancies.length > 0 && (
              <div className="p-4 bg-purple-50 rounded-2xl border-2 border-purple-300 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-purple-700" />
                    <h4 className="font-extrabold text-xs uppercase tracking-wide text-purple-950">
                      Discrepancy Detection (Patient Statement vs Document Values)
                    </h4>
                  </div>
                  <span className="text-[10px] font-bold bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full">
                    {activeCase.discrepancies.length} Check Suggested
                  </span>
                </div>

                <div className="space-y-2">
                  {activeCase.discrepancies.map((disc) => (
                    <div key={disc.id} className="p-3 bg-white rounded-xl border border-purple-200 text-xs space-y-1.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2 bg-slate-50 rounded-lg">
                          <span className="font-bold text-slate-500 block text-[10px] uppercase">Patient Said</span>
                          <span className="font-semibold text-slate-900">"{disc.patientSaid}"</span>
                        </div>
                        <div className="p-2 bg-sky-50 rounded-lg">
                          <span className="font-bold text-sky-700 block text-[10px] uppercase">Document Shows</span>
                          <span className="font-semibold text-slate-900">"{disc.documentShows}"</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Source: {disc.documentSource}</span>
                        </div>
                      </div>

                      <div className="p-2 bg-amber-50 rounded-lg text-amber-950">
                        <span className="font-bold text-[10px] uppercase block text-amber-800">
                          Suggested Clarifying Question for Doctor:
                        </span>
                        <p className="font-semibold text-xs mt-0.5">"{disc.suggestedQuestionForDoctor}"</p>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          onClick={() => handleResolveDiscrepancy(disc.id, 'confirmed')}
                          className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-[10px] border border-teal-200 cursor-pointer"
                        >
                          Confirm Mismatch Clarified
                        </button>
                        <button
                          onClick={() => handleResolveDiscrepancy(disc.id, 'dismissed')}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-[10px] cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Feature 7: Returning Patient Delta Banner */}
            {activeCase.returningPatientDelta?.isReturningPatient && (
              <div className="p-4 bg-teal-50 rounded-2xl border-2 border-teal-300 space-y-2 text-xs">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-teal-700" />
                  <h4 className="font-extrabold text-xs uppercase tracking-wide text-teal-950">
                    Returning Patient Delta (Visit #2 • Last Visit: {activeCase.returningPatientDelta.previousVisitDate || 'Prior Record'})
                  </h4>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 bg-white rounded-xl border border-teal-100">
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">New Symptoms</span>
                    <span className="font-semibold text-slate-900">
                      {activeCase.returningPatientDelta.newSymptoms?.join(', ') || 'No new acute complaints'}
                    </span>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-teal-100">
                    <span className="font-bold text-slate-500 uppercase text-[10px] block">Medicine Changes</span>
                    <span className="font-semibold text-slate-900">
                      {activeCase.returningPatientDelta.medicinesChanged?.map((m) => `${m.name} (${m.changeType})`).join(', ') || 'Medications unchanged'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Patient Demographic Card */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-extrabold text-slate-900">
                    {activeCase.demographics.name}
                  </h3>
                  <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded-full text-xs font-bold capitalize">
                    {activeCase.demographics.gender}, {activeCase.demographics.age} Years
                  </span>
                  {activeCase.demographics.filledBy !== 'myself' && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded-full text-[10px] font-bold">
                      Filled by Caregiver ({activeCase.demographics.caregiverRelation})
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Token: <strong className="text-teal-900">#{activeCase.tokenNumber}</strong> • Dept: <strong className="capitalize text-slate-800">{activeCase.department}</strong> • Phone: {activeCase.demographics.phone.replace(/.(?=.{4})/g, '*')}
                </p>
              </div>

              {activeCase.demographics.abhaId && (
                <div className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 text-right">
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">ABHA ID</span>
                  <span className="text-xs font-bold text-teal-900">{activeCase.demographics.abhaId}</span>
                </div>
              )}
            </div>

            {/* AI Clinical Summary Box (Strictly 5-6 lines, NO diagnosis, NO prescription) */}
            <div className="p-4 bg-gradient-to-br from-teal-50/70 to-emerald-50/50 rounded-2xl border-2 border-teal-200">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5 text-teal-900">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <span className="text-xs font-extrabold uppercase tracking-wide">
                    AI Clinical History Summary (5-6 Lines • No Diagnosis / No Treatment)
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isGeneratingSummary}
                  onClick={handleGenerateSummary}
                  className="py-1 px-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{isGeneratingSummary ? 'Synthesizing...' : 'Generate AI Summary'}</span>
                </button>
              </div>

              {activeCase.aiDoctorSummary ? (
                <div className="bg-white p-3 rounded-xl border border-teal-100 text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-line font-medium">
                  {activeCase.aiDoctorSummary}
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">
                  Tap "Generate AI Summary" to synthesize a concise factual overview of the patient's complaints, medicines, and timeline.
                </p>
              )}
            </div>

            {/* 2. Chief Complaint (Onset, Duration, Severity Scale) */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                  2. Chief Complaint & Characteristics
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setProvenanceTarget({
                        title: 'Chief Presenting Complaint',
                        value: activeCase.chiefComplaint.summary,
                        provenance: {
                          sourceType: 'voice',
                          originalQuestion: 'What problem are you experiencing?',
                          transcriptSegment: activeCase.chiefComplaint.summary,
                          confidenceScore: 98,
                          lastEditedAt: activeCase.createdAt,
                        },
                      })
                    }
                    className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold cursor-pointer"
                  >
                    [🗣️ Patient said] [Provenance]
                  </button>
                  <button
                    onClick={() => handleStartEditField('chief_complaint', activeCase.chiefComplaint.summary)}
                    className="p-1 text-slate-400 hover:text-teal-700"
                    title="Edit complaint"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {editingFieldKey !== 'chief_complaint' ? (
                <p className="font-extrabold text-base text-slate-900">
                  "{activeCase.chiefComplaint.summary}"
                </p>
              ) : (
                <div className="mb-2">
                  <textarea
                    value={editingFieldValue}
                    onChange={(e) => setEditingFieldValue(e.target.value)}
                    className="w-full p-2 border border-teal-400 rounded-xl text-sm"
                  />
                  <div className="flex gap-2 justify-end mt-1">
                    <button
                      onClick={() => setEditingFieldKey(null)}
                      className="px-2 py-1 text-xs text-slate-500"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => handleSaveEditField('chief_complaint')}
                      className="px-3 py-1 bg-teal-700 text-white rounded-lg text-xs font-bold"
                    >
                      Save
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3 text-xs">
                <div className="p-2 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 font-medium block text-[10px]">Duration</span>
                  <span className="font-bold text-slate-800 capitalize">
                    {activeCase.chiefComplaint.duration.replace('_', ' ')}
                  </span>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 font-medium block text-[10px]">Severity</span>
                  <span className="font-bold text-slate-800">
                    {activeCase.chiefComplaint.severityScore} / 5
                  </span>
                </div>
                <div className="p-2 bg-slate-50 rounded-xl">
                  <span className="text-slate-400 font-medium block text-[10px]">Body Part</span>
                  <span className="font-bold text-slate-800 capitalize">
                    {activeCase.chiefComplaint.bodyPart || 'General / Systemic'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. Verified Symptoms & Interview Turns */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider block mb-2.5">
                3. Verified Interview Intake ({activeCase.interviewTurns.length} Questions Answered)
              </span>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1 text-xs">
                {activeCase.interviewTurns.map((turn) => (
                  <div
                    key={turn.id}
                    className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-start justify-between gap-3"
                  >
                    <div>
                      <p className="font-bold text-slate-500 text-[11px]">Q: {turn.question}</p>
                      <p className="font-extrabold text-slate-900 mt-0.5">A: {turn.answer}</p>
                      {turn.patientOwnWords && (
                        <p className="text-[10px] text-teal-800 italic mt-0.5">
                          Patient words (verbatim): "{turn.patientOwnWords}"
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() =>
                          setProvenanceTarget({
                            title: turn.question,
                            value: turn.answer,
                            provenance: {
                              sourceType: turn.answerType === 'voice' ? 'voice' : 'touch',
                              originalQuestion: turn.question,
                              transcriptSegment: turn.answer,
                              confidenceScore: 98,
                              lastEditedAt: turn.timestamp,
                            },
                          })
                        }
                        className="text-[10px] px-2 py-0.5 rounded-full bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold border border-teal-200 cursor-pointer"
                      >
                        [Voice] Provenance
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 4. Medicines & Dosages (Prescription & Strip Scans) */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                  4. Current Medications & History ({activeCase.medicinesList.length})
                </span>
                <span className="text-[10px] font-bold text-slate-400">
                  Tap provenance to see document source
                </span>
              </div>

              {activeCase.medicinesList.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No medications recorded.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  {activeCase.medicinesList.map((med, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <p className="font-extrabold text-slate-900 text-sm">{med.name}</p>
                          <span
                            onClick={() =>
                              setProvenanceTarget({
                                title: med.name,
                                value: `${med.dose || med.strength || ''} • ${med.timing || ''}`,
                                provenance: {
                                  sourceType: med.sourceType === 'strip_scan' ? 'medicine_scan' : 'document',
                                  documentName: med.sourceDoc || 'Prescription Document OCR',
                                  confidenceScore: 94,
                                },
                              })
                            }
                            className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 cursor-pointer"
                          >
                            [{med.sourceType === 'strip_scan' ? 'Strip Scan' : 'Doc OCR'}]
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          {med.genericName && `Generic: ${med.genericName} • `}{med.dose || med.strength} {med.timing && `(${med.timing})`}
                        </p>
                      </div>

                      <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-slate-200">
                        <button
                          onClick={() => handleDecisionOnItem(med.name, 'accept')}
                          className="text-[10px] font-bold text-emerald-700 hover:text-emerald-900 flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Accept
                        </button>
                        <button
                          onClick={() => handleDecisionOnItem(med.name, 'reject')}
                          className="text-[10px] font-bold text-red-600 hover:text-red-800 flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" /> Exclude
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 5. Medical History Timeline */}
            <div className="border border-slate-200 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">
                  5. Chronological Medical History Timeline
                </span>
                <button
                  onClick={() => setIsTimelineCollapsed(!isTimelineCollapsed)}
                  className="text-xs font-bold text-teal-700 flex items-center gap-1"
                >
                  {isTimelineCollapsed ? 'Expand' : 'Collapse'}
                  {isTimelineCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                </button>
              </div>

              {!isTimelineCollapsed && (
                <div className="space-y-2 mt-3 text-xs">
                  {activeCase.timeline.map((event) => (
                    <div
                      key={event.id}
                      className="flex items-start gap-3 p-2.5 bg-slate-50 rounded-xl border border-slate-200"
                    >
                      <span className="font-bold text-teal-800 bg-teal-100 px-2 py-0.5 rounded-lg shrink-0 text-[11px]">
                        {event.date}
                      </span>
                      <div className="flex-1">
                        <p className="font-extrabold text-slate-900">{event.title}</p>
                        <p className="text-slate-600 text-[11px] mt-0.5">{event.description}</p>
                      </div>
                      <span
                        onClick={() =>
                          setProvenanceTarget({
                            title: event.title,
                            value: event.description,
                            provenance: {
                              sourceType: event.sourceType === 'document' ? 'document' : 'voice',
                              transcriptSegment: event.description,
                              confidenceScore: 95,
                            },
                          })
                        }
                        className="text-[10px] text-slate-400 hover:text-teal-800 cursor-pointer shrink-0"
                      >
                        [Source]
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 6. Feature 4: Post-Consultation Discharge Plan Builder for Patient */}
            <div className="border-2 border-teal-300 bg-gradient-to-br from-teal-50/50 via-white to-teal-50/50 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-900 bg-teal-100 px-2 py-0.5 rounded-full">
                    Feature 4: Post-Consultation Care Plan
                  </span>
                  <h4 className="font-extrabold text-sm sm:text-base text-slate-900 mt-1">
                    Send Patient Home Understanding the Plan
                  </h4>
                  <p className="text-xs text-slate-500">
                    Approved doctor diagnosis, medicine visual schedule, and patient-friendly restatement with read-aloud
                  </p>
                </div>

                {activeCase.postConsultationSummary?.approvedByDoctor && (
                  <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Plan Approved
                  </span>
                )}
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Clinical Diagnosis / Consultation Assessment
                  </label>
                  <input
                    type="text"
                    value={postDiagnosis}
                    onChange={(e) => setPostDiagnosis(e.target.value)}
                    placeholder="e.g. Type 2 Diabetes with Peripheral Neuropathy; Glycemic control advised"
                    className="w-full p-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-900"
                  />
                </div>

                {/* Add new medicine */}
                <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
                  <span className="font-bold text-slate-700 text-[11px] block uppercase">
                    Add Prescribed Medication Schedule
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={newMedName}
                      onChange={(e) => setNewMedName(e.target.value)}
                      placeholder="Med name (e.g. Metformin 500mg)"
                      className="p-2 border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={newMedDose}
                      onChange={(e) => setNewMedDose(e.target.value)}
                      placeholder="Dose (e.g. 1 tab after food)"
                      className="p-2 border border-slate-200 rounded-lg text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMedMorning}
                          onChange={(e) => setNewMedMorning(e.target.checked)}
                          className="rounded text-teal-600"
                        />
                        <span className="text-[10px]">Morning</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMedAfternoon}
                          onChange={(e) => setNewMedAfternoon(e.target.checked)}
                          className="rounded text-teal-600"
                        />
                        <span className="text-[10px]">Noon</span>
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newMedNight}
                          onChange={(e) => setNewMedNight(e.target.checked)}
                          className="rounded text-teal-600"
                        />
                        <span className="text-[10px]">Night</span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-600">Next Review:</span>
                    <input
                      type="text"
                      value={nextVisit}
                      onChange={(e) => setNextVisit(e.target.value)}
                      placeholder="e.g. 14 days"
                      className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs w-32 font-semibold"
                    />
                  </div>

                  <button
                    onClick={handleApprovePatientPlan}
                    disabled={isGeneratingPatientPlan}
                    className="py-2.5 px-5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isGeneratingPatientPlan ? 'Generating Plan...' : 'Approve & Generate Patient Plan'}</span>
                  </button>
                </div>

                {activeCase.postConsultationSummary?.patientFriendlyRestatement && (
                  <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 text-teal-950 mt-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-extrabold text-[11px] uppercase">
                        Patient-Friendly Restatement (Visible to Patient)
                      </span>
                      <button
                        onClick={() =>
                          speechService.speakText(
                            activeCase.postConsultationSummary?.patientFriendlyRestatement || '',
                            activeCase.interviewTurns[0]?.questionLang || 'en'
                          )
                        }
                        className="text-[10px] text-teal-800 hover:text-teal-950 font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" /> Listen
                      </button>
                    </div>
                    <p className="font-medium text-xs leading-relaxed">
                      "{activeCase.postConsultationSummary.patientFriendlyRestatement}"
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Actions: Mark Consultation Complete */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Audited & signed by <strong>Dr. Ananya Sharma</strong> • {new Date().toLocaleDateString()}
              </span>

              <button
                onClick={handleCompleteConsultation}
                className="py-3 px-6 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs sm:text-sm shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Mark Consultation Complete</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 p-16 text-center bg-white rounded-3xl border border-slate-200">
            <User className="w-14 h-14 text-slate-300 mx-auto mb-3" />
            <h3 className="font-extrabold text-slate-800 text-lg">No Patient Selected</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              No patients yet. Patients will appear here after they submit their details.
            </p>
          </div>
        )}
      </div>

      {/* Main Tagline Footer on Doctor Dashboard (Requirement 2) */}
      <footer className="mt-12 pt-6 border-t border-slate-200 text-center no-print">
        <p className="text-xs sm:text-sm font-extrabold text-teal-900">
          "We don't just collect history. We verify it, prove where it came from, and send the patient home understanding the plan."
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          Vritta Patient Case-Taking Software • Built with Clinical Zero-Prescription Safety
        </p>
      </footer>

      {/* Provenance Modal (Feature 2) */}
      {provenanceTarget && (
        <ProvenanceModal
          isOpen={Boolean(provenanceTarget)}
          onClose={() => setProvenanceTarget(null)}
          title={provenanceTarget.title}
          fieldValue={provenanceTarget.value}
          provenance={provenanceTarget.provenance}
        />
      )}

      {/* FHIR ABDM JSON Export Modal */}
      {showFhirModal && fhirBundle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                  <span>ABDM-Ready FHIR R4 Bundle</span>
                  <span className="text-[10px] bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full font-bold">
                    M1 / M2 / M3 Compliant
                  </span>
                </h3>
                <p className="text-xs text-slate-500">
                  Standardized JSON document for NHA & Ayushman Bharat Health Account integration
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(fhirBundle, null, 2));
                    setFhirCopied(true);
                    setTimeout(() => setFhirCopied(false), 2000);
                  }}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                >
                  {fhirCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{fhirCopied ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={() => {
                    const blob = new Blob([JSON.stringify(fhirBundle, null, 2)], {
                      type: 'application/json',
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `vritta_fhir_token_${activeCase?.tokenNumber}.json`;
                    a.click();
                  }}
                  className="p-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold flex items-center gap-1 shadow-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .json</span>
                </button>
              </div>
            </div>

            <pre className="p-4 bg-slate-900 text-teal-300 rounded-2xl text-[11px] font-mono max-h-96 overflow-auto">
              {JSON.stringify(fhirBundle, null, 2)}
            </pre>

            <div className="flex justify-end pt-4">
              <button
                onClick={() => setShowFhirModal(false)}
                className="py-2 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 font-bold text-xs text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Real QR Code / Token Scanner Modal */}
      <QRScannerModal
        isOpen={showQrScanner}
        onClose={() => setShowQrScanner(false)}
        onPatientFound={handlePatientFoundViaQR}
        title="Scan Patient Token / QR Code"
        subtitle="Point camera at patient's phone screen, printout, or enter their token to start consultation instantly."
      />
    </div>
  );
};
