import React from 'react';
import { AlertTriangle, PhoneCall, MapPin, X } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason?: string;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
  reason,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border-2 border-red-500 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
          aria-label="Close emergency notice"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 text-red-600 mb-4">
          <div className="p-3 bg-red-100 rounded-full">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Urgent Medical Notice</h3>
            <p className="text-xs font-semibold text-red-600 uppercase tracking-wider">
              Immediate Hospital Triage Alert
            </p>
          </div>
        </div>

        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5 text-red-900 text-sm">
          <p className="font-semibold mb-1">
            Please inform the hospital staff or nurse station immediately.
          </p>
          <p className="text-xs text-red-800">
            {reason ||
              'Symptoms like severe chest pain, breathing difficulty, sudden weakness, or intense bleeding require immediate emergency attention rather than a routine questionnaire.'}
          </p>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <MapPin className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">Hospital Emergency Room / Triage Desk</p>
              <p className="text-xs text-slate-500">
                Ground Floor, Block A (Opposite Pharmacy). Walk directly to the priority triage desk.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <PhoneCall className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-slate-800">National Emergency Helplines</p>
              <p className="text-xs text-slate-600">
                Ambulance: <strong className="text-slate-900">108</strong> • National Emergency: <strong className="text-slate-900">112</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            onClick={onClose}
            className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-md shadow-red-200 transition-colors"
          >
            I Have Informed Staff / Understand
          </button>
        </div>
      </div>
    </div>
  );
};
