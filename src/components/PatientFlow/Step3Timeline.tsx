import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  Edit2,
  Plus,
  ArrowRight,
  ArrowLeft,
  Activity,
  Pill,
  FileCheck,
  Stethoscope,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { TimelineEvent, LanguageCode } from '../../types';
import { TRANSLATIONS } from '../../i18n/translations';

interface Step3TimelineProps {
  language: LanguageCode;
  timeline: TimelineEvent[];
  onUpdateTimeline: (timeline: TimelineEvent[]) => void;
  onNext: () => void;
  onBack: () => void;
}

export const Step3Timeline: React.FC<Step3TimelineProps> = ({
  language,
  timeline,
  onUpdateTimeline,
  onNext,
  onBack,
}) => {
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newType, setNewType] = useState<TimelineEvent['type']>('symptom');
  const [newDate, setNewDate] = useState('2024');
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const getNodeIcon = (type: TimelineEvent['type']) => {
    switch (type) {
      case 'diagnosis':
        return <Stethoscope className="w-4 h-4 text-emerald-600" />;
      case 'medicine':
        return <Pill className="w-4 h-4 text-teal-600" />;
      case 'test':
        return <Activity className="w-4 h-4 text-sky-600" />;
      case 'ayush_therapy':
        return <Sparkles className="w-4 h-4 text-amber-600" />;
      case 'hospital_visit':
        return <FileCheck className="w-4 h-4 text-purple-600" />;
      default:
        return <Activity className="w-4 h-4 text-rose-600" />;
    }
  };

  const handleStartEdit = (node: TimelineEvent) => {
    setEditingNodeId(node.id);
    setEditDate(node.date);
    setEditTitle(node.title);
    setEditDesc(node.description);
  };

  const handleSaveEdit = (nodeId: string) => {
    const updated = timeline.map((n) =>
      n.id === nodeId
        ? {
            ...n,
            date: editDate || n.date,
            dateUnclear: !editDate || editDate.toLowerCase().includes('unclear'),
            title: editTitle || n.title,
            description: editDesc || n.description,
            verified: true,
          }
        : n
    );
    onUpdateTimeline(updated);
    setEditingNodeId(null);
  };

  const handleAddNewMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newNode: TimelineEvent = {
      id: `tl-user-${Date.now()}`,
      date: newDate.trim() || 'Date unclear',
      dateUnclear: !newDate.trim() || newDate.toLowerCase().includes('unclear'),
      type: newType,
      title: newTitle,
      description: newDesc || 'Patient reported milestone',
      source: 'Patient added',
      sourceType: 'patient',
      verified: true,
    };

    onUpdateTimeline([...timeline, newNode]);
    setShowAddModal(false);
    setNewTitle('');
    setNewDesc('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header Info */}
      <section className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-200 shadow-sm mb-6">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <span className="text-xs font-bold text-teal-800 uppercase tracking-wide">
              Step 3 of 4
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-1">
              {t.memoryTimeline}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {t.timelineDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
          💡 Dates are filled automatically from your uploaded prescriptions and interview answers.
          You can tap <strong>Edit</strong> on any event to adjust dates or correct memories before sending to the doctor.
        </p>
      </section>

      {/* Chronological Vertical Timeline View */}
      <section className="bg-white rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-sm mb-6">
        <div className="relative border-l-2 border-teal-200 ml-4 sm:ml-6 pl-6 sm:pl-8 space-y-8">
          {timeline.map((node) => {
            const isEditing = editingNodeId === node.id;

            return (
              <div key={node.id} className="relative group">
                {/* Node circle on the vertical spine */}
                <div className="absolute -left-[37px] sm:-left-[45px] top-1.5 w-8 h-8 rounded-full bg-white border-2 border-teal-600 flex items-center justify-center shadow-xs">
                  {getNodeIcon(node.type)}
                </div>

                {!isEditing ? (
                  <div className="bg-slate-50/70 hover:bg-teal-50/30 p-4 rounded-2xl border border-slate-200 transition-all">
                    {/* Header info */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                            node.dateUnclear
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-teal-100 text-teal-800 border border-teal-200'
                          }`}
                        >
                          <Calendar className="w-3 h-3" />
                          <span>{node.date}</span>
                        </span>

                        <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          {node.type.replace('_', ' ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200">
                          Source: {node.source}
                        </span>

                        {node.verified && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleStartEdit(node)}
                          className="p-1 text-slate-400 hover:text-teal-700 rounded-md transition-colors"
                          title="Edit timeline event"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Title & Description */}
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                      {node.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                      {node.description}
                    </p>
                  </div>
                ) : (
                  /* Inline editing card */
                  <div className="bg-white p-4 rounded-2xl border-2 border-teal-400 shadow-md">
                    <p className="text-xs font-extrabold text-teal-800 mb-2">Edit Timeline Node</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Date / Year (or 'Date unclear')
                        </label>
                        <input
                          type="text"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Milestone Title
                        </label>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-slate-600 mb-1">
                          Description
                        </label>
                        <input
                          type="text"
                          value={editDesc}
                          onChange={(e) => setEditDesc(e.target.value)}
                          className="w-full p-2 border border-slate-300 rounded-xl text-xs"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingNodeId(null)}
                        className="py-1.5 px-3 rounded-lg border text-xs text-slate-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(node.id)}
                        className="py-1.5 px-3 rounded-lg bg-teal-600 text-white text-xs font-bold"
                      >
                        Save & Verify
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Add new event modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-extrabold text-base text-slate-900 mb-1">
              Add Past Health Milestone
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Add an old diagnosis, surgery, medicine change, or test result
            </p>

            <form onSubmit={handleAddNewMilestone} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Category
                </label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value="diagnosis">Past Diagnosis / Illness</option>
                  <option value="medicine">Medicine Started / Changed</option>
                  <option value="test">Laboratory Investigation / Scan</option>
                  <option value="hospital_visit">Hospital Visit / Surgery</option>
                  <option value="ayush_therapy">Ayush Therapy / Panchakarma</option>
                  <option value="symptom">Symptom Episode</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Approximate Date or Year (e.g. 2023, or 'Date unclear')
                </label>
                <input
                  type="text"
                  value={newDate}
                  onChange={(e) => setNewDate(e.target.value)}
                  placeholder="e.g. 2024 or Jan 2024"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Milestone Title *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Started High BP Medicine"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Short Details
                </label>
                <input
                  type="text"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="e.g. Doctor prescribed Telmisartan 40mg after checkup"
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="py-2 px-4 rounded-xl border text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 px-4 rounded-xl bg-teal-600 text-white text-xs font-bold shadow-sm"
                >
                  Add to Timeline
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Navigation buttons */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={onBack}
          className="py-3 px-5 rounded-2xl border-2 border-slate-200 hover:border-slate-300 font-bold text-xs sm:text-sm text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Documents</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          className="py-3.5 px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md shadow-teal-600/30 transition-all cursor-pointer"
        >
          <span>Review & Submit Case (Step 4)</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
