import React, { useState } from 'react';
import { CheckCircle2, Edit3, Volume2, Mic, Sparkles } from 'lucide-react';
import { LanguageCode } from '../../types';
import { speechService } from '../../services/speech';

interface ExplainBeforeSaveModalProps {
  isOpen: boolean;
  paraphraseText: string;
  originalAnswer: string;
  language: LanguageCode;
  onConfirm: () => void;
  onChangeAnswer: (newAnswer: string) => void;
  onClose: () => void;
}

export const ExplainBeforeSaveModal: React.FC<ExplainBeforeSaveModalProps> = ({
  isOpen,
  paraphraseText,
  originalAnswer,
  language,
  onConfirm,
  onChangeAnswer,
  onClose,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editedText, setEditedText] = useState(originalAnswer);
  const [isListeningForEdit, setIsListeningForEdit] = useState(false);

  if (!isOpen) return null;

  const handleSpeakParaphrase = () => {
    speechService.speakText(paraphraseText || originalAnswer, language);
  };

  const handleStartVoiceEdit = () => {
    setIsListeningForEdit(true);
    speechService.startListening(
      language,
      (text, isFinal) => {
        setEditedText(text);
        if (isFinal) {
          setIsListeningForEdit(false);
        }
      },
      () => setIsListeningForEdit(false),
      () => setIsListeningForEdit(false)
    );
  };

  const handleSaveEdit = () => {
    onChangeAnswer(editedText);
    setIsEditing(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-teal-100">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-teal-800">
            <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-teal-700" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">Explain Before You Save</h3>
              <p className="text-[11px] font-semibold text-teal-700 uppercase tracking-wide">
                Patient Self-Verification Step
              </p>
            </div>
          </div>

          <button
            onClick={handleSpeakParaphrase}
            className="p-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-700 transition-colors"
            title="Read aloud"
            aria-label="Read confirmation aloud"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>

        {!isEditing ? (
          <>
            <div className="bg-teal-50/70 border-2 border-teal-200 rounded-2xl p-4 mb-5">
              <p className="text-xs font-semibold text-teal-900 uppercase tracking-wider mb-1">
                You told us:
              </p>
              <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
                "{paraphraseText || originalAnswer}"
              </p>
              <p className="text-xs text-slate-500 mt-2">
                Is this accurate? Only patient-confirmed information receives the{' '}
                <span className="font-semibold text-teal-800">Verified by Patient</span> badge in the case sheet.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsEditing(true);
                  setEditedText(originalAnswer);
                }}
                className="py-3.5 px-4 rounded-2xl border-2 border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-slate-500" />
                <span>✏️ Change</span>
              </button>

              <button
                type="button"
                onClick={onConfirm}
                className="py-3.5 px-4 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md shadow-teal-600/30 transition-all cursor-pointer scale-[1.02]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>✅ Yes, Correct</span>
              </button>
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">
              Edit your response (type or speak)
            </label>
            <div className="relative mb-4">
              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                rows={3}
                className="w-full p-3.5 rounded-2xl border-2 border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm text-slate-900"
                placeholder="Correct your answer here..."
              />

              <button
                type="button"
                onClick={handleStartVoiceEdit}
                className={`absolute bottom-3 right-3 p-2 rounded-xl transition-all ${
                  isListeningForEdit ? 'bg-red-500 text-white animate-pulse' : 'bg-teal-100 text-teal-800 hover:bg-teal-200'
                }`}
                title="Speak correction"
              >
                <Mic className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="py-3 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveEdit}
                className="py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm"
              >
                Save & Confirm
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
