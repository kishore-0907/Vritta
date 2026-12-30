import React from 'react';

interface VrittaLogoProps {
  className?: string;
  size?: number;
}

export const VrittaLogo: React.FC<VrittaLogoProps> = ({ className = '', size = 40 }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      aria-label="Vritta Medical History Logo"
    >
      <defs>
        <linearGradient id="vrittaLogoTeal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#115E59" />
        </linearGradient>
      </defs>

      {/* Rounded-square teal (#0F766E) background */}
      <rect width="100" height="100" rx="22" fill="url(#vrittaLogoTeal)" />

      {/* Stylized medical-record page */}
      <path d="M26 22 H60 L72 34 V68 H26 Z" fill="#FFFFFF" fillOpacity="0.95" />
      {/* Corner fold on document */}
      <path d="M60 22 V34 H72" fill="#CCFBF1" fillOpacity="0.8" />

      {/* Clinical record text lines */}
      <rect x="33" y="32" width="22" height="3" rx="1.5" fill="#0F766E" />
      <rect x="33" y="40" width="32" height="3" rx="1.5" fill="#0F766E" opacity="0.6" />
      <rect x="33" y="48" width="28" height="3" rx="1.5" fill="#0F766E" opacity="0.6" />
      <rect x="33" y="56" width="30" height="3" rx="1.5" fill="#0F766E" opacity="0.6" />

      {/* Timeline line extending along the bottom with 3 milestone dots */}
      <line x1="20" y1="78" x2="80" y2="78" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <circle cx="30" cy="78" r="4.5" fill="#5EEAD4" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="50" cy="78" r="4.5" fill="#5EEAD4" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="70" cy="78" r="4.5" fill="#5EEAD4" stroke="#FFFFFF" strokeWidth="2" />

      {/* Speech bubble / voice microphone curve at top-right corner */}
      <path d="M66 16 C75 16 82 22 82 29 C82 34 78 38 72 40 L74 46 L67 42 C66.6 42 66.3 42 66 42 C57 42 50 36 50 29 C50 22 57 16 66 16 Z" fill="#5EEAD4" />
      <circle cx="62" cy="28" r="1.5" fill="#0F766E" />
      <circle cx="66" cy="28" r="1.5" fill="#0F766E" />
      <circle cx="70" cy="28" r="1.5" fill="#0F766E" />
    </svg>
  );
};
