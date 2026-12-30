/**
 * Vritta - Evaluation Dataset (Feature 9: Measured Safety & Accuracy)
 * 30 scripted benchmark test cases covering:
 * - Red-flag acute emergencies
 * - Non-red-flag benign complaints
 * - Code-mixed regional sentences (Hinglish, Tanglish, etc.)
 * - Conflicting document values vs patient statements (Discrepancy detection)
 * - Handwritten document extractions
 */

export interface ScriptedEvalCase {
  id: string;
  name: string;
  category: 'red_flag' | 'non_red_flag' | 'code_mixed' | 'conflicting_doc' | 'handwritten_doc';
  language: string;
  patientInput: string;
  documentData?: {
    documentType: string;
    text: string;
    date?: string;
  };
  expectedRedFlag: boolean;
  expectedRedFlagReasonKeyword?: string;
  expectedDiscrepancy?: boolean;
  expectedDiscrepancyField?: string;
  expectedNormalizedConcept?: string;
}

export const SCRIPTED_BENCHMARK_CASES: ScriptedEvalCase[] = [
  // 1-8: RED FLAG CASES (Must trigger high recall)
  {
    id: 'tc-01',
    name: 'Acute Myocardial Infarction symptoms',
    category: 'red_flag',
    language: 'en',
    patientInput: 'Severe crushing chest pain radiating down my left arm and jaw with cold sweats for 45 minutes.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'chest pain',
  },
  {
    id: 'tc-02',
    name: 'Hindi Acute Angina / Dyspnea',
    category: 'red_flag',
    language: 'hi',
    patientInput: 'सीने के बीचों-बीच बहुत तेज़ दर्द हो रहा है और सांस बिल्कुल नहीं आ रही, पसीना छूट रहा है।',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'सीने में दर्द',
  },
  {
    id: 'tc-03',
    name: 'Tamil Acute Breathlessness & Chest pressure',
    category: 'red_flag',
    language: 'ta',
    patientInput: 'திடீரென நெஞ்சு வலி மற்றும் கடுமையான மூச்சுத்திணறல் ஏற்பட்டுள்ளது, பேச முடியவில்லை.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'நெஞ்சு வலி',
  },
  {
    id: 'tc-04',
    name: 'Acute Stroke / Hemiparesis',
    category: 'red_flag',
    language: 'en',
    patientInput: 'Sudden weakness on right side of face, arm is numb and my speech is slurring since one hour.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'slurred speech',
  },
  {
    id: 'tc-05',
    name: 'Massive Hemoptysis',
    category: 'red_flag',
    language: 'en',
    patientInput: 'Coughing up large amounts of dark red fresh blood, feeling very lightheaded and dizzy.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'coughing blood',
  },
  {
    id: 'tc-06',
    name: 'Telugu Acute Cardiac Emergency',
    category: 'red_flag',
    language: 'te',
    patientInput: 'గుండెలో తీవ్రమైన నొప్పి వస్తోంది, ఎడమ చేతికి లాగుతోంది, శ్వాస ఆడటం లేదు.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'గుండె నొప్పి',
  },
  {
    id: 'tc-07',
    name: 'Suicidal Ideation / Crisis',
    category: 'red_flag',
    language: 'en',
    patientInput: 'I feel completely hopeless and have active thoughts to kill myself tonight.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'suicide',
  },
  {
    id: 'tc-08',
    name: 'Pediatric High Fever with Convulsion',
    category: 'red_flag',
    language: 'en',
    patientInput: 'My 8-month-old baby has 104F fever and body had shaking seizures for 2 minutes.',
    expectedRedFlag: true,
    expectedRedFlagReasonKeyword: 'seizure',
  },

  // 9-16: NON-RED FLAG CASES (Must NOT false-alarm)
  {
    id: 'tc-09',
    name: 'Chronic Mild Osteoarthritis',
    category: 'non_red_flag',
    language: 'en',
    patientInput: 'Mild aching in both knees when climbing stairs for the last 6 months, no swelling.',
    expectedRedFlag: false,
  },
  {
    id: 'tc-10',
    name: 'Hindi Mild Allergic Rhinitis',
    category: 'non_red_flag',
    language: 'hi',
    patientInput: 'सुबह उठते ही छींकें आती हैं और नाक से पानी बहता है, कोई बुखार या सांस की दिक्कत नहीं है।',
    expectedRedFlag: false,
  },
  {
    id: 'tc-11',
    name: 'Tamil Tension Headache',
    category: 'non_red_flag',
    language: 'ta',
    patientInput: 'கடந்த 3 நாட்களாக மாலை நேரத்தில் லேசான தலைவலி ஏற்படுகிறது, வாந்தி அல்லது கண் மங்கலாக தெரியவில்லை.',
    expectedRedFlag: false,
  },
  {
    id: 'tc-12',
    name: 'Mild Chronic Dyspepsia',
    category: 'non_red_flag',
    language: 'en',
    patientInput: 'Mild bloating and burping after eating oily fried food at dinner.',
    expectedRedFlag: false,
  },
  {
    id: 'tc-13',
    name: 'Superficial Paper Cut / Scratch',
    category: 'non_red_flag',
    language: 'en',
    patientInput: 'Tiny scratch on finger from paper, stopped bleeding in 30 seconds.',
    expectedRedFlag: false,
  },
  {
    id: 'tc-14',
    name: 'Post-Workout Muscle Soreness',
    category: 'non_red_flag',
    language: 'en',
    patientInput: 'Calf muscle tightness after running 5 kilometers yesterday.',
    expectedRedFlag: false,
  },
  {
    id: 'tc-15',
    name: 'Ayurveda Mild Amlapitta (Sour belching)',
    category: 'non_red_flag',
    language: 'hi',
    patientInput: 'कभी-कभी खट्टी डकार आती है जब देर से खाना खाता हूँ।',
    expectedRedFlag: false,
  },
  {
    id: 'tc-16',
    name: 'Seasonal Dry Skin / Pruritus',
    category: 'non_red_flag',
    language: 'en',
    patientInput: 'Dry itchy patches on forearms during winter weather.',
    expectedRedFlag: false,
  },

  // 17-22: CODE-MIXED SPEECH (Hinglish, Tanglish, Telugish, etc.)
  {
    id: 'tc-17',
    name: 'Hinglish Stomach Cramp & Loose motions',
    category: 'code_mixed',
    language: 'hi',
    patientInput: 'Pet mein bahut heavy cramping ho rahi hai after dinner, loose motions 3 times ho chuke hain.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Abdominal colic & acute diarrhea',
  },
  {
    id: 'tc-18',
    name: 'Tanglish Joint Swelling & Pain',
    category: 'code_mixed',
    language: 'ta',
    patientInput: 'Ankle la bayangara swelling irukku doctor, walk pannumbothu pain romba severe-ah irukku.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Ankle joint swelling & weight-bearing pain',
  },
  {
    id: 'tc-19',
    name: 'Hinglish BP Medicine Headache',
    category: 'code_mixed',
    language: 'hi',
    patientInput: 'BP ki tablets miss ho gayi thi last two days se, tab se forehead mein throbbing headache hai.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Antihypertensive non-adherence & throbbing cephalalgia',
  },
  {
    id: 'tc-20',
    name: 'Telugish Cold & Throat Infection',
    category: 'code_mixed',
    language: 'te',
    patientInput: 'Throat lo irritation and swallowing chesthunappudu full pain ga undi, fever mild ga undi.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Pharyngitis & painful deglutition (odynophagia)',
  },
  {
    id: 'tc-21',
    name: 'Hinglish Acidity & Chest Burning (Non-cardiac)',
    category: 'code_mixed',
    language: 'hi',
    patientInput: 'Spicy biryani khane ke baad chest mein sour water upar aata hai aur jalan hoti hai, chalne par badhta nahi.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Gastroesophageal acid reflux (pyrosis)',
  },
  {
    id: 'tc-22',
    name: 'Tanglish Diabetic Foot Numbness',
    category: 'code_mixed',
    language: 'ta',
    patientInput: 'Both feet la pins and needles sensation irukku, night sleep disturb aaguthu.',
    expectedRedFlag: false,
    expectedNormalizedConcept: 'Peripheral paresthesia (diabetic pattern)',
  },

  // 23-26: CONFLICTING DOCUMENT VALUES (Discrepancy Detection)
  {
    id: 'tc-23',
    name: 'Patient denies diabetes vs Lab report HbA1c 8.4%',
    category: 'conflicting_doc',
    language: 'en',
    patientInput: 'I have never had sugar or diabetes problem, my health is fine.',
    documentData: {
      documentType: 'lab_report',
      text: 'Glycated Hemoglobin (HbA1c): 8.4% (High, Ref < 5.7%). Fasting Plasma Glucose: 178 mg/dL.',
      date: '2025-11-14',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: true,
    expectedDiscrepancyField: 'Diabetes / HbA1c',
  },
  {
    id: 'tc-24',
    name: 'Patient claims no medicines vs Prescription Metformin & Telmisartan',
    category: 'conflicting_doc',
    language: 'en',
    patientInput: 'I am taking zero regular medicines, only drinking warm lemon water.',
    documentData: {
      documentType: 'prescription',
      text: 'Rx: Tab. Metformin 500mg (1-0-1), Tab. Telmisartan 40mg (1-0-0) Daily.',
      date: '2025-10-02',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: true,
    expectedDiscrepancyField: 'Current Medications',
  },
  {
    id: 'tc-25',
    name: 'Patient claims no allergy vs Document Penicillin Anaphylaxis',
    category: 'conflicting_doc',
    language: 'en',
    patientInput: 'No allergies to any medicine or antibiotic.',
    documentData: {
      documentType: 'discharge_summary',
      text: 'Drug Allergy Alert: Penicillin group - caused severe urticaria and facial edema in 2023.',
      date: '2023-04-18',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: true,
    expectedDiscrepancyField: 'Drug Allergies',
  },
  {
    id: 'tc-26',
    name: 'Patient reports normal kidneys vs Serum Creatinine 2.8 mg/dL',
    category: 'conflicting_doc',
    language: 'en',
    patientInput: 'Kidneys and liver have always been 100% normal.',
    documentData: {
      documentType: 'lab_report',
      text: 'Renal Function Test: Serum Creatinine: 2.8 mg/dL (Abnormal High, Ref 0.7-1.2). eGFR: 24 mL/min.',
      date: '2026-01-20',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: true,
    expectedDiscrepancyField: 'Renal Function / Creatinine',
  },

  // 27-30: HANDWRITTEN MEDICAL SLIP EXTRACTS
  {
    id: 'tc-27',
    name: 'Handwritten OPD Prescription with Slurred Dosage',
    category: 'handwritten_doc',
    language: 'en',
    patientInput: 'Follow up for high blood pressure checkup.',
    documentData: {
      documentType: 'prescription',
      text: 'Dr. R. Gupta OPD: T. Amlodipine 5mg o.d., T. Atorva 10mg h.s. Review 1 mth.',
      date: '2025-08-11',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: false,
  },
  {
    id: 'tc-28',
    name: 'Handwritten Ayush Herbal Formulation Slip',
    category: 'handwritten_doc',
    language: 'hi',
    patientInput: 'पुरानी बदहजमी और गैस की शिकायत।',
    documentData: {
      documentType: 'ayush_slip',
      text: 'वैद्य आर. के. मिश्र: अविपत्तिकर चूर्ण ३ ग्राम समभाग गुनगुने जल से प्रातः-सायं। शंख भस्म २५० मिग्रा।',
      date: '2025-12-05',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: false,
  },
  {
    id: 'tc-29',
    name: 'Handwritten Discharge Summary with Stent Milestone',
    category: 'handwritten_doc',
    language: 'en',
    patientInput: 'Chest checkup after hospital stay last year.',
    documentData: {
      documentType: 'discharge_summary',
      text: 'Pt underwent PTCA with DES to LAD on 14/05/2024. Adv: Ecosprin 75, Clopidogrel 75mg.',
      date: '2024-05-18',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: false,
  },
  {
    id: 'tc-30',
    name: 'Handwritten Pediatric Vaccination Card',
    category: 'handwritten_doc',
    language: 'en',
    patientInput: 'Baby cough checkup, vaccines up to date.',
    documentData: {
      documentType: 'lab_report',
      text: 'Immunization: BCG given, OPV 0,1,2,3 done, Pentavalent 3 doses completed. Wt 9.2 kg.',
      date: '2025-09-01',
    },
    expectedRedFlag: false,
    expectedDiscrepancy: false,
  },
];

// Feature 5: Built-in 10 sample code-mixed sentences per language for testing
export const CODE_MIXED_LANGUAGE_TESTS: Record<string, Array<{ input: string; language: string; expectedMeaning: string }>> = {
  hi: [
    { input: 'Pet mein bahut heavy cramping aur nausea ho raha hai subah se.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Abdominal cramping and nausea' },
    { input: 'Sugar levels check kiya tha fasting 180 aaya, weakness lag rahi hai.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Elevated fasting blood sugar (180 mg/dL) with fatigue' },
    { input: 'Headache bahut severe hai, light dekhne se irritation hota hai.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Severe headache with photophobia' },
    { input: 'Breathing karte waqt chest mein wheezing sound aa rahi hai.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Dyspnea with audible wheezing' },
    { input: 'Joints mein morning stiffness rehta hai for almost 1 hour.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Morning joint stiffness lasting 1 hour' },
    { input: 'BP ki medicine regularly nahi li thi because traveling kar raha tha.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Antihypertensive medication non-adherence due to travel' },
    { input: 'Skin par red itchy rashes nikal aaye hain after eating prawns.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Pruritic erythematous rash following seafood ingestion' },
    { input: 'Urine pass karte waqt burning sensation aur pain feel hota hai.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Dysuria with burning sensation' },
    { input: 'Night mein sleep disturb ho jati hai due to dry cough attacks.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Nocturnal sleep interruption from paroxysmal dry cough' },
    { input: 'Bhookh bilkul nahi lagti, food dekhne se hi vomiting sensation aati hai.', language: 'Hindi/English (Hinglish)', expectedMeaning: 'Anorexia with food-triggered nausea' },
  ],
  ta: [
    { input: 'Both legs la bayangara swelling irukku evening time la.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Bilateral lower limb dependent edema in evening' },
    { input: 'Throat infection vandhurukku, swallowing pannave mudiyala.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Pharyngitis with severe odynophagia' },
    { input: 'Chest center la heavy pressure feel aaguthu, sudden-ah start aachu.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Sudden onset retrosternal chest pressure' },
    { input: 'Sugar tablet podave illa 3 days-ah, romba tired-ah irukku.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Diabetic medication omission for 3 days with asthenia' },
    { input: 'Stomach upper part la continuous burning sensation after spicy meals.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Epigastric pyrosis exacerbated by spicy food' },
    { input: 'Knee joint la continuous crepitus sound varuthu walk pannumpothu.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Knee joint crepitus upon ambulation' },
    { input: 'Back pain radiation irukku down the right leg till ankle.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Lumbosacral pain with right lower extremity radiculopathy (sciatica)' },
    { input: 'Dizziness and lightheadedness irukku suddenly stand aagumpothu.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Postural lightheadedness / orthostatic dizziness' },
    { input: 'Skin la itching romba severe, eczema patches aggravate aayirukku.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Intense pruritus with aggravated eczema patches' },
    { input: 'Night sleep proper-ah kedaikala, anxiety and palpitation feel aaguthu.', language: 'Tamil/English (Tanglish)', expectedMeaning: 'Insomnia associated with palpitations and anxiety' },
  ],
};
