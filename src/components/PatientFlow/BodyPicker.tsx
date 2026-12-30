import React from 'react';
import { BodyPartId } from '../../types';
import { BODY_PARTS } from '../../i18n/translations';

interface BodyPickerProps {
  selectedPart?: BodyPartId;
  onSelect: (part: BodyPartId) => void;
  lang?: string;
}

export const BodyPicker: React.FC<BodyPickerProps> = ({ selectedPart, onSelect, lang = 'en' }) => {
  return (
    <div className="w-full">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {BODY_PARTS.map((bp) => {
          const isSelected = selectedPart === bp.id;
          return (
            <button
              key={bp.id}
              type="button"
              onClick={() => onSelect(bp.id as BodyPartId)}
              className={`p-3.5 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 transition-all cursor-pointer border-2 min-h-[90px] ${
                isSelected
                  ? 'bg-teal-600 text-white border-teal-700 shadow-md scale-[1.02]'
                  : 'bg-white hover:bg-teal-50/50 text-slate-800 border-slate-200 hover:border-teal-300'
              }`}
            >
              <span className="text-3xl" role="img" aria-label={bp.labelEn}>
                {bp.icon}
              </span>
              <span className={`text-xs font-bold leading-tight ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                {lang === 'hi' ? bp.labelHi : bp.labelEn}
              </span>
              {isSelected && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20 text-white font-semibold">
                  Selected
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
