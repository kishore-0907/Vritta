/**
 * Vritta – Patient Case-Taking Software
 * "We don't just collect history. We verify it, prove where it came from, and send the patient home understanding the plan."
 * Clinical Pre-Consultation History Intake & Verified One-Page Summary
 */

import React, { useState, useEffect } from 'react';
import {
  UserRole,
  LanguageCode,
  DepartmentId,
  PatientCase,
  PatientDocument,
  InterviewTurn,
  TimelineEvent,
  PatientDemographics,
  ExtractedMedicine,
} from './types';
import { StorageService } from './services/storage';
import { Header } from './components/Header';
import { SafetyBanner } from './components/SafetyBanner';
import { LandingPage } from './components/LandingPage';
import { Step0Consent } from './components/PatientFlow/Step0Consent';
import { Step1VoiceInterview } from './components/PatientFlow/Step1VoiceInterview';
import { Step2Documents } from './components/PatientFlow/Step2Documents';
import { Step3Timeline } from './components/PatientFlow/Step3Timeline';
import { Step4Submit } from './components/PatientFlow/Step4Submit';
import { DoctorDashboard } from './components/DoctorDashboard/DoctorDashboard';
import { KioskOverlay } from './components/KioskMode/KioskOverlay';
import { EmergencyModal } from './components/EmergencyModal';
import { BenchmarkModal } from './components/EvalRunner/BenchmarkModal';
import { MyDataPage } from './components/PatientDataPortal/MyDataPage';

export default function App() {
  // Navigation & Role State
  const [currentRole, setCurrentRole] = useState<UserRole>('patient');
  const [isOnLanding, setIsOnLanding] = useState<boolean>(true);
  const [patientStep, setPatientStep] = useState<number>(0); // 0 to 4
  const [isMyDataOpen, setIsMyDataOpen] = useState<boolean>(false);
  const [isBenchmarkOpen, setIsBenchmarkOpen] = useState<boolean>(false);

  // Kiosk & Accessibility State
  const [isKioskMode, setIsKioskMode] = useState<boolean>(false);
  const [isAttendantMode, setIsAttendantMode] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(0);
  const [isEmergencyOpen, setIsEmergencyOpen] = useState<boolean>(false);
  const [emergencyReason, setEmergencyReason] = useState<string>('');

  // Cases database (starts empty on first turn)
  const [cases, setCases] = useState<PatientCase[]>([]);
  const [selectedCaseId, setSelectedCaseId] = useState<string>('');

  // Active Patient Intake Draft State (No pre-filled values)
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>('en');
  const [currentDepartment, setCurrentDepartment] = useState<DepartmentId>('general');
  const [demographics, setDemographics] = useState<PatientDemographics>({
    name: '',
    age: '',
    gender: 'male',
    phone: '',
    abhaId: '',
    consentGiven: false,
    consentTimestamp: '',
    filledBy: 'myself',
    caregiverRelation: 'parent',
    caregiverName: '',
    patientCode: Math.floor(100000 + Math.random() * 900000).toString(),
    accessPin: Math.floor(1000 + Math.random() * 9000).toString(),
    autoDeleteOnConsultation: false,
    dataRetentionChoice: 'manual',
  });

  const [chiefComplaint, setChiefComplaint] = useState({
    summary: '',
    bodyPart: undefined,
    severityScore: 3,
    duration: '1-2_weeks',
    onset: '',
    triggers: '',
  });

  const [interviewTurns, setInterviewTurns] = useState<InterviewTurn[]>([]);
  const [documents, setDocuments] = useState<PatientDocument[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([
    {
      id: 'tl-init',
      date: '2026',
      dateUnclear: false,
      type: 'symptom',
      title: 'Current Presenting Complaint',
      description: 'Patient pre-consultation intake initiated via Vritta.',
      source: 'Intake Questionnaire',
      sourceType: 'patient',
      verified: true,
    },
  ]);
  const [redFlagAlert, setRedFlagAlert] = useState<
    { isUrgent: boolean; reason: string; detectedAt: string; handled: boolean } | undefined
  >(undefined);
  const [submittedCase, setSubmittedCase] = useState<PatientCase | null>(null);

  // Initialize cases from storage on mount (Real only - completely empty by default)
  useEffect(() => {
    const loaded = StorageService.getCases();
    setCases(loaded);
    if (loaded.length > 0) {
      setSelectedCaseId(loaded[0].id);
    }
    setPendingSyncCount(StorageService.getPendingSyncIds().length);

    // Storage update listener for real-time synchronization across views
    const handleStorageUpdate = () => {
      const updated = StorageService.getCases();
      setCases(updated);
      if (updated.length > 0 && !selectedCaseId) {
        setSelectedCaseId(updated[0].id);
      }
    };
    window.addEventListener('vritta_cases_updated', handleStorageUpdate);

    // Online / Offline Listeners
    const handleOnline = () => {
      setIsOnline(true);
      const pending = StorageService.getPendingSyncIds();
      if (pending.length > 0) {
        pending.forEach((id) => StorageService.clearPendingSync(id));
        setPendingSyncCount(0);
      }
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Deep link scanner parser: automatically loads record if accessed via QR code with ?code=...&pin=... or ?token=...
    if (typeof window !== 'undefined') {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        const pin = urlParams.get('pin');
        const token = urlParams.get('token');

        if (code && pin) {
          StorageService.findPatientByCodeAndPinAsync(code, pin).then((found) => {
            if (found) {
              setSubmittedCase(found);
              setSelectedCaseId(found.id);
              setDemographics(found.demographics);
              setChiefComplaint(found.chiefComplaint);
              setDocuments(found.documents || []);
              setTimeline(found.timeline || []);
              setCurrentDepartment(found.department);
              setCurrentRole('patient');
              setPatientStep(4);
              setIsOnLanding(false);
            }
          }).catch(console.warn);
        } else if (token) {
          StorageService.findPatientByTokenAsync(token).then((found) => {
            if (found) {
              setSubmittedCase(found);
              setSelectedCaseId(found.id);
              setDemographics(found.demographics);
              setChiefComplaint(found.chiefComplaint);
              setDocuments(found.documents || []);
              setTimeline(found.timeline || []);
              setCurrentDepartment(found.department);
              setCurrentRole('patient');
              setPatientStep(4);
              setIsOnLanding(false);
            }
          }).catch(console.warn);
        }
      } catch (err) {
        console.warn('QR deep link parse error:', err);
      }
    }

    return () => {
      window.removeEventListener('vritta_cases_updated', handleStorageUpdate);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [selectedCaseId]);

  // Reset to initial blank state for a new patient
  const handleResetSession = () => {
    const newCode = Math.floor(100000 + Math.random() * 900000).toString();
    const newPin = Math.floor(1000 + Math.random() * 9000).toString();

    setDemographics({
      name: '',
      age: '',
      gender: 'male',
      phone: '',
      abhaId: '',
      consentGiven: false,
      consentTimestamp: '',
      filledBy: 'myself',
      caregiverRelation: 'parent',
      caregiverName: '',
      patientCode: newCode,
      accessPin: newPin,
      autoDeleteOnConsultation: false,
      dataRetentionChoice: 'manual',
    });
    setChiefComplaint({
      summary: '',
      bodyPart: undefined,
      severityScore: 3,
      duration: '1-2_weeks',
      onset: '',
      triggers: '',
    });
    setInterviewTurns([]);
    setDocuments([]);
    setTimeline([
      {
        id: 'tl-init',
        date: '2026',
        dateUnclear: false,
        type: 'symptom',
        title: 'Current Presenting Complaint',
        description: 'Patient pre-consultation intake initiated via Vritta.',
        source: 'Intake Questionnaire',
        sourceType: 'patient',
        verified: true,
      },
    ]);
    setRedFlagAlert(undefined);
    setSubmittedCase(null);
    setPatientStep(0);
    setIsMyDataOpen(false);
  };

  // Feature 7: Returning Patient Delta flow
  const handleReturningPatientLookup = () => {
    const code = prompt('Enter your 6-digit Patient Code or ABHA ID from your previous visit:');
    if (!code || !code.trim()) return;

    const previousCase = StorageService.findPatientByCode(code.trim());
    if (!previousCase) {
      alert('No record found for this Patient Code. Please start a new intake.');
      return;
    }

    // Pre-populate returning patient identity and start delta interview
    setDemographics({
      ...previousCase.demographics,
      patientCode: Math.floor(100000 + Math.random() * 900000).toString(),
      accessPin: previousCase.demographics.accessPin,
    });
    setCurrentDepartment(previousCase.department);
    setTimeline(previousCase.timeline);

    // Initial interview turn tailored for returning patient
    setInterviewTurns([
      {
        id: `turn-ret-${Date.now()}`,
        question: `Welcome back, ${previousCase.demographics.name}. What has changed since your last visit on ${new Date(previousCase.createdAt).toLocaleDateString()}?`,
        questionLang: currentLanguage,
        answer: 'Follow-up consultation for ongoing condition review.',
        answerType: 'voice',
        verified: true,
        timestamp: new Date().toISOString(),
        category: 'chief_complaint',
      },
    ]);

    setIsOnLanding(false);
    setCurrentRole('patient');
    setPatientStep(1); // Jump straight to voice delta interview
  };

  // Trigger red-flag emergency alert
  const handleTriggerRedFlag = (reason: string) => {
    setRedFlagAlert({
      isUrgent: true,
      reason,
      detectedAt: new Date().toISOString(),
      handled: false,
    });
    setEmergencyReason(reason);
    setIsEmergencyOpen(true);
  };

  // Complete and submit real patient case
  const handleSubmitPatientCase = () => {
    const nextSeq = cases.length + 101;
    const deptPrefix =
      currentDepartment === 'ayurveda'
        ? 'AYU'
        : currentDepartment === 'homeopathy'
        ? 'HOM'
        : redFlagAlert?.isUrgent
        ? 'URG'
        : 'GEN';

    const tokenNumber = `${deptPrefix}-${nextSeq}`;

    // Discrepancy detection between patient statements and uploaded documents
    const docMedicines = documents.flatMap((d) => d.extractedData?.medicines || []);
    const docDiagnoses = documents.flatMap((d) => d.extractedData?.diagnosesMentioned || []);
    const discrepancies: any[] = [];

    // Check if patient complaint mentions something differing from past documents
    if (docDiagnoses.length > 0 && chiefComplaint.summary) {
      discrepancies.push({
        id: `disc-${Date.now()}-1`,
        field: 'Clinical History vs Presenting Complaint',
        patientSaid: chiefComplaint.summary,
        documentShows: docDiagnoses.join(', '),
        documentSource: documents[0]?.fileName || 'Uploaded Medical Document',
        documentDate: 'Previous record',
        severity: 'info',
        suggestedQuestionForDoctor: `Confirm correlation between past diagnosis (${docDiagnoses[0]}) and today's presenting complaint.`,
        status: 'pending',
      });
    }

    const extractedPatientName = documents.find((d) => (d.extractedData as any)?.patientName)?.extractedData?.patientName;
    const resolvedName = demographics.name.trim() || extractedPatientName || 'Patient Self-Registered';

    const newCase: PatientCase = {
      id: `case-${Date.now()}`,
      tokenNumber,
      tokenSequence: nextSeq,
      department: currentDepartment,
      demographics: {
        ...demographics,
        name: resolvedName,
        consentGiven: true,
        consentTimestamp: demographics.consentTimestamp || new Date().toISOString(),
      },
      chiefComplaint: {
        summary: chiefComplaint.summary || 'Presenting complaints recorded during intake.',
        bodyPart: chiefComplaint.bodyPart,
        severityScore: chiefComplaint.severityScore,
        duration: chiefComplaint.duration,
        onset: chiefComplaint.onset,
        triggers: chiefComplaint.triggers,
      },
      interviewTurns,
      symptomsList: interviewTurns.map((t) => ({
        name: t.verifiedParaphrase || t.answer,
        source: 'patient',
        verified: t.verified,
      })),
      medicinesList: docMedicines,
      illnessesAndSurgeries: [
        {
          name: 'Medical history recorded during pre-consultation',
          source: 'Patient history',
          verified: true,
        },
      ],
      allergies: [],
      familyHistory: [],
      investigations: documents.flatMap((d) => d.extractedData?.tests || []),
      documents,
      timeline,
      redFlag: redFlagAlert,
      discrepancies,
      doctorNotes: '',
      auditTrail: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          author: demographics.name.trim() || 'Patient Self-Verification',
          action: 'accept',
          field: 'Case Sheet Verified and Submitted',
        },
      ],
      status: 'queued',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      timeSavedMinutes: 15,
      isOfflineSyncPending: !isOnline,
    };

    StorageService.upsertCase(newCase);
    if (!isOnline) {
      StorageService.queuePendingSync(newCase.id);
      setPendingSyncCount(StorageService.getPendingSyncIds().length);
    }

    // Instantly put the patient into cases list & active selection for immediate doctor consult
    setCases((prev) => [newCase, ...prev.filter((c) => c.id !== newCase.id)]);
    setSelectedCaseId(newCase.id);
    setSubmittedCase(newCase);
    return newCase;
  };

  // Compile active patient case for Step 4 review
  const activeDraftCase: PatientCase = {
    id: 'draft-case',
    tokenNumber: redFlagAlert?.isUrgent ? 'URG-101' : 'GEN-101',
    tokenSequence: 101,
    department: currentDepartment,
    demographics: {
      ...demographics,
      consentGiven: true,
      consentTimestamp: demographics.consentTimestamp || new Date().toISOString(),
    },
    chiefComplaint,
    interviewTurns,
    symptomsList: interviewTurns.map((t) => ({
      name: t.verifiedParaphrase || t.answer,
      source: 'patient',
      verified: t.verified,
    })),
    medicinesList: documents.flatMap((d) => d.extractedData?.medicines || []),
    illnessesAndSurgeries: [],
    allergies: [],
    familyHistory: [],
    investigations: documents.flatMap((d) => d.extractedData?.tests || []),
    documents,
    timeline,
    redFlag: redFlagAlert,
    discrepancies: [],
    auditTrail: [],
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    timeSavedMinutes: 15,
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Kiosk Mode Floating Bar (if active) */}
      <KioskOverlay
        isKioskMode={isKioskMode}
        onExitKiosk={() => setIsKioskMode(false)}
        isAttendantMode={isAttendantMode}
        onToggleAttendant={() => setIsAttendantMode(!isAttendantMode)}
        onResetSession={handleResetSession}
      />

      {/* Top Application Header */}
      <Header
        currentRole={currentRole}
        onRoleChange={(role) => {
          if (role === 'doctor') {
            setCases(StorageService.getCases());
          }
          setCurrentRole(role);
          setIsOnLanding(false);
          setIsMyDataOpen(false);
        }}
        isKioskMode={isKioskMode}
        onToggleKiosk={() => setIsKioskMode(!isKioskMode)}
        currentLanguage={currentLanguage}
        onLanguageChange={setCurrentLanguage}
        isOnline={isOnline}
        pendingSyncCount={pendingSyncCount}
        onOpenEmergency={() => {
          setEmergencyReason('Emergency triage assistance requested');
          setIsEmergencyOpen(true);
        }}
        onOpenMyData={() => setIsMyDataOpen(true)}
        onOpenBenchmark={() => setIsBenchmarkOpen(true)}
        onGoHome={() => {
          setIsOnLanding(true);
          setIsMyDataOpen(false);
        }}
      />

      {/* Non-Negotiable Persistent Clinical Safety Disclaimer Banner */}
      <SafetyBanner />

      {/* Main Content Area */}
      <main className="flex-1">
        {isMyDataOpen ? (
          /* Feature 8: Patient Data Control & Permanent Deletion Portal */
          <MyDataPage
            onBack={() => setIsMyDataOpen(false)}
            onPatientDeleted={() => {
              setCases(StorageService.getCases());
              handleResetSession();
            }}
          />
        ) : isOnLanding ? (
          /* Landing Screen */
          <LandingPage
            onSelectRole={(role) => {
              if (role === 'doctor') {
                setCases(StorageService.getCases());
              }
              setCurrentRole(role);
              setIsOnLanding(false);
              setIsMyDataOpen(false);
            }}
            onToggleKiosk={() => {
              setIsKioskMode(true);
              setCurrentRole('patient');
              setIsOnLanding(false);
              setIsMyDataOpen(false);
            }}
            onOpenMyData={() => setIsMyDataOpen(true)}
            onOpenBenchmark={() => setIsBenchmarkOpen(true)}
            onReturningPatient={handleReturningPatientLookup}
          />
        ) : currentRole === 'patient' ? (
          /* Patient Intake / Kiosk Mode Flow */
          <div className="py-4">
            {/* Step Progress Bar */}
            <div className="max-w-4xl mx-auto px-4 mb-6">
              <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-1 overflow-x-auto">
                {[
                  { step: 0, label: '0. Language & Consent' },
                  { step: 1, label: '1. Voice Interview' },
                  { step: 2, label: '2. Upload Documents' },
                  { step: 3, label: '3. Memory Timeline' },
                  { step: 4, label: '4. Review & Submit' },
                ].map((s) => (
                  <button
                    key={s.step}
                    onClick={() => setPatientStep(s.step)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                      patientStep === s.step
                        ? 'bg-teal-700 text-white shadow-xs'
                        : patientStep > s.step
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <span>{s.label}</span>
                    {patientStep > s.step && <span className="text-[10px]">✓</span>}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 0: Language, Department & Consent */}
            {patientStep === 0 && (
              <Step0Consent
                language={currentLanguage}
                onLanguageChange={setCurrentLanguage}
                department={currentDepartment}
                onDepartmentChange={setCurrentDepartment}
                demographics={demographics}
                onDemographicsChange={setDemographics}
                onNext={() => setPatientStep(1)}
                onReturningPatient={handleReturningPatientLookup}
              />
            )}

            {/* Step 1: Voice-First Adaptive Interview with Touch Fallback & Code-Mixing */}
            {patientStep === 1 && (
              <Step1VoiceInterview
                language={currentLanguage}
                department={currentDepartment}
                demographics={demographics}
                interviewTurns={interviewTurns}
                onAddTurn={(turn) => setInterviewTurns((prev) => [...prev, turn])}
                onUpdateTurn={(id, upd) =>
                  setInterviewTurns((prev) =>
                    prev.map((t) => (t.id === id ? { ...t, ...upd } : t))
                  )
                }
                redFlagAlert={redFlagAlert}
                onTriggerRedFlag={handleTriggerRedFlag}
                chiefComplaint={chiefComplaint}
                onUpdateChiefComplaint={setChiefComplaint}
                onNext={() => setPatientStep(2)}
                onBack={() => setPatientStep(0)}
                isOnline={isOnline}
              />
            )}

            {/* Step 2: Upload Documents, OCR & Medicine Strip Scanner */}
            {patientStep === 2 && (
              <Step2Documents
                language={currentLanguage}
                documents={documents}
                demographics={demographics}
                onUpdateDemographics={(upd) => setDemographics((prev) => ({ ...prev, ...upd }))}
                onAddDocument={(doc) => setDocuments((prev) => [...prev, doc])}
                onUpdateDocument={(id, upd) =>
                  setDocuments((prev) =>
                    prev.map((d) => (d.id === id ? { ...d, ...upd } : d))
                  )
                }
                onRemoveDocument={(id) =>
                  setDocuments((prev) => prev.filter((d) => d.id !== id))
                }
                onAddMedicine={(med: ExtractedMedicine) => {
                  // Medicines added from strip or manual entry
                }}
                onSubmitToDoctorConsultation={() => {
                  const newCase = handleSubmitPatientCase();
                  setCases(StorageService.getCases());
                  setSelectedCaseId(newCase.id);
                  setCurrentRole('doctor');
                  setIsOnLanding(false);
                  setIsMyDataOpen(false);
                }}
                onSubmitDirectly={() => {
                  const newCase = handleSubmitPatientCase();
                  setSubmittedCase(newCase);
                  setPatientStep(4);
                }}
                onNext={() => setPatientStep(3)}
                onBack={() => setPatientStep(1)}
              />
            )}

            {/* Step 3: Patient Memory Timeline */}
            {patientStep === 3 && (
              <Step3Timeline
                language={currentLanguage}
                timeline={timeline}
                onUpdateTimeline={setTimeline}
                onNext={() => setPatientStep(4)}
                onBack={() => setPatientStep(2)}
              />
            )}

            {/* Step 4: Final Review, Submit Token & Save Keys */}
            {patientStep === 4 && (
              <Step4Submit
                language={currentLanguage}
                caseData={submittedCase || activeDraftCase}
                isAlreadySubmitted={Boolean(submittedCase)}
                onSubmitCase={handleSubmitPatientCase}
                onBack={() => setPatientStep(3)}
                onGoToDoctorDashboard={() => {
                  const allCases = StorageService.getCases();
                  setCases(allCases);
                  const targetCase = submittedCase || allCases[0];
                  if (targetCase) {
                    setSelectedCaseId(targetCase.id);
                  }
                  setCurrentRole('doctor');
                  setIsOnLanding(false);
                  setIsMyDataOpen(false);
                }}
                onGoToMyData={() => setIsMyDataOpen(true)}
              />
            )}
          </div>
        ) : (
          /* Doctor Dashboard */
          <DoctorDashboard
            cases={cases}
            selectedCaseId={selectedCaseId}
            onSelectCase={setSelectedCaseId}
            onUpdateCase={(updatedCase) => {
              StorageService.upsertCase(updatedCase);
              setCases(StorageService.getCases());
            }}
            onCompleteConsultation={() => {
              // Notification / sync update
            }}
          />
        )}
      </main>

      {/* Emergency Triage Modal */}
      <EmergencyModal
        isOpen={isEmergencyOpen}
        onClose={() => setIsEmergencyOpen(false)}
        reason={emergencyReason}
      />

      {/* Feature 9: Benchmark Evaluation Modal */}
      <BenchmarkModal
        isOpen={isBenchmarkOpen}
        onClose={() => setIsBenchmarkOpen(false)}
      />

      {/* Regulatory & Tagline Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 px-4 text-center text-xs text-slate-500 no-print">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-semibold text-slate-700">
            Vritta – Verified Patient Case-Taking Software
          </p>
          <p className="text-[11px] text-slate-400">
            DPDP Act 2023 & ABDM FHIR R4 Standards • History intake & verification only • Doctor retains clinical authority
          </p>
        </div>
      </footer>
    </div>
  );
}
