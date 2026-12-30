import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Download, QrCode as QrIcon, Sparkles, ExternalLink } from 'lucide-react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  title?: string;
  description?: string;
  showCopy?: boolean;
  className?: string;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  size = 200,
  title,
  description,
  showCopy = true,
  className = '',
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    if (!value) return;

    QRCode.toDataURL(value, {
      width: size * 2, // 2x for retina sharpness
      margin: 2,
      color: {
        dark: '#000000', // Pure black for 100% camera and scanner readability
        light: '#ffffff',
      },
      errorCorrectionLevel: 'M',
    })
      .then((url: string) => {
        if (isMounted) {
          setQrDataUrl(url);
          setError(null);
        }
      })
      .catch((err: Error) => {
        console.error('Failed to generate QR code:', err);
        if (isMounted) setError('Could not generate QR code');
      });

    return () => {
      isMounted = false;
    };
  }, [value, size]);

  const handleCopy = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `vritta-qr-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className={`flex flex-col items-center text-center ${className}`}>
      {title && (
        <h4 className="font-extrabold text-sm text-slate-900 flex items-center justify-center gap-1.5 mb-1">
          <QrIcon className="w-4 h-4 text-teal-700" />
          <span>{title}</span>
        </h4>
      )}
      {description && (
        <p className="text-xs text-slate-500 mb-3 max-w-xs">{description}</p>
      )}

      {/* QR Code Container */}
      <div
        className="bg-white p-3 rounded-2xl border-2 border-teal-200/80 shadow-md relative group inline-block"
        style={{ width: size + 24, height: size + 24 }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={title || 'Scannable QR Code'}
            className="w-full h-full object-contain rounded-xl"
            style={{ width: size, height: size }}
          />
        ) : error ? (
          <div className="w-full h-full flex items-center justify-center text-xs text-red-500 p-2">
            {error}
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 mt-2 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
        <Sparkles className="w-3 h-3 text-emerald-600" />
        <span>Scannable with any smartphone camera or WhatsApp</span>
      </div>

      {showCopy && (
        <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
          <button
            type="button"
            onClick={handleCopy}
            className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            title="Copy URL / Text"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy Link'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="py-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
            title="Download QR Image"
          >
            <Download className="w-3 h-3 text-slate-600" />
            <span>Save PNG</span>
          </button>

          {value.startsWith('http') && (
            <a
              href={value}
              target="_blank"
              rel="noopener noreferrer"
              className="py-1 px-2.5 bg-teal-50 hover:bg-teal-100 text-teal-800 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
              title="Test scan link in new tab"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Test Link</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
};
