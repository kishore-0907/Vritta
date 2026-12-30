import React from 'react';
import {
  Stethoscope,
  User,
  Monitor,
  Wifi,
  WifiOff,
  AlertCircle,
  Award,
  KeyRound,
} from 'lucide-react';
import { UserRole, LanguageCode } from '../types';
import { VrittaLogo } from './VrittaLogo';

interface HeaderProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  isKioskMode: boolean;
  onToggleKiosk: () => void;
  currentLanguage: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  isOnline: boolean;
  pendingSyncCount: number;
  onOpenEmergency: () => void;
  onOpenMyData: () => void;
  onOpenBenchmark: () => void;
  onGoHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentRole,
  onRoleChange,
  isKioskMode,
  onToggleKiosk,
  isOnline,
  pendingSyncCount,
  onOpenEmergency,
  onOpenMyData,
  onOpenBenchmark,
  onGoHome,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-3">
        {/* Logo & Brand */}
        <div
          onClick={onGoHome}
          className="flex items-center gap-3 cursor-pointer group"
          title="Return to Vritta Home"
        >
          <VrittaLogo size={42} className="group-hover:scale-105 transition-transform" />

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-xl sm:text-2xl text-slate-900 tracking-tight flex items-center gap-1.5">
                Vritta
              </h1>
            </div>
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 hidden sm:block">
              Verified Patient Case-Taking • Pre-Consultation System
            </p>
          </div>
        </div>

        {/* Action Controls & Navigation */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Online / Offline status */}
          <div
            className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${
              isOnline
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-300'
            }`}
            title={isOnline ? 'Online - Live Verification Connected' : 'Offline - Pre-cached local mode'}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5 text-amber-600" />}
            <span>{isOnline ? 'Online' : 'Offline Mode'}</span>
            {pendingSyncCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 bg-amber-200 text-amber-900 rounded-full text-[10px]">
                {pendingSyncCount} sync
              </span>
            )}
          </div>

          {/* Safety & Accuracy Benchmark Button (Feature 9) */}
          <button
            onClick={onOpenBenchmark}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            title="Run 30-case clinical evaluation benchmark"
          >
            <Award className="w-4 h-4 text-teal-700 shrink-0" />
            <span className="hidden md:inline">Safety Benchmark</span>
          </button>

          {/* Patient Data & Deletion Portal (Feature 8) */}
          <button
            onClick={onOpenMyData}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            title="Access your patient records or delete data"
          >
            <KeyRound className="w-4 h-4 text-slate-600 shrink-0" />
            <span className="hidden sm:inline">My Data</span>
          </button>

          {/* Emergency Alert Button */}
          <button
            onClick={onOpenEmergency}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs sm:text-sm font-bold transition-colors cursor-pointer"
            title="Emergency Triage Assistance"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span className="hidden xs:inline">Emergency Help</span>
          </button>

          {/* Kiosk Mode Toggle */}
          <button
            onClick={onToggleKiosk}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer ${
              isKioskMode
                ? 'bg-purple-600 text-white border-purple-700 shadow-sm'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
            }`}
            title="Toggle Hospital Kiosk / Tablet Mode"
          >
            <Monitor className="w-4 h-4" />
            <span className="hidden sm:inline">{isKioskMode ? 'Exit Kiosk' : 'Kiosk Mode'}</span>
          </button>

          {/* Role Switcher Pill (Patient vs Doctor) */}
          <div className="bg-slate-100 p-0.5 rounded-xl flex items-center border border-slate-200">
            <button
              onClick={() => onRoleChange('patient')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentRole === 'patient'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Patient</span>
            </button>

            <button
              onClick={() => onRoleChange('doctor')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                currentRole === 'doctor'
                  ? 'bg-teal-700 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5" />
              <span>Doctor</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
