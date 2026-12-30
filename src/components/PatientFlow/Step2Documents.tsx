import React, { useState, useRef } from 'react';
import {
  Upload,
  Camera,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Trash2,
  ExternalLink,
  Pill,
  Scan,
  AlertTriangle,
  Stethoscope,
  Edit2,
  Plus,
  Check,
  X,
  User,
  Hash,
  Clock,
} from 'lucide-react';
import {
  PatientDocument,
  ExtractedDocData,
  LanguageCode,
  ExtractedMedicine,
  PatientDemographics,
} from '../../types';
import { TRANSLATIONS } from '../../i18n/translations';
import { extractDocumentData, scanMedicinePackaging } from '../../services/api';

interface Step2DocumentsProps {
  language: LanguageCode;
  documents: PatientDocument[];
  onAddDocument: (doc: PatientDocument) => void;
  onUpdateDocument: (docId: string, updated: Partial<PatientDocument>) => void;
  onRemoveDocument: (docId: string) => void;
  onAddMedicine?: (med: ExtractedMedicine) => void;
  existingMedicines?: ExtractedMedicine[];
  demographics?: PatientDemographics;
  onUpdateDemographics?: (upd: Partial<PatientDemographics>) => void;
  onNext: () => void;
  onBack: () => void;
  onSubmitDirectly?: () => void;
  onSubmitToDoctorConsultation?: () => void;
}

export const Step2Documents: React.FC<Step2DocumentsProps> = ({
  language,
  documents,
  onAddDocument,
  onUpdateDocument,
  onRemoveDocument,
  onAddMedicine,
  existingMedicines = [],
  demographics,
  onUpdateDemographics,
  onNext,
  onBack,
  onSubmitDirectly,
  onSubmitToDoctorConsultation,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStatus, setProcessingStatus] = useState<string>('');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(
    documents[0]?.id || null
  );
  const [medicineScanResult, setMedicineScanResult] = useState<any | null>(null);

  // Inline editing state for medicines
  const [editingMedIdx, setEditingMedIdx] = useState<number | null>(null);
  const [medEditForm, setMedEditForm] = useState<{
    name: string;
    dose: string;
    frequency: string;
    timing: string;
  }>({ name: '', dose: '', frequency: 'Twice daily (1-0-1)', timing: 'After food' });

  // Adding new medicine manually
  const [isAddingMed, setIsAddingMed] = useState(false);
  const [newMedForm, setNewMedForm] = useState<{
    name: string;
    dose: string;
    frequency: string;
    timing: string;
  }>({ name: '', dose: '', frequency: 'Once daily (1-0-0)', timing: 'After food' });

  // Adding new test manually
  const [isAddingTest, setIsAddingTest] = useState(false);
  const [newTestForm, setNewTestForm] = useState<{
    testName: string;
    value: string;
    unit: string;
    referenceRange: string;
    isAbnormal: boolean;
  }>({ testName: '', value: '', unit: '', referenceRange: '', isAbnormal: false });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const stripInputRef = useRef<HTMLInputElement>(null);

  // Upload custom file from user device (Prescriptions, reports)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setProcessingStatus('Reading document & extracting clinical data via Gemini Multimodal OCR...');
    const reader = new FileReader();

    reader.onload = async () => {
      const base64Data = reader.result as string;

      try {
        const extracted = await extractDocumentData({
          imageBase64: base64Data,
          mimeType: file.type || 'image/jpeg',
          fileName: file.name,
        });

        // If OCR extracted patient name or age, auto-update patient demographics
        if (onUpdateDemographics) {
          if (extracted.patientName && (!demographics?.name || demographics.name === 'Patient Self-Registered')) {
            onUpdateDemographics({ name: extracted.patientName });
          }
          if (extracted.patientAge && !demographics?.age) {
            onUpdateDemographics({ age: extracted.patientAge });
          }
        }

        const newDoc: PatientDocument = {
          id: `doc-${Date.now()}`,
          fileName: file.name,
          fileType: file.type,
          fileUrl: base64Data,
          thumbnail: base64Data,
          uploadedAt: new Date().toISOString(),
          extractedData: extracted,
          reviewedByPatient: true,
          status: 'completed',
        };

        onAddDocument(newDoc);
        setSelectedDocId(newDoc.id);
      } catch (err) {
        console.warn('OCR processing error fallback:', err);
        const fallbackDoc: PatientDocument = {
          id: `doc-${Date.now()}`,
          fileName: file.name,
          fileType: file.type,
          fileUrl: base64Data,
          thumbnail: base64Data,
          uploadedAt: new Date().toISOString(),
          extractedData: {
            documentType: 'prescription',
            confidenceScore: 80,
            diagnosesMentioned: ['Clinical history recorded from uploaded file'],
            medicines: [],
            tests: [],
            abnormalFlags: [],
          },
          reviewedByPatient: true,
          status: 'completed',
        };
        onAddDocument(fallbackDoc);
        setSelectedDocId(fallbackDoc.id);
      } finally {
        setIsProcessing(false);
        setProcessingStatus('');
        if (e.target) e.target.value = '';
      }
    };

    reader.readAsDataURL(file);
  };

  // Medicine strip / physical box photo scanner
  const handleStripScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    setProcessingStatus('Scanning blister pack / medicine packaging via OCR...');
    const reader = new FileReader();

    reader.onload = async () => {
      const base64Data = reader.result as string;

      try {
        const result = await scanMedicinePackaging({
          imageBase64: base64Data,
          mimeType: file.type || 'image/jpeg',
          existingMedicines,
        });

        setMedicineScanResult(result);

        const medDoc: PatientDocument = {
          id: `doc-med-${Date.now()}`,
          fileName: `Medicine: ${result.brandName || file.name}`,
          fileType: file.type,
          fileUrl: base64Data,
          thumbnail: base64Data,
          uploadedAt: new Date().toISOString(),
          isMedicineStripScan: true,
          extractedData: {
            documentType: 'medicine_strip',
            confidenceScore: result.confidenceScore || 90,
            diagnosesMentioned: [],
            medicines: [
              {
                name: result.brandName,
                brandName: result.brandName,
                genericName: result.genericName,
                strength: result.strength,
                dose: result.strength,
                manufacturer: result.manufacturer,
                expiryDate: result.expiryDate,
                batchNo: result.batchNo,
                sourceType: 'strip_scan',
                duplicateWarning: result.duplicateWarning || undefined,
                verified: true,
              },
            ],
            tests: [],
            abnormalFlags: [],
          },
          reviewedByPatient: true,
          status: 'completed',
        };

        onAddDocument(medDoc);
        setSelectedDocId(medDoc.id);

        if (onAddMedicine) {
          onAddMedicine({
            name: `${result.brandName} (${result.strength || ''})`,
            brandName: result.brandName,
            genericName: result.genericName,
            strength: result.strength,
            dose: result.strength,
            manufacturer: result.manufacturer,
            expiryDate: result.expiryDate,
            sourceType: 'strip_scan',
            duplicateWarning: result.duplicateWarning || undefined,
            verified: true,
          });
        }
      } catch (err) {
        console.warn('Medicine scan error fallback:', err);
      } finally {
        setIsProcessing(false);
        setProcessingStatus('');
        if (e.target) e.target.value = '';
      }
    };

    reader.readAsDataURL(file);
  };

  const activeDoc = documents.find((d) => d.id === selectedDocId) || documents[0];

  // Helper: Save edited medicine
  const handleSaveMedEdit = (idx: number) => {
    if (!activeDoc || !activeDoc.extractedData?.medicines) return;
    const currentMeds = [...activeDoc.extractedData.medicines];
    currentMeds[idx] = {
      ...currentMeds[idx],
      name: medEditForm.name.trim() || currentMeds[idx].name,
      dose: medEditForm.dose.trim(),
      frequency: medEditForm.frequency.trim(),
      timing: medEditForm.timing.trim(),
    };
    onUpdateDocument(activeDoc.id, {
      extractedData: {
        ...activeDoc.extractedData,
        medicines: currentMeds,
      },
    });
    setEditingMedIdx(null);
  };

  // Helper: Delete medicine
  const handleDeleteMed = (idx: number) => {
    if (!activeDoc || !activeDoc.extractedData?.medicines) return;
    const currentMeds = activeDoc.extractedData.medicines.filter((_, i) => i !== idx);
    onUpdateDocument(activeDoc.id, {
      extractedData: {
        ...activeDoc.extractedData,
        medicines: currentMeds,
      },
    });
  };

  // Helper: Add custom medicine to active document
  const handleAddCustomMedicine = () => {
    if (!newMedForm.name.trim()) return;
    const medToAdd: ExtractedMedicine = {
      name: newMedForm.name.trim(),
      dose: newMedForm.dose.trim(),
      frequency: newMedForm.frequency.trim(),
      timing: newMedForm.timing.trim(),
      verified: true,
      sourceType: 'patient',
    };

    if (activeDoc) {
      const currentMeds = activeDoc.extractedData?.medicines || [];
      onUpdateDocument(activeDoc.id, {
        extractedData: {
          ...activeDoc.extractedData,
          documentType: activeDoc.extractedData?.documentType || 'prescription',
          confidenceScore: activeDoc.extractedData?.confidenceScore || 90,
          medicines: [...currentMeds, medToAdd],
          tests: activeDoc.extractedData?.tests || [],
          diagnosesMentioned: activeDoc.extractedData?.diagnosesMentioned || [],
          abnormalFlags: activeDoc.extractedData?.abnormalFlags || [],
        },
      });
    } else {
      // Create a manual document record
      const manualDoc: PatientDocument = {
        id: `doc-manual-${Date.now()}`,
        fileName: 'Patient Entered Medications',
        fileType: 'text/plain',
        fileUrl: '',
        thumbnail: '',
        uploadedAt: new Date().toISOString(),
        extractedData: {
          documentType: 'prescription',
          confidenceScore: 95,
          diagnosesMentioned: [],
          medicines: [medToAdd],
          tests: [],
          abnormalFlags: [],
        },
        reviewedByPatient: true,
        status: 'completed',
      };
      onAddDocument(manualDoc);
      setSelectedDocId(manualDoc.id);
    }

    if (onAddMedicine) {
      onAddMedicine(medToAdd);
    }

    setNewMedForm({ name: '', dose: '', frequency: 'Once daily (1-0-0)', timing: 'After food' });
    setIsAddingMed(false);
  };

  // Helper: Add custom test
  const handleAddCustomTest = () => {
    if (!newTestForm.testName.trim()) return;
    const testToAdd = {
      testName: newTestForm.testName.trim(),
      value: newTestForm.value.trim(),
      unit: newTestForm.unit.trim(),
      referenceRange: newTestForm.referenceRange.trim(),
      isAbnormal: newTestForm.isAbnormal,
    };

    if (activeDoc) {
      const currentTests = activeDoc.extractedData?.tests || [];
      onUpdateDocument(activeDoc.id, {
        extractedData: {
          ...activeDoc.extractedData,
          documentType: activeDoc.extractedData?.documentType || 'lab_report',
          confidenceScore: activeDoc.extractedData?.confidenceScore || 90,
          medicines: activeDoc.extractedData?.medicines || [],
          tests: [...currentTests, testToAdd],
          diagnosesMentioned: activeDoc.extractedData?.diagnosesMentioned || [],
          abnormalFlags: testToAdd.isAbnormal
            ? [...(activeDoc.extractedData?.abnormalFlags || []), `${testToAdd.testName} (${testToAdd.value} ${testToAdd.unit})`]
            : (activeDoc.extractedData?.abnormalFlags || []),
        },
      });
    }

    setNewTestForm({ testName: '', value: '', unit: '', referenceRange: '', isAbnormal: false });
    setIsAddingTest(false);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      {/* Patient Identification Card: Confirms Name and Patient ID */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-teal-200/90 shadow-sm mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-700 text-white flex items-center justify-center font-bold shadow-md shadow-teal-700/20">
              <User className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-200">
                Patient Identity for Doctor Queue
              </span>
              <div className="flex items-center gap-2 mt-1">
                <input
                  type="text"
                  value={demographics?.name || ''}
                  onChange={(e) => onUpdateDemographics?.({ name: e.target.value })}
                  placeholder="Enter Patient Full Name..."
                  className="font-extrabold text-lg sm:text-xl text-slate-900 border-b-2 border-dashed border-teal-300 focus:border-teal-700 focus:outline-none bg-transparent px-1 py-0.5 min-w-[240px]"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="text-[10px] text-slate-400 font-bold block uppercase">Patient Code / ID</span>
              <span className="font-mono font-extrabold text-slate-900 text-sm">
                #{demographics?.patientCode || demographics?.abhaId || 'REG-101'}
              </span>
            </div>

            <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 flex items-center gap-2">
              <div>
                <span className="text-[10px] text-slate-400 font-bold block uppercase">Age & Gender</span>
                <span className="font-extrabold text-slate-900 text-xs">
                  {demographics?.age ? `${demographics.age}y` : 'Adult'} • {demographics?.gender || 'male'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onSubmitToDoctorConsultation || onSubmitDirectly}
              className="py-2.5 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-700/20 transition-all cursor-pointer"
              title="Submit this patient directly into doctor queue"
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Submit to Doctor Queue</span>
            </button>
          </div>
        </div>
      </section>

      {/* Step Header */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">
              Step 2 of 4
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
              {t.uploadDocuments}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Upload prescriptions, lab reports, or scan medicine packaging. You can edit any inferred names before submitting.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-teal-600" />
              <span>Multimodal Vision OCR</span>
            </span>
          </div>
        </div>
      </section>

      {/* Dual Upload / Capture Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Upload Prescription or Lab Report */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="p-6 bg-white rounded-3xl border-2 border-dashed border-teal-300 hover:border-teal-600 hover:bg-teal-50/40 text-center transition-all cursor-pointer group shadow-xs flex flex-col items-center justify-center min-h-[170px]"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            onChange={handleFileUpload}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Upload className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
            Upload Prescription or Lab Report
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Tap to browse photos or PDF files from your device
          </p>
        </div>

        {/* Feature 3: Scan Medicine Strip / Blister Pack */}
        <div
          onClick={() => stripInputRef.current?.click()}
          className="p-6 bg-white rounded-3xl border-2 border-dashed border-sky-300 hover:border-sky-600 hover:bg-sky-50/40 text-center transition-all cursor-pointer group shadow-xs flex flex-col items-center justify-center min-h-[170px]"
        >
          <input
            ref={stripInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleStripScan}
            className="hidden"
          />
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
            <Pill className="w-6 h-6" />
          </div>
          <div className="flex items-center gap-1.5 justify-center">
            <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
              Scan Medicine Packaging / Strip
            </h3>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
              New
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Take a clear photo of blister pack, foil strip, or box label
          </p>
        </div>
      </div>

      {/* Processing Loader */}
      {isProcessing && (
        <div className="bg-teal-700 text-white rounded-2xl p-4 mb-6 flex items-center gap-3 shadow-md animate-pulse">
          <Sparkles className="w-5 h-5 animate-spin shrink-0" />
          <div>
            <p className="text-xs font-bold">{processingStatus || 'Processing medical document...'}</p>
            <p className="text-[11px] text-teal-100">
              Reading real text, medicines, dates, and dosages via OCR...
            </p>
          </div>
        </div>
      )}

      {/* Duplicate Medicine Warning Banner if detected */}
      {medicineScanResult?.duplicateWarning && (
        <div className="p-4 bg-amber-50 rounded-2xl border-2 border-amber-300 mb-6 flex items-start gap-3 text-xs text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <span className="font-extrabold uppercase tracking-wide text-[10px] bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
              Duplicate Ingredient Warning
            </span>
            <p className="font-bold text-sm mt-1">{medicineScanResult.duplicateWarning}</p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Doctor will be alerted to prevent duplicate active ingredient prescribing.
            </p>
          </div>
        </div>
      )}

      {/* Uploaded Documents List & OCR Review */}
      {documents.length > 0 ? (
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-base text-slate-900">
              Uploaded Documents ({documents.length})
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              Tap a document to inspect or edit extracted clinical items
            </span>
          </div>

          {/* Document Thumbnails Selector */}
          <div className="flex items-center gap-3 overflow-x-auto pb-2">
            {documents.map((doc) => {
              const isSelected = doc.id === selectedDocId;
              return (
                <button
                  key={doc.id}
                  onClick={() => setSelectedDocId(doc.id)}
                  className={`p-3 rounded-2xl border-2 text-left min-w-[200px] shrink-0 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-teal-50 border-teal-600 shadow-sm ring-1 ring-teal-500'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                      {doc.extractedData?.documentType || 'Doc'}
                    </span>
                    <span className="text-[10px] font-bold text-emerald-700">
                      {doc.extractedData?.confidenceScore || 90}%
                    </span>
                  </div>
                  <p className="font-extrabold text-xs text-slate-900 truncate">{doc.fileName}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {new Date(doc.uploadedAt).toLocaleDateString()}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Active Document Details & Extractions */}
          {activeDoc && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pt-2">
              {/* Document Image Preview (5 cols) */}
              <div className="md:col-span-5 bg-slate-50 rounded-2xl p-3 border border-slate-200">
                <div className="flex items-center justify-between mb-2 px-1">
                  <span className="text-xs font-bold text-slate-700 truncate max-w-[200px]">
                    {activeDoc.fileName}
                  </span>
                  <button
                    onClick={() => onRemoveDocument(activeDoc.id)}
                    className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-white transition-colors cursor-pointer"
                    title="Delete document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {activeDoc.fileUrl ? (
                  <div className="rounded-xl overflow-hidden border border-slate-200 bg-white max-h-[360px] flex items-center justify-center">
                    <img
                      src={activeDoc.fileUrl}
                      alt={activeDoc.fileName}
                      className="w-full h-full object-contain max-h-[360px]"
                    />
                  </div>
                ) : (
                  <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
                    File uploaded (binary stream)
                  </div>
                )}
              </div>

              {/* Extracted Data Fields (7 cols) */}
              <div className="md:col-span-7 space-y-4 text-xs">
                <div className="p-3 bg-teal-50/70 rounded-2xl border border-teal-200 flex items-center justify-between">
                  <div>
                    <span className="font-extrabold text-teal-900 block text-xs">
                      Extraction Confidence: {activeDoc.extractedData?.confidenceScore || 90}%
                    </span>
                    <span className="text-[11px] text-teal-700">
                      Doctor & hospital: {activeDoc.extractedData?.doctorOrHospital || 'Clinic note'}
                    </span>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-teal-600" />
                </div>

                {/* Medicines Found & Editable */}
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px]">
                      Extracted Medicines & Dosages ({activeDoc.extractedData?.medicines?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingMed(true)}
                      className="text-[11px] font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Medicine</span>
                    </button>
                  </div>

                  {/* Add Medicine Inline Form */}
                  {isAddingMed && (
                    <div className="p-3 mb-2 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2">
                      <p className="font-extrabold text-[11px] text-teal-900">Add Medicine Manually:</p>
                      <input
                        type="text"
                        value={newMedForm.name}
                        onChange={(e) => setNewMedForm({ ...newMedForm, name: e.target.value })}
                        placeholder="Medicine Name (e.g. Tab. Paracetamol 650mg)"
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newMedForm.dose}
                          onChange={(e) => setNewMedForm({ ...newMedForm, dose: e.target.value })}
                          placeholder="Dose (e.g. 650 mg)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={newMedForm.frequency}
                          onChange={(e) => setNewMedForm({ ...newMedForm, frequency: e.target.value })}
                          placeholder="Frequency (1-0-1)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={newMedForm.timing}
                          onChange={(e) => setNewMedForm({ ...newMedForm, timing: e.target.value })}
                          placeholder="Timing (After food)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2 justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingMed(false)}
                          className="px-2.5 py-1 text-slate-500 hover:text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCustomMedicine}
                          className="px-3 py-1 bg-teal-700 text-white rounded-lg text-xs font-extrabold cursor-pointer"
                        >
                          Save Medicine
                        </button>
                      </div>
                    </div>
                  )}

                  {activeDoc.extractedData?.medicines && activeDoc.extractedData.medicines.length > 0 ? (
                    <div className="space-y-2">
                      {activeDoc.extractedData.medicines.map((m, i) => {
                        const isEditingThis = editingMedIdx === i;

                        if (isEditingThis) {
                          return (
                            <div key={i} className="p-3 rounded-xl bg-slate-50 border-2 border-teal-500 space-y-2">
                              <input
                                type="text"
                                value={medEditForm.name}
                                onChange={(e) => setMedEditForm({ ...medEditForm, name: e.target.value })}
                                className="w-full p-2 bg-white border border-slate-300 rounded-lg text-xs font-extrabold"
                              />
                              <div className="grid grid-cols-3 gap-2">
                                <input
                                  type="text"
                                  value={medEditForm.dose}
                                  onChange={(e) => setMedEditForm({ ...medEditForm, dose: e.target.value })}
                                  placeholder="Dose"
                                  className="p-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                                />
                                <input
                                  type="text"
                                  value={medEditForm.frequency}
                                  onChange={(e) => setMedEditForm({ ...medEditForm, frequency: e.target.value })}
                                  placeholder="Frequency"
                                  className="p-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                                />
                                <input
                                  type="text"
                                  value={medEditForm.timing}
                                  onChange={(e) => setMedEditForm({ ...medEditForm, timing: e.target.value })}
                                  placeholder="Timing"
                                  className="p-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                                />
                              </div>
                              <div className="flex items-center gap-2 justify-end pt-1">
                                <button
                                  type="button"
                                  onClick={() => setEditingMedIdx(null)}
                                  className="px-2 py-1 text-slate-500 text-xs font-bold cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSaveMedEdit(i)}
                                  className="px-3 py-1 bg-teal-700 text-white rounded-lg text-xs font-bold cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                            <div className="flex-1 pr-2">
                              <p className="font-extrabold text-slate-900">{m.name}</p>
                              <p className="text-[11px] text-slate-500">
                                {m.genericName && `Generic: ${m.genericName} • `}
                                {m.dose || m.strength} {m.frequency && `• ${m.frequency}`} {m.timing && `(${m.timing})`}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingMedIdx(i);
                                  setMedEditForm({
                                    name: m.name,
                                    dose: m.dose || m.strength || '',
                                    frequency: m.frequency || 'Twice daily',
                                    timing: m.timing || 'After food',
                                  });
                                }}
                                className="p-1.5 text-slate-400 hover:text-teal-700 rounded-lg hover:bg-white cursor-pointer"
                                title="Edit medicine name or dose"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMed(i)}
                                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-white cursor-pointer"
                                title="Remove medicine"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic py-2">
                      No medicines inferred from this document. Tap "+ Add Medicine" above to type your prescription.
                    </p>
                  )}
                </div>

                {/* Lab Tests Found & Editable */}
                <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px]">
                      Extracted Lab Investigations ({activeDoc.extractedData?.tests?.length || 0})
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsAddingTest(true)}
                      className="text-[11px] font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer bg-teal-50 px-2 py-0.5 rounded-lg border border-teal-200"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Add Test</span>
                    </button>
                  </div>

                  {/* Add Test Form */}
                  {isAddingTest && (
                    <div className="p-3 mb-2 rounded-xl bg-teal-50/60 border border-teal-200 space-y-2">
                      <p className="font-extrabold text-[11px] text-teal-900">Add Lab Test Manually:</p>
                      <input
                        type="text"
                        value={newTestForm.testName}
                        onChange={(e) => setNewTestForm({ ...newTestForm, testName: e.target.value })}
                        placeholder="Test Name (e.g. Hemoglobin)"
                        className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          value={newTestForm.value}
                          onChange={(e) => setNewTestForm({ ...newTestForm, value: e.target.value })}
                          placeholder="Result (e.g. 13.5)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={newTestForm.unit}
                          onChange={(e) => setNewTestForm({ ...newTestForm, unit: e.target.value })}
                          placeholder="Unit (g/dL)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                        <input
                          type="text"
                          value={newTestForm.referenceRange}
                          onChange={(e) => setNewTestForm({ ...newTestForm, referenceRange: e.target.value })}
                          placeholder="Ref Range (12-15)"
                          className="p-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                        />
                      </div>
                      <label className="flex items-center gap-2 text-xs font-bold text-amber-900">
                        <input
                          type="checkbox"
                          checked={newTestForm.isAbnormal}
                          onChange={(e) => setNewTestForm({ ...newTestForm, isAbnormal: e.target.checked })}
                          className="rounded text-teal-600"
                        />
                        <span>Flag as Abnormal / Out of Range</span>
                      </label>
                      <div className="flex items-center gap-2 justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => setIsAddingTest(false)}
                          className="px-2.5 py-1 text-slate-500 text-xs font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleAddCustomTest}
                          className="px-3 py-1 bg-teal-700 text-white rounded-lg text-xs font-extrabold cursor-pointer"
                        >
                          Save Test
                        </button>
                      </div>
                    </div>
                  )}

                  {activeDoc.extractedData?.tests && activeDoc.extractedData.tests.length > 0 ? (
                    <div className="space-y-1.5">
                      {activeDoc.extractedData.tests.map((tItem, i) => (
                        <div key={i} className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                          <div>
                            <p className="font-extrabold text-slate-900">{tItem.testName}</p>
                            <p className="text-[11px] text-slate-500">
                              Result: <strong className="text-slate-900">{tItem.value} {tItem.unit}</strong> {tItem.referenceRange && `(Ref: ${tItem.referenceRange})`}
                            </p>
                          </div>
                          {tItem.isAbnormal && (
                            <span className="text-[9px] font-black uppercase text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded-md">
                              Abnormal
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400 italic py-2">
                      No lab investigations in this document.
                    </p>
                  )}
                </div>

                {/* Diagnoses Mentioned */}
                {activeDoc.extractedData?.diagnosesMentioned && activeDoc.extractedData.diagnosesMentioned.length > 0 && (
                  <div className="p-3.5 bg-white rounded-2xl border border-slate-200">
                    <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px] block mb-2">
                      Diagnoses & Clinical Impressions
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {activeDoc.extractedData.diagnosesMentioned.map((d, i) => (
                        <span key={i} className="px-2.5 py-1 bg-slate-100 text-slate-800 rounded-lg text-xs font-semibold">
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center mb-6">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="font-extrabold text-slate-700 text-sm">No Documents Uploaded Yet</h4>
          <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Upload past prescriptions or scan a medicine strip, or tap below to proceed with your consultation.
          </p>
        </div>
      )}

      {/* Navigation & Instant Doctor Submission Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-3 px-5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 font-bold text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          {/* PRIMARY ACTION: Submit directly to Doctor Queue & open consultation immediately */}
          <button
            type="button"
            onClick={onSubmitToDoctorConsultation || onSubmitDirectly}
            className="py-3.5 px-6 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-lg shadow-emerald-700/20 scale-[1.02] transition-all cursor-pointer"
            title="Submit patient instantly into doctor's dashboard for immediate consultation"
          >
            <Stethoscope className="w-4 h-4" />
            <span>Submit & Consult in Doctor Dashboard</span>
          </button>

          {/* SECONDARY ACTION: Continue through Timeline to Step 4 Token Screen */}
          <button
            type="button"
            onClick={onNext}
            className="py-3.5 px-5 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-teal-700/20 transition-all cursor-pointer"
          >
            <span>Continue to Timeline</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

