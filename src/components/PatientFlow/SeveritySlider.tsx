import React from 'react';
import { SEVERITY_LEVELS } from '../../i18n/translations';

interface SeveritySliderProps {
  score: number;
  onChange: (score: number) => void;
  lang?: string;
}

export const SeveritySlider: React.FC<SeveritySliderProps> = ({ score, onChange, lang = 'en' }) => {
  return (
    <div className="w-full">
      <div className="grid grid-cols-5 gap-2">
        {SEVERITY_LEVELS.map((lvl) => {
          const isSelected = score === lvl.score;
          return (
            <button
              key={lvl.score}
              type="button"
              onClick={() => onChange(lvl.score)}
              className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer border-2 min-h-[85px] ${
                isSelected
                  ? lvl.score >= 4
                    ? 'bg-red-500 text-white border-red-600 shadow-md scale-[1.04]'
                    : 'bg-teal-600 text-white border-teal-700 shadow-md scale-[1.04]'
                  : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-3xl" role="img" aria-label={lvl.labelEn}>
                {lvl.emoji}
              </span>
              <span className="text-[11px] font-bold">
                {lang === 'hi' ? lvl.labelHi : lvl.labelEn}
              </span>
              <span
                className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                  isSelected ? 'bg-white/20 text-white' : 'text-slate-400 bg-slate-100'
                }`}
              >
                Level {lvl.score}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
