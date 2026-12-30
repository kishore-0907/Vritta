import React from 'react';
import { ShieldAlert } from 'lucide-react';

interface SafetyBannerProps {
  compact?: boolean;
}

export const SafetyBanner: React.FC<SafetyBannerProps> = ({ compact = false }) => {
  return (
    <aside
      aria-label="Clinical Safety and Regulatory Disclaimer"
      className={`bg-amber-50/90 border-b border-amber-200 text-amber-900 px-4 ${
        compact ? 'py-1.5 text-xs' : 'py-2.5 text-xs md:text-sm'
      } flex items-center justify-center gap-2`}
    >
      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
      <span className="font-medium text-center">
        <strong>Clinical Safety Mandate:</strong> Vritta collects and organizes patient medical history only.
        The AI <strong className="underline decoration-amber-500">never diagnoses, prescribes, or suggests treatment</strong>.
        The doctor remains solely responsible for all clinical decisions.
      </span>
    </aside>
  );
};
