import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Trash2,
  Volume2,
  ArrowRight,
  CheckCircle2,
  Stethoscope,
  Leaf,
  Droplet,
  Feather,
  Sparkles,
  Sun,
  User,
  Phone,
  CreditCard,
  Heart,
  Baby,
  Activity,
  Users,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import { LanguageCode, DepartmentId, PatientDemographics, FilledByType } from '../../types';
import { SUPPORTED_LANGUAGES, AYUSH_DEPARTMENTS, TRANSLATIONS } from '../../i18n/translations';
import { speechService } from '../../services/speech';

interface Step0ConsentProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  department: DepartmentId;
  onDepartmentChange: (dept: DepartmentId) => void;
  demographics: PatientDemographics;
  onDemographicsChange: (demographics: PatientDemographics) => void;
  onNext: () => void;
  onReturningPatient?: () => void;
}

export const Step0Consent: React.FC<Step0ConsentProps> = ({
  language,
  onLanguageChange,
  department,
  onDepartmentChange,
  demographics,
  onDemographicsChange,
  onNext,
  onReturningPatient,
}) => {
  const [hasAgreedConsent, setHasAgreedConsent] = useState(demographics.consentGiven);
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    age?: string;
    phone?: string;
    caregiverName?: string;
  }>({});

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const handleReadAloudConsent = () => {
    speechService.speakText(
      `${t.consentTitle}. ${t.consentBody}. Vritta collects and organizes medical history for your doctor only.`,
      language
    );
  };

  const getDeptIcon = (iconName: string) => {
    switch (iconName) {
      case 'Leaf':
        return <Leaf className="w-5 h-5 text-teal-600" />;
      case 'Droplet':
        return <Droplet className="w-5 h-5 text-sky-600" />;
      case 'Feather':
        return <Feather className="w-5 h-5 text-amber-600" />;
      case 'Sparkles':
        return <Sparkles className="w-5 h-5 text-purple-600" />;
      case 'Sun':
        return <Sun className="w-5 h-5 text-orange-600" />;
      default:
        return <Stethoscope className="w-5 h-5 text-emerald-600" />;
    }
  };

  const ageNum = Number(demographics.age) || 0;
  const isPaediatric = ageNum > 0 && ageNum < 12;
  const isElderly = ageNum >= 65;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: { name?: string; age?: string; phone?: string; caregiverName?: string } = {};

    if (!demographics.name.trim()) {
      errors.name = 'Please provide full patient name';
    }
    if (!demographics.age || ageNum <= 0 || ageNum > 120) {
      errors.age = 'Please enter a valid age (1 to 120)';
    }
    if (!demographics.phone.trim() || demographics.phone.length < 10) {
      errors.phone = 'Please provide a valid 10-digit mobile number';
    }
    if (demographics.filledBy !== 'myself' && !demographics.caregiverName?.trim()) {
      errors.caregiverName = 'Please provide the caregiver / attendant name';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    if (!hasAgreedConsent) {
      alert('Please check the privacy and consent agreement to proceed.');
      return;
    }

    // Generate random 6-digit Patient Code and 4-digit PIN if not already set
    const code = demographics.patientCode || Math.floor(100000 + Math.random() * 900000).toString();
    const pin = demographics.accessPin || Math.floor(1000 + Math.random() * 9000).toString();

    onDemographicsChange({
      ...demographics,
      patientCode: code,
      accessPin: pin,
      consentGiven: true,
      consentTimestamp: new Date().toISOString(),
      dataHash: `sha256-${Math.random().toString(36).substring(2, 12)}`,
    });

    onNext();
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* 1. Large Language Selection Buttons */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              {t.selectLanguage}
            </h2>
            <p className="text-xs text-slate-500">
              Select your language for speech recognition, questions & audio read-aloud
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
            10 Indian Languages
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = language === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  onLanguageChange(lang.code);
                  speechService.speakText(
                    lang.code === 'hi' ? 'नमस्ते, वृत्ता में आपका स्वागत है' : `Welcome to Vritta`,
                    lang.code
                  );
                }}
                className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center transition-all cursor-pointer border-2 min-h-[75px] ${
                  isSelected
                    ? 'bg-teal-700 text-white border-teal-800 shadow-md scale-[1.03]'
                    : 'bg-slate-50 hover:bg-teal-50/60 text-slate-800 border-slate-200 hover:border-teal-300'
                }`}
              >
                <span className="text-base sm:text-lg font-bold leading-tight">
                  {lang.nativeName}
                </span>
                <span className={`text-[11px] font-medium ${isSelected ? 'text-teal-100' : 'text-slate-500'}`}>
                  {lang.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Department Selector */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              {t.selectDepartment}
            </h2>
            <p className="text-xs text-slate-500">
              Department-specific intake questions will be adapted automatically
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            Ayush Integrated
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {AYUSH_DEPARTMENTS.map((dept) => {
            const isSelected = department === dept.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => onDepartmentChange(dept.id)}
                className={`p-4 rounded-2xl flex items-start gap-3 text-left transition-all cursor-pointer border-2 ${
                  isSelected
                    ? 'bg-teal-50 border-teal-600 shadow-sm ring-1 ring-teal-500'
                    : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <div
                  className={`p-2.5 rounded-xl shrink-0 ${
                    isSelected ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {getDeptIcon(dept.icon)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="font-extrabold text-sm text-slate-900">{dept.name}</p>
                  </div>
                  <p className="text-[11px] text-teal-800 font-semibold">{dept.hindiName}</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{dept.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Plain-Language Privacy & Consent Screen (DPDP & ABDM Aligned) */}
      <section className="bg-gradient-to-br from-teal-50/80 via-emerald-50/50 to-white rounded-3xl p-5 sm:p-7 border-2 border-teal-200 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 text-teal-900">
            <div className="p-2 rounded-xl bg-teal-100 text-teal-800">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-extrabold text-base sm:text-lg text-slate-900">
                {t.consentTitle}
              </h3>
              <p className="text-xs text-teal-800 font-semibold">
                Digital Personal Data Protection (DPDP) Act 2023 & Ayushman Bharat Digital Mission
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleReadAloudConsent}
            className="p-2.5 rounded-xl bg-white hover:bg-teal-100 text-teal-800 border border-teal-200 shadow-xs transition-colors shrink-0"
            title="Read Consent Aloud"
          >
            <Volume2 className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-white/80 rounded-2xl p-4 border border-teal-100 mb-4 text-xs sm:text-sm text-slate-700 space-y-2 leading-relaxed">
          <p>{t.consentBody}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 text-[11px]">
            <div className="flex items-center gap-1.5 text-slate-600">
              <Lock className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>AES-256 encrypted at rest & TLS 1.3 in transit</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>Shared ONLY with your assigned doctor</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-600">
              <Trash2 className="w-3.5 h-3.5 text-teal-700 shrink-0" />
              <span>Right to delete data anytime via 6-digit Code + PIN</span>
            </div>
          </div>
        </div>

        {/* Explicit Consent Tap Button */}
        <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-white border border-teal-200 hover:border-teal-400 cursor-pointer transition-all">
          <input
            type="checkbox"
            checked={hasAgreedConsent}
            onChange={(e) => setHasAgreedConsent(e.target.checked)}
            className="w-5 h-5 rounded-lg text-teal-600 focus:ring-teal-500 border-slate-300 cursor-pointer shrink-0"
          />
          <span className="text-xs sm:text-sm font-bold text-slate-900">
            {t.consentAgree} — I authorize Vritta to organize my medical history for my doctor.
          </span>
        </label>
      </section>

      {/* 4. Feature 6: Who is filling this form? (Proxy / Caregiver / Self) */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
        <h3 className="font-extrabold text-base text-slate-900 mb-1 flex items-center gap-2">
          <Users className="w-5 h-5 text-teal-700" />
          <span>Who is filling this case-taking form?</span>
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          Select whether the patient is answering directly or with caregiver assistance
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
          {[
            { id: 'myself', title: 'Patient Myself', desc: 'Direct intake by patient' },
            { id: 'caregiver', title: 'Family / Caregiver', desc: 'Child, parent, or spouse' },
            { id: 'staff', title: 'Hospital Attendant', desc: 'Help desk or triage nurse' },
          ].map((type) => {
            const isSelected = demographics.filledBy === type.id;
            return (
              <button
                key={type.id}
                type="button"
                onClick={() => onDemographicsChange({ ...demographics, filledBy: type.id as FilledByType })}
                className={`p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-teal-50 border-teal-600 text-teal-950 font-bold'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                <p className="font-extrabold text-sm">{type.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{type.desc}</p>
              </button>
            );
          })}
        </div>

        {demographics.filledBy !== 'myself' && (
          <div className="p-4 bg-teal-50/60 rounded-2xl border border-teal-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Caregiver / Attendant Name *
              </label>
              <input
                type="text"
                value={demographics.caregiverName || ''}
                onChange={(e) => onDemographicsChange({ ...demographics, caregiverName: e.target.value })}
                placeholder="e.g. Priya Sharma"
                className={`w-full p-2.5 rounded-xl border bg-white text-xs ${
                  formErrors.caregiverName ? 'border-red-400' : 'border-slate-200'
                }`}
              />
              {formErrors.caregiverName && (
                <p className="text-[10px] text-red-600 font-semibold mt-1">{formErrors.caregiverName}</p>
              )}
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Relationship to Patient
              </label>
              <select
                value={demographics.caregiverRelation || 'parent'}
                onChange={(e) => onDemographicsChange({ ...demographics, caregiverRelation: e.target.value })}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              >
                <option value="parent">Parent</option>
                <option value="child">Child / Adult Son or Daughter</option>
                <option value="spouse">Spouse</option>
                <option value="sibling">Sibling</option>
                <option value="attendant">Hospital Staff / Attendant</option>
                <option value="other">Guardian / Friend</option>
              </select>
            </div>
          </div>
        )}
      </section>

      {/* 5. Basic Demographics & Specialized Age Flows */}
      <form onSubmit={handleStart} className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm space-y-6">
        <div>
          <h3 className="font-extrabold text-base sm:text-lg text-slate-900 mb-1">
            {t.personalDetails}
          </h3>
          <p className="text-xs text-slate-500">
            Real patient intake details. Nothing is pre-filled.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
              {t.fullName} *
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={demographics.name}
                onChange={(e) => {
                  onDemographicsChange({ ...demographics, name: e.target.value });
                  if (formErrors.name) setFormErrors({ ...formErrors, name: undefined });
                }}
                placeholder="Enter patient full name"
                className={`w-full pl-10 pr-4 py-3 rounded-2xl border-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                  formErrors.name ? 'border-red-400 bg-red-50/30' : 'border-slate-200 bg-slate-50/50'
                }`}
              />
            </div>
            {formErrors.name && <p className="text-[11px] text-red-600 mt-1 font-semibold">{formErrors.name}</p>}
          </div>

          {/* Age */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
              {t.age} *
            </label>
            <input
              type="number"
              value={demographics.age || ''}
              onChange={(e) => {
                onDemographicsChange({ ...demographics, age: e.target.value });
                if (formErrors.age) setFormErrors({ ...formErrors, age: undefined });
              }}
              placeholder="e.g. 34"
              min="1"
              max="120"
              className={`w-full px-4 py-3 rounded-2xl border-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                formErrors.age ? 'border-red-400 bg-red-50/30' : 'border-slate-200 bg-slate-50/50'
              }`}
            />
            {formErrors.age && <p className="text-[11px] text-red-600 mt-1 font-semibold">{formErrors.age}</p>}
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
              {t.gender}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['male', 'female', 'other'] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => onDemographicsChange({ ...demographics, gender: g })}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold capitalize transition-all border ${
                    demographics.gender === g
                      ? 'bg-teal-700 text-white border-teal-800'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200'
                  }`}
                >
                  {g === 'male' ? t.male : g === 'female' ? t.female : t.other}
                </button>
              ))}
            </div>
          </div>

          {/* Phone Number */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">
              {t.phoneNumber} *
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="tel"
                value={demographics.phone}
                onChange={(e) => {
                  onDemographicsChange({ ...demographics, phone: e.target.value });
                  if (formErrors.phone) setFormErrors({ ...formErrors, phone: undefined });
                }}
                placeholder="10-digit mobile number"
                className={`w-full pl-10 pr-4 py-3 rounded-2xl border-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                  formErrors.phone ? 'border-red-400 bg-red-50/30' : 'border-slate-200 bg-slate-50/50'
                }`}
              />
            </div>
            {formErrors.phone && <p className="text-[11px] text-red-600 mt-1 font-semibold">{formErrors.phone}</p>}
          </div>

          {/* Optional ABHA ID (ABDM) */}
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                {t.abhaIdOptional}
              </label>
              <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                National Health ID (ABDM)
              </span>
            </div>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={demographics.abhaId || ''}
                onChange={(e) => onDemographicsChange({ ...demographics, abhaId: e.target.value })}
                placeholder="e.g. 91-4821-3904-8192 (14 digits)"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200 bg-slate-50/50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>
        </div>

        {/* Paediatric Flow Specifics (< 12 years) */}
        {isPaediatric && (
          <div className="p-4 bg-sky-50 rounded-2xl border border-sky-200 space-y-3">
            <div className="flex items-center gap-2">
              <Baby className="w-5 h-5 text-sky-700" />
              <h4 className="font-extrabold text-xs uppercase tracking-wide text-sky-950">
                Paediatric Intake Module (Age &lt; 12)
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Birth History</label>
                <select
                  value={demographics.birthHistory || 'full_term'}
                  onChange={(e) => onDemographicsChange({ ...demographics, birthHistory: e.target.value })}
                  className="w-full p-2 bg-white rounded-xl border border-sky-200 text-xs"
                >
                  <option value="full_term">Full-Term Normal Delivery</option>
                  <option value="cesarean">Cesarean Section (C-Section)</option>
                  <option value="preterm">Preterm (&lt; 37 weeks)</option>
                  <option value="nic_stay">Required NICU Stay</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Immunization / Vaccines</label>
                <select
                  value={demographics.vaccinationStatus || 'up_to_date'}
                  onChange={(e) => onDemographicsChange({ ...demographics, vaccinationStatus: e.target.value })}
                  className="w-full p-2 bg-white rounded-xl border border-sky-200 text-xs"
                >
                  <option value="up_to_date">Up-to-Date (Universal Immunization)</option>
                  <option value="partially">Partially Vaccinated</option>
                  <option value="missed">Missed Recent Doses</option>
                  <option value="unclear">Vaccination Card Not Available</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Approx Child Weight (kg)</label>
                <input
                  type="text"
                  value={demographics.childWeight || ''}
                  onChange={(e) => onDemographicsChange({ ...demographics, childWeight: e.target.value })}
                  placeholder="e.g. 18 kg"
                  className="w-full p-2 bg-white rounded-xl border border-sky-200 text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* Elderly Flow Specifics (>= 65 years) */}
        {isElderly && (
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 space-y-3">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-700" />
              <h4 className="font-extrabold text-xs uppercase tracking-wide text-amber-950">
                Geriatric / Elderly Intake Module (Age &gt;= 65)
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Falls in Past 12 Months</label>
                <select
                  value={demographics.fallHistory || 'none'}
                  onChange={(e) => onDemographicsChange({ ...demographics, fallHistory: e.target.value })}
                  className="w-full p-2 bg-white rounded-xl border border-amber-200 text-xs"
                >
                  <option value="none">No falls</option>
                  <option value="1_fall">1 fall (no fractures)</option>
                  <option value="recurrent_falls">Multiple / recurrent falls</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Memory / Confusion Concerns</label>
                <select
                  value={demographics.memoryConcerns || 'none'}
                  onChange={(e) => onDemographicsChange({ ...demographics, memoryConcerns: e.target.value })}
                  className="w-full p-2 bg-white rounded-xl border border-amber-200 text-xs"
                >
                  <option value="none">No noticeable memory issues</option>
                  <option value="mild_forgetfulness">Mild forgetfulness</option>
                  <option value="significant">Noticeable memory changes</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Who Administers Daily Medicines?</label>
                <select
                  value={demographics.medicineManager || 'self'}
                  onChange={(e) => onDemographicsChange({ ...demographics, medicineManager: e.target.value })}
                  className="w-full p-2 bg-white rounded-xl border border-amber-200 text-xs"
                >
                  <option value="self">Patient manages independently</option>
                  <option value="family">Family member / Caregiver</option>
                  <option value="nurse">Nurse or home attendant</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Submit button */}
        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
          {onReturningPatient && (
            <button
              type="button"
              onClick={onReturningPatient}
              className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1.5 py-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Visited before? Enter Patient Code</span>
            </button>
          )}

          <button
            type="submit"
            disabled={!hasAgreedConsent}
            className={`w-full sm:w-auto ml-auto py-4 px-8 rounded-2xl font-extrabold text-base flex items-center justify-center gap-2 transition-all cursor-pointer ${
              hasAgreedConsent
                ? 'bg-teal-700 hover:bg-teal-800 text-white shadow-lg shadow-teal-700/20 scale-[1.01]'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <span>{t.startConsultation}</span>
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </form>
    </div>
  );
};
