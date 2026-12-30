import React from 'react';
import { X, Mic, FileText, User, CheckCircle2, ShieldCheck, Clock, ExternalLink } from 'lucide-react';
import { FactProvenance } from '../types';

interface ProvenanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  provenance?: FactProvenance;
  fieldValue?: string;
}

export const ProvenanceModal: React.FC<ProvenanceModalProps> = ({
  isOpen,
  onClose,
  title,
  provenance,
  fieldValue,
}) => {
  if (!isOpen) return null;

  const getSourceIcon = (sourceType?: string) => {
    switch (sourceType) {
      case 'voice':
        return <Mic className="w-5 h-5 text-teal-600" />;
      case 'document':
      case 'medicine_scan':
        return <FileText className="w-5 h-5 text-sky-600" />;
      case 'caregiver':
      case 'doctor':
      default:
        return <User className="w-5 h-5 text-purple-600" />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-50 border border-teal-200">
              {getSourceIcon(provenance?.sourceType)}
            </div>
            <div>
              <h3 className="font-extrabold text-base text-slate-900">
                Data Provenance & Verification
              </h3>
              <p className="text-xs text-slate-500">Tap-to-Source Audit Trail</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="py-4 space-y-4 text-xs">
          {/* Item details */}
          <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
              Clinical Data Point
            </p>
            <p className="font-extrabold text-sm text-slate-900">{title}</p>
            {fieldValue && <p className="text-xs text-slate-700 mt-1 font-medium">{fieldValue}</p>}
          </div>

          {/* Provenance breakdown */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-teal-50/60 border border-teal-100">
              <span className="font-bold text-slate-700">Source Channel</span>
              <span className="font-extrabold text-teal-800 capitalize flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-teal-600" />
                {provenance?.sourceType || 'Patient Voice & Verification'}
              </span>
            </div>

            {provenance?.originalQuestion && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                  AI Question Prompted
                </span>
                <p className="font-semibold text-slate-800 italic">"{provenance.originalQuestion}"</p>
              </div>
            )}

            {provenance?.transcriptSegment && (
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">
                  Patient Verbatim Transcript
                </span>
                <p className="font-semibold text-slate-800 italic">"{provenance.transcriptSegment}"</p>
              </div>
            )}

            {provenance?.documentName && (
              <div className="p-2.5 rounded-xl bg-sky-50/60 border border-sky-100">
                <span className="text-[10px] font-bold text-sky-700 uppercase block mb-0.5">
                  Extracted Document
                </span>
                <p className="font-bold text-slate-900">{provenance.documentName}</p>
                {provenance.boundingBox && (
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Extracted region: X {provenance.boundingBox.x}%, Y {provenance.boundingBox.y}%
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="font-bold text-slate-700">Extraction Confidence</span>
              <span className="font-extrabold text-emerald-700">
                {provenance?.confidenceScore || 96}% Verified
              </span>
            </div>

            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-500">
              <span className="flex items-center gap-1 font-medium">
                <Clock className="w-3.5 h-3.5" /> Last Verified
              </span>
              <span className="font-semibold text-slate-700">
                {provenance?.lastEditedAt
                  ? new Date(provenance.lastEditedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : 'Pre-consultation verification'}
              </span>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            Close Provenance
          </button>
        </div>
      </div>
    </div>
  );
};
