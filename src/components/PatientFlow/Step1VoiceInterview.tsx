import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  SkipForward,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  HeartPulse,
  Send,
} from 'lucide-react';
import {
  LanguageCode,
  DepartmentId,
  BodyPartId,
  InterviewTurn,
  RedFlagAlert,
} from '../../types';
import { TRANSLATIONS, PRE_CACHED_QUESTIONS, DURATION_OPTIONS } from '../../i18n/translations';
import { speechService } from '../../services/speech';
import { askInterviewQuestion } from '../../services/api';
import { BodyPicker } from './BodyPicker';
import { SeveritySlider } from './SeveritySlider';
import { ExplainBeforeSaveModal } from './ExplainBeforeSaveModal';

interface Step1VoiceInterviewProps {
  language: LanguageCode;
  department: DepartmentId;
  demographics: any;
  interviewTurns: InterviewTurn[];
  onAddTurn: (turn: InterviewTurn) => void;
  onUpdateTurn: (turnId: string, updated: Partial<InterviewTurn>) => void;
  redFlagAlert?: RedFlagAlert;
  onTriggerRedFlag: (reason: string) => void;
  chiefComplaint: any;
  onUpdateChiefComplaint: (complaint: any) => void;
  onNext: () => void;
  onBack: () => void;
  isOnline: boolean;
}

export const Step1VoiceInterview: React.FC<Step1VoiceInterviewProps> = ({
  language,
  department,
  demographics,
  interviewTurns,
  onAddTurn,
  onUpdateTurn,
  redFlagAlert,
  onTriggerRedFlag,
  chiefComplaint,
  onUpdateChiefComplaint,
  onNext,
  onBack,
  isOnline,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  // Active question state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentQuestionText, setCurrentQuestionText] = useState<string>('');
  const [adaptiveOptions, setAdaptiveOptions] = useState<string[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Voice recording state
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');

  // Explain Before You Save modal state
  const [pendingVerification, setPendingVerification] = useState<{
    answerText: string;
    paraphrase: string;
    answerType: 'voice' | 'touch' | 'option';
    category: any;
    extractedKey?: string;
  } | null>(null);

  // Visual waveform levels
  const [waveformLevels, setWaveformLevels] = useState<number[]>([14, 28, 42, 22, 35, 18, 25]);

  // Touch fallback tabs/accordion
  const [activeTouchTab, setActiveTouchTab] = useState<'options' | 'body' | 'severity' | 'duration'>('options');

  const audioLoopRef = useRef<any>(null);

  // Initialize first question on mount
  useEffect(() => {
    const initialQuestions = PRE_CACHED_QUESTIONS[language] || PRE_CACHED_QUESTIONS.en;
    const firstQ = initialQuestions[0] || 'What main problem or symptom brings you here today?';
    setCurrentQuestionText(firstQ);
    speechService.speakText(firstQ, language);

    // Initial default options
    if (language === 'hi') {
      setAdaptiveOptions(['दर्द और बेचैनी', 'बुखार और कमजोरी', 'खांसी और सांस की दिक्कत', 'पेट में जलन / गैस']);
    } else if (language === 'ta') {
      setAdaptiveOptions(['வலி மற்றும் அசௌகரியம்', 'காய்ச்சல் மற்றும் சோர்வு', 'சளி மற்றும் இருமல்', 'வயிற்று வலி / அஜீரணம்']);
    } else {
      setAdaptiveOptions(['Pain & discomfort', 'Fever & fatigue', 'Breathing or chest issue', 'Stomach or digestion issue']);
    }
  }, [language]);

  // Animate soundwaves when mic is active
  useEffect(() => {
    if (isListening) {
      audioLoopRef.current = setInterval(() => {
        setWaveformLevels([
          Math.floor(Math.random() * 32) + 8,
          Math.floor(Math.random() * 45) + 12,
          Math.floor(Math.random() * 55) + 16,
          Math.floor(Math.random() * 48) + 14,
          Math.floor(Math.random() * 36) + 10,
        ]);
      }, 150);
    } else {
      clearInterval(audioLoopRef.current);
      setWaveformLevels([14, 28, 42, 22, 35, 18, 25]);
    }
    return () => clearInterval(audioLoopRef.current);
  }, [isListening]);

  // Replay question audio
  const handleReplayQuestion = () => {
    speechService.speakText(currentQuestionText, language);
  };

  // Toggle voice recognition
  const handleToggleListening = () => {
    if (isListening) {
      speechService.stopListening();
      setIsListening(false);
      if (liveTranscript.trim()) {
        handleSubmitAnswer(liveTranscript, 'voice');
      }
    } else {
      setLiveTranscript('');
      const started = speechService.startListening(
        language,
        (text, isFinal) => {
          setLiveTranscript(text);
          if (isFinal) {
            setIsListening(false);
            handleSubmitAnswer(text, 'voice');
          }
        },
        (err) => {
          console.warn('Speech err:', err);
          setIsListening(false);
        },
        () => {
          setIsListening(false);
        }
      );
      if (started) {
        setIsListening(true);
      }
    }
  };

  // When patient answers via voice, quick option card, body part or duration
  const handleSubmitAnswer = async (
    answerText: string,
    answerType: 'voice' | 'touch' | 'option'
  ) => {
    if (!answerText || !answerText.trim()) return;

    setIsListening(false);
    speechService.stopListening();

    // Call Gemini API to generate paraphrase & follow-up
    setIsAiLoading(true);

    try {
      const response = await askInterviewQuestion({
        language,
        department,
        patientDemographics: demographics,
        turns: interviewTurns,
        currentAnswer: answerText,
        questionIndex: currentQuestionIndex,
      });

      // Check red flags
      if (response.red_flag && response.red_flag_reason) {
        onTriggerRedFlag(response.red_flag_reason);
      }

      // Open Explain Before You Save modal
      setPendingVerification({
        answerText,
        paraphrase: response.verified_paraphrase || answerText,
        answerType,
        category: response.extracted_fields?.category || 'symptoms',
        extractedKey: response.extracted_fields?.key || 'reported_symptom',
      });

      // Prepare next question & options for when verified
      (window as any)._nextGeminiQuestion = response.next_question;
      (window as any)._nextGeminiOptions = response.answer_options || [];
    } catch (err) {
      console.warn('AI question error, using fallback:', err);
      setPendingVerification({
        answerText,
        paraphrase: answerText,
        answerType,
        category: 'symptoms',
        extractedKey: 'reported_symptom',
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  // Patient confirms in "Explain Before You Save" modal
  const handleConfirmVerification = () => {
    if (!pendingVerification) return;

    const newTurn: InterviewTurn = {
      id: `turn-${Date.now()}`,
      question: currentQuestionText,
      questionLang: language,
      answer: pendingVerification.answerText,
      answerType: pendingVerification.answerType,
      verified: true, // Award the "Verified by patient" badge!
      verifiedParaphrase: pendingVerification.paraphrase,
      timestamp: new Date().toISOString(),
      category: pendingVerification.category,
      extractedFieldKey: pendingVerification.extractedKey,
      extractedFieldValue: pendingVerification.answerText,
    };

    onAddTurn(newTurn);

    // Update chief complaint if this is the first turn
    if (currentQuestionIndex === 0) {
      onUpdateChiefComplaint({
        ...chiefComplaint,
        summary: pendingVerification.answerText,
      });
    }

    setPendingVerification(null);
    setLiveTranscript('');
    setManualInput('');

    // Advance to next question
    const nextIdx = currentQuestionIndex + 1;
    setCurrentQuestionIndex(nextIdx);

    const nextQ =
      (window as any)._nextGeminiQuestion ||
      PRE_CACHED_QUESTIONS[language]?.[nextIdx % 10] ||
      'How does this symptom affect your daily routine and sleep?';

    const nextOpts = (window as any)._nextGeminiOptions || [];

    setCurrentQuestionText(nextQ);
    if (nextOpts.length > 0) {
      setAdaptiveOptions(nextOpts);
    }

    // Speak next question
    speechService.speakText(nextQ, language);
  };

  // Patient edits in Explain Before You Save modal
  const handleEditVerification = (newText: string) => {
    if (pendingVerification) {
      setPendingVerification({
        ...pendingVerification,
        answerText: newText,
        paraphrase: newText,
      });
    }
  };

  const handleSkip = () => {
    const nextIdx = currentQuestionIndex + 1;
    setCurrentQuestionIndex(nextIdx);
    const nextQ =
      PRE_CACHED_QUESTIONS[language]?.[nextIdx % 10] ||
      'Do you have any past medical history or current medicines?';
    setCurrentQuestionText(nextQ);
    speechService.speakText(nextQ, language);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Red flag urgent symptom banner */}
      {redFlagAlert?.isUrgent && (
        <aside
          aria-label="Urgent medical triage notice"
          className="bg-red-50 border-2 border-red-500 rounded-3xl p-4 sm:p-5 mb-6 text-red-900 urgent-alert-pulse"
        >
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-2xl bg-red-100 text-red-600 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <p className="font-extrabold text-base text-red-900">
                ⚠️ Hospital Triage Notice: Potential Emergency Symptoms Detected
              </p>
              <p className="text-xs sm:text-sm text-red-800 mt-1 leading-relaxed">
                {redFlagAlert.reason}
              </p>
              <p className="text-xs font-bold text-red-900 mt-2">
                👉 Please inform the nursing desk or emergency counter immediately. A priority flag has also been sent to the doctor.
              </p>
            </div>
          </div>
        </aside>
      )}

      {/* Interview Question Card */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6 relative overflow-hidden">
        {/* Progress indicator */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-teal-100 text-teal-800 font-extrabold text-xs">
              Question {currentQuestionIndex + 1} of 8
            </span>
            <span className="text-xs text-slate-400">• Step 1/4</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleReplayQuestion}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors cursor-pointer"
              title="Replay Voice"
            >
              <Volume2 className="w-4 h-4 text-teal-700" />
              <span>{t.voiceReplay}</span>
            </button>

            <button
              onClick={handleSkip}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-slate-400 hover:text-slate-600 text-xs font-semibold"
              title="Skip this question"
            >
              <span>{t.skipQuestion}</span>
              <SkipForward className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Current Question Text */}
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug mb-6">
          {currentQuestionText}
        </h2>

        {/* Big Microphone Tap & Speak Area */}
        <div className="bg-gradient-to-br from-slate-50 to-teal-50/40 rounded-3xl p-6 sm:p-8 border-2 border-teal-100 flex flex-col items-center justify-center text-center relative mb-6">
          {/* Animated Waveform when listening */}
          <div className="flex items-center justify-center gap-1.5 h-12 mb-4">
            {isListening ? (
              waveformLevels.map((lvl, i) => (
                <div
                  key={i}
                  className="w-2 bg-teal-600 rounded-full transition-all duration-150"
                  style={{ height: `${lvl}px` }}
                />
              ))
            ) : (
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {t.tapToSpeak}
              </span>
            )}
          </div>

          {/* Giant Mic Button */}
          <button
            type="button"
            onClick={handleToggleListening}
            className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full flex flex-col items-center justify-center gap-1.5 transition-all shadow-xl cursor-pointer select-none ${
              isListening
                ? 'bg-red-500 hover:bg-red-600 text-white scale-110 shadow-red-500/30 animate-pulse'
                : 'bg-teal-700 hover:bg-teal-800 text-white shadow-teal-700/30 hover:scale-105'
            }`}
            aria-label={isListening ? 'Stop listening' : 'Start speaking'}
          >
            {isListening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
            <span className="text-[11px] font-extrabold uppercase tracking-wide">
              {isListening ? 'Listening...' : 'Tap & Speak'}
            </span>
          </button>

          {/* Live Transcript / Guidance */}
          <div className="mt-4 min-h-[32px] max-w-lg">
            {liveTranscript ? (
              <p className="text-base font-bold text-teal-900 bg-white px-4 py-2 rounded-2xl border border-teal-200 shadow-xs">
                "{liveTranscript}"
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                {isListening ? t.speakNow : 'Press the microphone and speak naturally in your mother tongue'}
              </p>
            )}
          </div>
        </div>

        {/* Text fallback input */}
        <div className="flex items-center gap-2 mb-6">
          <input
            type="text"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSubmitAnswer(manualInput, 'touch')}
            placeholder="Or type your response here..."
            className="flex-1 px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="button"
            onClick={() => handleSubmitAnswer(manualInput, 'touch')}
            disabled={!manualInput.trim()}
            className="p-3 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 text-white rounded-2xl transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>

        {/* Touch Fallback Section */}
        <div className="border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
              <span>{t.touchFallback}</span>
              <span className="text-[10px] text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200 font-semibold">
                One-Tap
              </span>
            </h3>

            {/* Quick switcher tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTouchTab('options')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  activeTouchTab === 'options' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Suggested
              </button>
              <button
                type="button"
                onClick={() => setActiveTouchTab('body')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  activeTouchTab === 'body' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Body Area
              </button>
              <button
                type="button"
                onClick={() => setActiveTouchTab('severity')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  activeTouchTab === 'severity' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Pain / Severity
              </button>
              <button
                type="button"
                onClick={() => setActiveTouchTab('duration')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  activeTouchTab === 'duration' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                Duration
              </button>
            </div>
          </div>

          {/* Tab 1: AI Suggested Options */}
          {activeTouchTab === 'options' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 animate-in fade-in duration-150">
              {adaptiveOptions.map((opt, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSubmitAnswer(opt, 'option')}
                  className="p-3.5 rounded-2xl bg-white hover:bg-teal-50/70 border-2 border-slate-200 hover:border-teal-400 text-left font-bold text-xs sm:text-sm text-slate-800 transition-all cursor-pointer flex items-center justify-between group"
                >
                  <span>{opt}</span>
                  <span className="text-teal-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    →
                  </span>
                </button>
              ))}

              <div className="grid grid-cols-2 gap-2.5 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => handleSubmitAnswer('Yes, this is present', 'option')}
                  className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-extrabold text-xs text-center cursor-pointer"
                >
                  ✅ Yes / હા / ஆம் / हाँ
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitAnswer('No, not present', 'option')}
                  className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-extrabold text-xs text-center cursor-pointer"
                >
                  ❌ No / இல்லை / नहीं
                </button>
              </div>
            </div>
          )}

          {/* Tab 2: Body diagram picker */}
          {activeTouchTab === 'body' && (
            <div className="animate-in fade-in duration-150">
              <BodyPicker
                selectedPart={chiefComplaint.bodyPart}
                lang={language}
                onSelect={(part) => {
                  onUpdateChiefComplaint({ ...chiefComplaint, bodyPart: part });
                  handleSubmitAnswer(`The problem is located in the ${part} region.`, 'touch');
                }}
              />
            </div>
          )}

          {/* Tab 3: Pain / Severity Slider */}
          {activeTouchTab === 'severity' && (
            <div className="animate-in fade-in duration-150">
              <SeveritySlider
                score={chiefComplaint.severityScore}
                lang={language}
                onChange={(score) => {
                  onUpdateChiefComplaint({ ...chiefComplaint, severityScore: score });
                  handleSubmitAnswer(`Severity level reported as ${score} out of 5.`, 'touch');
                }}
              />
            </div>
          )}

          {/* Tab 4: Duration chips */}
          {activeTouchTab === 'duration' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 animate-in fade-in duration-150">
              {DURATION_OPTIONS.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => {
                    onUpdateChiefComplaint({ ...chiefComplaint, duration: d.value });
                    handleSubmitAnswer(`Duration of symptom: ${d.labelEn}`, 'touch');
                  }}
                  className="p-3 rounded-2xl bg-white hover:bg-teal-50 border-2 border-slate-200 hover:border-teal-400 text-center font-bold text-xs text-slate-800 transition-all cursor-pointer"
                >
                  {language === 'hi' ? d.labelHi : d.labelEn}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Answered History Stream (With "Verified by patient" badges) */}
      {interviewTurns.length > 0 && (
        <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
          <h3 className="font-extrabold text-sm sm:text-base text-slate-900 mb-3 flex items-center gap-2">
            <span>Collected & Verified History</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
              {interviewTurns.length} Answers
            </span>
          </h3>

          <div className="space-y-3">
            {interviewTurns.map((turn, i) => (
              <div
                key={turn.id}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 font-semibold">
                  <span>Q{i + 1}: {turn.question}</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Verified by patient
                  </span>
                </div>
                <p className="font-bold text-slate-900">"{turn.verifiedParaphrase || turn.answer}"</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Step navigation buttons */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-3 px-5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 font-bold text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.previousStep}</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="py-3.5 px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-teal-600/30 transition-all cursor-pointer"
        >
          <span>Continue to Document Upload (Step 2)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Explain Before You Save Verification Modal */}
      <ExplainBeforeSaveModal
        isOpen={Boolean(pendingVerification)}
        paraphraseText={pendingVerification?.paraphrase || ''}
        originalAnswer={pendingVerification?.answerText || ''}
        language={language}
        onConfirm={handleConfirmVerification}
        onChangeAnswer={handleEditVerification}
        onClose={() => setPendingVerification(null)}
      />
    </div>
  );
};
