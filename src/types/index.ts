/**
 * Vritta - Core Data Types & Domain Models
 * "We don't just collect history. We verify it, prove where it came from, and send the patient home understanding the plan."
 */

export type LanguageCode =
  | 'en'
  | 'hi'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml'
  | 'mr'
  | 'bn'
  | 'gu'
  | 'pa';

export interface LanguageInfo {
  code: LanguageCode;
  name: string;
  nativeName: string;
  speechCode: string;
  flag: string;
}

export type DepartmentId =
  | 'general'
  | 'ayurveda'
  | 'homeopathy'
  | 'unani'
  | 'siddha'
  | 'yoga_naturopathy';

export interface DepartmentInfo {
  id: DepartmentId;
  name: string;
  hindiName: string;
  icon: string;
  description: string;
  color: string;
}

export type BodyPartId =
  | 'head'
  | 'chest'
  | 'abdomen'
  | 'back'
  | 'limbs'
  | 'skin'
  | 'throat'
  | 'general';

export type UserRole = 'patient' | 'doctor' | 'admin';

export type FilledByType = 'myself' | 'caregiver' | 'staff';

export interface FactProvenance {
  sourceType: 'voice' | 'touch' | 'document' | 'medicine_scan' | 'caregiver' | 'doctor';
  originalQuestion?: string;
  chosenOption?: string;
  transcriptSegment?: string;
  audioSnippetUrl?: string; // Stored in IndexedDB
  documentId?: string;
  documentName?: string;
  documentPage?: number;
  boundingBox?: {
    x: number; // percentage 0-100
    y: number;
    width: number;
    height: number;
  };
  confidenceScore?: number; // 0-100
  lastEditedBy?: 'patient' | 'ai' | 'doctor' | 'caregiver';
  lastEditedAt?: string;
}

export interface PatientDemographics {
  name: string;
  age: number | string;
  gender: 'male' | 'female' | 'other' | 'unspecified';
  phone: string;
  abhaId?: string;
  consentGiven: boolean;
  consentTimestamp: string;
  dataHash?: string;
  // Feature 6: Proxy / Caregiver details
  filledBy: FilledByType;
  caregiverRelation?: string; // parent, child, spouse, attendant, staff
  caregiverName?: string;
  // Paediatric flow (< 12 years)
  birthHistory?: string;
  vaccinationStatus?: string;
  childWeight?: string;
  // Elderly flow (>= 65 years)
  fallHistory?: string;
  memoryConcerns?: string;
  medicineManager?: string; // self, family, nurse
  // Security & Data Control
  patientCode: string; // 6 digits
  accessPin: string; // 4 digits
  autoDeleteOnConsultation: boolean;
  dataRetentionChoice: 'now' | '7_days' | 'manual';
  scheduledDeletionDate?: string;
}

export interface InterviewTurn {
  id: string;
  question: string;
  questionLang: LanguageCode;
  answer: string;
  answerType: 'voice' | 'touch' | 'option';
  verified: boolean;
  verifiedParaphrase?: string;
  timestamp: string;
  category:
    | 'chief_complaint'
    | 'symptoms'
    | 'onset_duration'
    | 'severity'
    | 'medical_history'
    | 'medicines'
    | 'allergies'
    | 'family_history'
    | 'lifestyle'
    | 'ayush_specific';
  extractedFieldKey?: string;
  extractedFieldValue?: any;
  // Feature 5: Code-mixed speech support
  patientOwnWords?: string; // e.g., verbatim Hinglish/Tanglish
  normalizedClinicalMeaning?: string;
  // Feature 2: Tap-to-source provenance
  provenance?: FactProvenance;
}

export interface ExtractedMedicine {
  name: string;
  brandName?: string;
  genericName?: string;
  dose?: string;
  strength?: string;
  frequency?: string;
  timing?: string; // e.g. "After food"
  instructions?: string;
  duration?: string;
  manufacturer?: string;
  batchNo?: string;
  expiryDate?: string;
  confidenceScore?: number;
  sourceDoc?: string;
  sourceType?: 'prescription' | 'strip_scan' | 'patient_reported';
  photoUrl?: string;
  duplicateWarning?: string; // Flag simple duplicate generic ingredient
  verified?: boolean;
  provenance?: FactProvenance;
}

export interface ExtractedInvestigation {
  testName: string;
  value: string;
  unit?: string;
  referenceRange?: string;
  isAbnormal?: boolean;
  sourceDoc?: string;
  verified?: boolean;
  provenance?: FactProvenance;
}

export interface ExtractedDocData {
  documentType:
    | 'prescription'
    | 'lab_report'
    | 'discharge_summary'
    | 'imaging'
    | 'ayush_slip'
    | 'medicine_strip'
    | 'other';
  date?: string;
  doctorOrHospital?: string;
  diagnosesMentioned: string[];
  medicines: ExtractedMedicine[];
  tests: ExtractedInvestigation[];
  abnormalFlags: string[];
  confidenceScore: number; // 0 - 100
  lowConfidenceFields?: string[];
  notes?: string;
  boundingBoxes?: Array<{
    field: string;
    text: string;
    box: { x: number; y: number; width: number; height: number };
  }>;
}

export interface PatientDocument {
  id: string;
  fileName: string;
  fileType: string;
  fileUrl?: string; // Data URL or object URL
  thumbnail?: string;
  uploadedAt: string;
  extractedData?: ExtractedDocData;
  reviewedByPatient: boolean;
  status: 'pending' | 'processing' | 'completed' | 'error';
  isMedicineStripScan?: boolean;
}

export interface TimelineEvent {
  id: string;
  date: string;
  dateUnclear: boolean;
  type: 'diagnosis' | 'medicine' | 'test' | 'hospital_visit' | 'symptom' | 'ayush_therapy' | 'visit_marker';
  title: string;
  description: string;
  source: string;
  sourceType: 'patient' | 'document' | 'ocr' | 'strip_scan' | 'caregiver';
  verified: boolean;
  visitNumber?: number;
  provenance?: FactProvenance;
}

export interface AyushAssessment {
  department: DepartmentId;
  prakriti?: string;
  agni?: string;
  koshtha?: string;
  nidra?: string;
  trishna?: string;
  sveda?: string;
  manasPrakriti?: string;
  dinacharya?: string;
  dietPreferences?: string;
  seasonalAggravation?: string;
  modalities?: string;
  thermalReaction?: string;
  peculiarSymptoms?: string;
  stressLevel?: string;
  postureHabits?: string;
  physicalActivity?: string;
  notes?: string;
}

export interface RedFlagAlert {
  isUrgent: boolean;
  reason: string;
  detectedAt: string;
  handled: boolean;
  detectedByLayer?: 'deterministic_rule' | 'gemini_ai' | 'both';
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  author: string; // "Doctor Sharma" | "Patient" | "Caregiver" | "AI"
  action: 'edit' | 'accept' | 'reject' | 'note_added' | 'ai_summary_generated' | 'discrepancy_resolved';
  field: string;
  oldValue?: string;
  newValue?: string;
}

// Feature 1: Discrepancy Detection
export interface DiscrepancyItem {
  id: string;
  field: string;
  patientSaid: string;
  documentShows: string;
  documentSource: string;
  documentDate?: string;
  severity: 'info' | 'check';
  suggestedQuestionForDoctor: string;
  status: 'pending' | 'confirmed' | 'dismissed' | 'needs_follow_up';
  doctorComment?: string;
}

// Feature 4: Post-Consultation Summary for Patient
export interface PostConsultationSummary {
  doctorDiagnosis: string;
  medicines: Array<{
    name: string;
    dose: string;
    timing: string;
    duration: string;
    schedule: {
      morning: boolean;
      afternoon: boolean;
      night: boolean;
    };
  }>;
  testsAdvised: string[];
  lifestyleInstructions: string[];
  nextVisitDate?: string;
  approvedByDoctor: boolean;
  patientFriendlyRestatement?: string;
  patientReadAloudDone?: boolean;
}

// Feature 7: Returning Patient Delta
export interface ReturningPatientDelta {
  isReturningPatient: boolean;
  previousVisitDate?: string;
  previousTokenNumber?: string;
  newSymptoms: string[];
  medicinesChanged: Array<{ name: string; changeType: 'started' | 'stopped' | 'dosage_changed'; note?: string }>;
  newReports: string[];
  generalChanges: string;
}

// Anonymous Deletion Log (DPDP / Right to be forgotten)
export interface DeletionLog {
  id: string;
  timestamp: string;
  hashedPatientId: string;
  reason: string;
}

export interface PatientCase {
  id: string;
  tokenNumber: string;
  tokenSequence: number;
  department: DepartmentId;
  demographics: PatientDemographics;
  chiefComplaint: {
    summary: string;
    bodyPart?: BodyPartId;
    severityScore: number; // 1 to 5
    duration: string;
    onset?: string;
    triggers?: string;
    provenance?: FactProvenance;
  };
  interviewTurns: InterviewTurn[];
  symptomsList: Array<{
    name: string;
    severity?: number;
    duration?: string;
    source: 'patient' | 'document' | 'caregiver';
    verified: boolean;
    provenance?: FactProvenance;
  }>;
  medicinesList: ExtractedMedicine[];
  illnessesAndSurgeries: Array<{
    name: string;
    yearOrOnset?: string;
    source: string;
    verified: boolean;
    provenance?: FactProvenance;
  }>;
  allergies: Array<{
    allergen: string;
    reaction?: string;
    severity?: 'mild' | 'moderate' | 'severe';
    verified: boolean;
    provenance?: FactProvenance;
  }>;
  familyHistory: Array<{
    relation: string;
    condition: string;
    verified: boolean;
    provenance?: FactProvenance;
  }>;
  investigations: ExtractedInvestigation[];
  documents: PatientDocument[];
  timeline: TimelineEvent[];
  ayushAssessment?: AyushAssessment;
  redFlag?: RedFlagAlert;
  discrepancies: DiscrepancyItem[];
  postConsultationSummary?: PostConsultationSummary;
  returningPatientDelta?: ReturningPatientDelta;
  doctorNotes?: string;
  aiDoctorSummary?: string;
  auditTrail: AuditLogEntry[];
  status: 'draft' | 'queued' | 'in_consultation' | 'completed' | 'deleted';
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  deletedAt?: string;
  timeSavedMinutes: number;
  isOfflineSyncPending?: boolean;
}
