import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { Camera, Upload, Search, X, CheckCircle, AlertCircle, RefreshCw, QrCode, Sparkles } from 'lucide-react';
import { PatientCase } from '../types';
import { StorageService } from '../services/storage';

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPatientFound: (patient: PatientCase) => void;
  title?: string;
  subtitle?: string;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  isOpen,
  onClose,
  onPatientFound,
  title = 'Scan Patient QR Code',
  subtitle = 'Scan token from patient smartphone or paper slip to open consultation',
}) => {
  const [activeTab, setActiveTab] = useState<'camera' | 'upload' | 'manual'>('camera');
  const [isScanning, setIsScanning] = useState(false);
  const [scanStatus, setScanStatus] = useState<string>('Initializing camera...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [foundPatient, setFoundPatient] = useState<PatientCase | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  // Manual input state
  const [manualCode, setManualCode] = useState('');
  const [manualPin, setManualPin] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanIntervalRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setFoundPatient(null);
      setErrorMessage(null);
      return;
    }

    if (activeTab === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [isOpen, activeTab]);

  const startCamera = async () => {
    stopCamera();
    setErrorMessage(null);
    setScanStatus('Requesting camera access...');

    try {
      let stream: MediaStream;
      try {
        // Prefer environment (rear) camera on mobile
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        });
      } catch {
        // Fallback to any available video input
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setIsScanning(true);
        setScanStatus('Align QR code within the frame');
        startFrameScanLoop();
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      setIsScanning(false);
      setErrorMessage(
        'Could not access camera. Please allow camera permissions or upload a QR image / enter code manually.'
      );
    }
  };

  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsScanning(false);
  };

  const startFrameScanLoop = () => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

    scanIntervalRef.current = setInterval(() => {
      if (!videoRef.current || !canvasRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
        return;
      }

      const canvas = canvasRef.current;
      const video = videoRef.current;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height, {
        inversionAttempts: 'dontInvert',
      });

      if (code && code.data) {
        handleDecodedQRData(code.data);
      }
    }, 200);
  };

  // Parse QR string which could be a URL with query params or plain code
  const handleDecodedQRData = async (data: string) => {
    stopCamera();
    setIsSearching(true);
    setScanStatus(`Decoded: ${data.slice(0, 40)}...`);

    try {
      let code = '';
      let pin = '';
      let token = '';

      if (data.includes('?') || data.includes('=')) {
        try {
          const url = new URL(data.startsWith('http') ? data : `https://vritta.health/${data}`);
          code = url.searchParams.get('code') || '';
          pin = url.searchParams.get('pin') || '';
          token = url.searchParams.get('token') || url.searchParams.get('id') || '';
        } catch {
          // If URL parsing fails, extract via regex
          const codeMatch = data.match(/code=([a-zA-Z0-9]+)/i);
          const pinMatch = data.match(/pin=([a-zA-Z0-9]+)/i);
          const tokenMatch = data.match(/token=([a-zA-Z0-9\-]+)/i);
          if (codeMatch) code = codeMatch[1];
          if (pinMatch) pin = pinMatch[1];
          if (tokenMatch) token = tokenMatch[1];
        }
      } else {
        // Plain text token or patient code
        const trimmed = data.trim();
        if (/^\d{6}$/.test(trimmed)) {
          code = trimmed;
        } else {
          token = trimmed;
        }
      }

      let patient: PatientCase | undefined;

      if (code && pin) {
        patient = await StorageService.findPatientByCodeAndPinAsync(code, pin);
      } else if (code) {
        patient = StorageService.findPatientByCode(code);
      }

      if (!patient && (token || code)) {
        patient = await StorageService.findPatientByTokenAsync(token || code);
      }

      if (patient) {
        setFoundPatient(patient);
        setErrorMessage(null);
      } else {
        setErrorMessage(`Patient not found for scanned code (${code || token || data.slice(0, 20)}). Please verify.`);
      }
    } catch (err: any) {
      console.warn('QR parse error:', err);
      setErrorMessage(`Error reading QR code: ${err.message}`);
    } finally {
      setIsSearching(false);
    }
  };

  // Image file upload scanner
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, img.width, img.height);
        const code = jsQR(imgData.data, imgData.width, imgData.height);
        if (code && code.data) {
          handleDecodedQRData(code.data);
        } else {
          setErrorMessage('Could not find a valid QR code in the uploaded image. Please try another clear photo.');
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Manual code & pin lookup
  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;

    setIsSearching(true);
    setErrorMessage(null);

    try {
      let patient: PatientCase | undefined;
      if (manualPin.trim()) {
        patient = await StorageService.findPatientByCodeAndPinAsync(manualCode.trim(), manualPin.trim());
      } else {
        patient = await StorageService.findPatientByTokenAsync(manualCode.trim());
      }

      if (patient) {
        setFoundPatient(patient);
      } else {
        setErrorMessage(`No record found matching "${manualCode}". Please check token number or patient code.`);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Lookup failed');
    } finally {
      setIsSearching(false);
    }
  };

  const handleConfirmPatient = () => {
    if (foundPatient) {
      onPatientFound(foundPatient);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative flex flex-col max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 transition-colors"
          title="Close Scanner"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-slate-900 leading-tight">{title}</h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex bg-slate-100 p-1 rounded-2xl mb-4 text-xs font-bold text-slate-600">
          <button
            onClick={() => {
              setActiveTab('camera');
              setFoundPatient(null);
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'camera' ? 'bg-white text-teal-900 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Camera</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('upload');
              stopCamera();
              setFoundPatient(null);
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'upload' ? 'bg-white text-teal-900 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload Image</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('manual');
              stopCamera();
              setFoundPatient(null);
              setErrorMessage(null);
            }}
            className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'manual' ? 'bg-white text-teal-900 shadow-xs' : 'hover:text-slate-900'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Manual Code</span>
          </button>
        </div>

        {/* Success Found Patient Card */}
        {foundPatient ? (
          <div className="p-5 bg-emerald-50 rounded-2xl border-2 border-emerald-300 mb-4 animate-in zoom-in-95">
            <div className="flex items-center gap-2 text-emerald-800 mb-2">
              <CheckCircle className="w-5 h-5" />
              <span className="font-extrabold text-sm uppercase tracking-wide">Patient Record Found</span>
            </div>

            <div className="bg-white p-4 rounded-xl border border-emerald-200 space-y-1 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-base font-black text-slate-900">{foundPatient.demographics.name}</span>
                <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-teal-100 text-teal-800">
                  #{foundPatient.tokenNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {foundPatient.demographics.age}y • {foundPatient.demographics.gender} • Dept: {foundPatient.department}
              </p>
              <p className="text-xs text-slate-700 font-semibold line-clamp-1 mt-1">
                Complaint: {foundPatient.chiefComplaint?.summary || 'Intake recorded'}
              </p>
              <p className="text-[11px] text-slate-400">
                Code: {foundPatient.demographics.patientCode} • Registered: {new Date(foundPatient.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleConfirmPatient}
                className="flex-1 py-3 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-md transition-all cursor-pointer"
              >
                Open Patient Consultation Now
              </button>
              <button
                onClick={() => {
                  setFoundPatient(null);
                  if (activeTab === 'camera') startCamera();
                }}
                className="py-3 px-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs border border-slate-200 cursor-pointer"
              >
                Scan Another
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* TAB 1: CAMERA STREAM */}
            {activeTab === 'camera' && (
              <div className="space-y-3">
                <div className="relative aspect-square max-h-[300px] w-full bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border-2 border-slate-200">
                  <video
                    ref={videoRef}
                    className="w-full h-full object-cover"
                    muted
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Scanner overlay viewfinder */}
                  {isScanning && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                      <div className="w-56 h-56 border-2 border-teal-400 rounded-2xl relative shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
                        <div className="absolute inset-x-0 top-0 h-1 bg-teal-400 animate-pulse" />
                        <span className="absolute -top-6 inset-x-0 text-center text-[10px] font-bold text-teal-200 tracking-wider uppercase">
                          Scan Patient QR
                        </span>
                      </div>
                    </div>
                  )}

                  {!isScanning && (
                    <div className="p-4 text-center text-slate-400">
                      <Camera className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-xs">{scanStatus}</p>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 px-1">
                  <span>{scanStatus}</span>
                  <button
                    onClick={startCamera}
                    className="font-bold text-teal-700 flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Restart Camera</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: UPLOAD IMAGE */}
            {activeTab === 'upload' && (
              <div className="space-y-4">
                <label className="border-2 border-dashed border-teal-300 hover:border-teal-500 bg-teal-50/40 rounded-2xl p-8 text-center flex flex-col items-center justify-center cursor-pointer transition-colors group">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6" />
                  </div>
                  <h4 className="font-extrabold text-sm text-slate-900">Upload QR Code Photo / Screenshot</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-xs">
                    Select a photo of the patient's token screen or printed barcode slip
                  </p>
                </label>
              </div>
            )}

            {/* TAB 3: MANUAL INPUT */}
            {activeTab === 'manual' && (
              <form onSubmit={handleManualSearch} className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Token Number or 6-Digit Patient Code
                  </label>
                  <input
                    type="text"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="e.g. GEN-101 or 583920"
                    required
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Security PIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={manualPin}
                    onChange={(e) => setManualPin(e.target.value)}
                    placeholder="e.g. 4392"
                    maxLength={6}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSearching || !manualCode.trim()}
                  className="w-full py-3.5 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-300 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
                >
                  {isSearching ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{isSearching ? 'Searching Queue...' : 'Lookup Patient'}</span>
                </button>
              </form>
            )}
          </>
        )}

        {/* Error message */}
        {errorMessage && (
          <div className="p-3 bg-red-50 rounded-xl border border-red-200 flex items-start gap-2 text-xs text-red-700 mt-3 animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>ABDM & DPDP Compliant Verification</span>
          <button
            onClick={onClose}
            className="text-slate-600 hover:text-slate-900 font-bold"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
