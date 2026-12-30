/**
 * Vritta - API Service Layer
 * Connects frontend to server-side Gemini endpoints
 */

import { PatientCase, DiscrepancyItem } from '../types';

export interface InterviewResponse {
  next_question: string;
  answer_options: string[];
  extracted_fields: {
    category: string;
    key: string;
    value: string;
  };
  red_flag: boolean;
  red_flag_reason?: string;
  detected_by_layer?: 'deterministic_rule' | 'gemini_ai' | 'both';
  verified_paraphrase: string;
  patient_own_words?: string;
  normalized_clinical_meaning?: string;
  isFallback?: boolean;
}

export async function askInterviewQuestion(params: {
  language: string;
  department: string;
  patientDemographics: any;
  turns: any[];
  currentAnswer: string;
  questionIndex: number;
  filledBy?: string;
}): Promise<InterviewResponse> {
  const res = await fetch('/api/gemini/interview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Interview API failed: ${res.statusText}`);
  }

  return await res.json();
}

export async function extractDocumentData(params: {
  imageBase64: string;
  mimeType: string;
  docType?: string;
  fileName?: string;
}): Promise<any> {
  const res = await fetch('/api/gemini/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`OCR Extraction failed: ${res.statusText}`);
  }

  return await res.json();
}

// Feature 3: Medicine packaging & strip scanner
export async function scanMedicinePackaging(params: {
  imageBase64: string;
  mimeType: string;
  existingMedicines?: any[];
}): Promise<{
  brandName: string;
  genericName: string;
  strength: string;
  manufacturer?: string;
  batchNo?: string;
  expiryDate?: string;
  confidenceScore: number;
  duplicateWarning?: string | null;
  isFallback?: boolean;
}> {
  const res = await fetch('/api/gemini/scan-medicine', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Medicine scan failed: ${res.statusText}`);
  }

  return await res.json();
}

// Feature 1: Discrepancy Detection
export async function detectDiscrepancies(params: {
  interviewTurns: any[];
  extractedDocs: any[];
  medicines?: any[];
}): Promise<{ discrepancies: DiscrepancyItem[]; isFallback?: boolean }> {
  const res = await fetch('/api/gemini/discrepancies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Discrepancy detection failed: ${res.statusText}`);
  }

  return await res.json();
}

// Feature 4: Post-Consultation Summary for Patient
export async function generatePatientRestatement(params: {
  doctorDiagnosis: string;
  medicines: any[];
  testsAdvised: string[];
  lifestyleInstructions: string[];
  nextVisitDate: string;
  language: string;
}): Promise<{ restatement: string; isFallback?: boolean }> {
  const res = await fetch('/api/gemini/patient-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Patient summary failed: ${res.statusText}`);
  }

  return await res.json();
}

export async function generateTimeline(params: {
  interviewData: any;
  extractedDocs: any[];
  existingEvents?: any[];
}): Promise<{ timeline: any[]; isFallback?: boolean }> {
  const res = await fetch('/api/gemini/timeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Timeline API failed: ${res.statusText}`);
  }

  return await res.json();
}

export async function generateDoctorSummary(caseData: PatientCase): Promise<{ summary: string; isFallback?: boolean }> {
  const res = await fetch('/api/gemini/summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ caseData }),
  });

  if (!res.ok) {
    throw new Error(`Summary API failed: ${res.statusText}`);
  }

  return await res.json();
}

export async function transcribeAudio(params: {
  audioBase64: string;
  mimeType?: string;
  language?: string;
}): Promise<{ transcript: string }> {
  const res = await fetch('/api/gemini/transcribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`Transcription failed: ${res.statusText}`);
  }

  return await res.json();
}

// ==================== PATIENT CASE REST API ====================

export async function fetchServerCases(): Promise<PatientCase[]> {
  try {
    const res = await fetch('/api/cases');
    if (!res.ok) return [];
    return await res.json();
  } catch (err) {
    console.warn('Notice: fetchServerCases offline fallback:', err);
    return [];
  }
}

export async function saveServerCase(patientCase: PatientCase): Promise<void> {
  try {
    await fetch('/api/cases', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patientCase),
    });
  } catch (err) {
    console.warn('Notice: saveServerCase offline fallback:', err);
  }
}

export async function lookupServerCase(params: {
  code?: string;
  pin?: string;
  token?: string;
  id?: string;
}): Promise<PatientCase | null> {
  try {
    const query = new URLSearchParams();
    if (params.code) query.set('code', params.code);
    if (params.pin) query.set('pin', params.pin);
    if (params.token) query.set('token', params.token);
    if (params.id) query.set('id', params.id);

    const res = await fetch(`/api/cases/lookup?${query.toString()}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function deleteServerCase(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/cases/${encodeURIComponent(id)}`, { method: 'DELETE' });
    return res.ok;
  } catch {
    return false;
  }
}

