import React, { useState, useEffect } from 'react';
import {
  Monitor,
  UserCheck,
  QrCode,
  RotateCcw,
  X,
  Sparkles,
  Smartphone,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { QRCodeDisplay } from '../QRCodeDisplay';

interface KioskOverlayProps {
  isKioskMode: boolean;
  onExitKiosk: () => void;
  isAttendantMode: boolean;
  onToggleAttendant: () => void;
  onResetSession: () => void;
}

export const KioskOverlay: React.FC<KioskOverlayProps> = ({
  isKioskMode,
  onExitKiosk,
  isAttendantMode,
  onToggleAttendant,
  onResetSession,
}) => {
  const [showQrModal, setShowQrModal] = useState(false);
  const [inactivityTimer, setInactivityTimer] = useState(120); // 2 minutes
  const [showInactivityWarning, setShowInactivityWarning] = useState(false);

  // Inactivity tracking in Kiosk Mode
  useEffect(() => {
    if (!isKioskMode) return;

    let countdownInterval: any;
    let resetTimer = () => {
      setInactivityTimer(120);
      setShowInactivityWarning(false);
    };

    const handleUserActivity = () => {
      setInactivityTimer(120);
      if (showInactivityWarning) {
        setShowInactivityWarning(false);
      }
    };

    window.addEventListener('touchstart', handleUserActivity);
    window.addEventListener('click', handleUserActivity);
    window.addEventListener('keydown', handleUserActivity);

    countdownInterval = setInterval(() => {
      setInactivityTimer((prev) => {
        if (prev <= 1) {
          onResetSession();
          return 120;
        }
        if (prev <= 20) {
          setShowInactivityWarning(true);
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(countdownInterval);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('click', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
    };
  }, [isKioskMode, showInactivityWarning, onResetSession]);

  if (!isKioskMode) return null;

  return (
    <>
      {/* Floating Kiosk Quick Header Bar */}
      <div className="bg-purple-900 text-white px-4 py-2 flex items-center justify-between text-xs font-semibold shadow-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <Monitor className="w-4 h-4 text-purple-300" />
          <span className="font-extrabold uppercase tracking-wider">
            Hospital Tablet / Kiosk Mode Active
          </span>
          {isAttendantMode && (
            <span className="px-2 py-0.5 rounded-full bg-amber-400 text-amber-950 font-extrabold text-[10px]">
              Assisted Intake Desk
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Attendant Assistance Toggle */}
          <button
            onClick={onToggleAttendant}
            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
              isAttendantMode
                ? 'bg-amber-400 text-amber-950'
                : 'bg-purple-800 hover:bg-purple-700 text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{isAttendantMode ? 'Staff Attendant Active' : 'Attendant Mode'}</span>
          </button>

          {/* QR code modal button for smartphone transfer */}
          <button
            onClick={() => setShowQrModal(true)}
            className="px-3 py-1 rounded-xl bg-purple-800 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Scan to continue on patient's own smartphone"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Continue on Smartphone</span>
          </button>

          {/* New Patient Reset Button */}
          <button
            onClick={onResetSession}
            className="px-3 py-1 rounded-xl bg-red-600/80 hover:bg-red-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Clear and reset for next patient"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Next Patient</span>
          </button>

          {/* Exit Kiosk Button */}
          <button
            onClick={onExitKiosk}
            className="p-1 rounded-lg text-purple-300 hover:text-white hover:bg-purple-800 cursor-pointer"
            title="Exit Kiosk"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inactivity Warning Countdown Modal */}
      {showInactivityWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 text-center shadow-2xl border-2 border-amber-400">
            <Clock className="w-12 h-12 text-amber-500 mx-auto mb-3 animate-spin" />
            <h3 className="font-extrabold text-lg text-slate-900">Are you still there?</h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              To protect patient privacy, this kiosk will reset for the next person in{' '}
              <strong className="text-amber-600 font-black text-sm">{inactivityTimer}s</strong>.
            </p>
            <button
              onClick={() => {
                setInactivityTimer(120);
                setShowInactivityWarning(false);
              }}
              className="w-full py-3 bg-teal-600 hover:bg-teal-700 text-white font-extrabold text-sm rounded-2xl shadow-md cursor-pointer"
            >
              Tap to Continue Consultation
            </button>
          </div>
        </div>
      )}

      {/* QR Code Smartphone Transfer Modal */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-center">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-800 flex items-center justify-center mx-auto mb-3">
              <Smartphone className="w-6 h-6" />
            </div>

            <h3 className="font-extrabold text-lg text-slate-900">
              Continue On Your Smartphone
            </h3>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Scan this QR code with any smartphone camera or WhatsApp scanner to complete intake from the waiting lounge.
            </p>

            {/* Real Camera-Scannable QR Code */}
            <div className="my-2 flex justify-center">
              <QRCodeDisplay
                value={typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}?ref=kiosk-transfer` : 'https://vritta.health'}
                size={180}
                showCopy={true}
              />
            </div>

            <p className="text-[11px] text-slate-400 mb-5 mt-2">
              Opens Vritta private intake instantly on any smartphone with zero app installation needed.
            </p>

            <button
              onClick={() => setShowQrModal(false)}
              className="py-2.5 px-6 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
};
