import React, { useState } from 'react';
import { GraduationCap } from 'lucide-react';

export const KAUSHALYA_LOGO_URL = 'https://res.cloudinary.com/dr59elrhw/image/upload/v1794634835/kessknblaoupdmy9wqgv.png';
export const KAUSHALYA_BRAND_EMBLEM = '/brand/kaushalya-emblem.png';
export const KAUSHALYA_BRAND_BADGE = '/brand/kaushalya-badge.png';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
  inverseText?: boolean; // For dark backgrounds like footer
  variant?: 'badge' | 'emblem';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showTagline = true,
  className = '',
  onClick,
  inverseText = false,
  variant = 'badge',
}) => {
  const [imgError, setImgError] = useState(false);

  const dimensions = {
    sm: {
      box: 'w-10 h-10 sm:w-11 sm:h-11',
      name: 'text-base sm:text-lg',
      tagline: 'text-[7.5px] sm:text-[8px] tracking-[0.14em]',
      gap: 'gap-2.5',
    },
    md: {
      box: 'w-12 h-12 sm:w-13 sm:h-13',
      name: 'text-xl sm:text-2xl',
      tagline: 'text-[8.5px] sm:text-[9.5px] tracking-[0.16em]',
      gap: 'gap-3',
    },
    lg: {
      box: 'w-15 h-15 sm:w-16 sm:h-16',
      name: 'text-2xl sm:text-3xl',
      tagline: 'text-[10px] sm:text-[11px] tracking-[0.18em]',
      gap: 'gap-3.5',
    },
    xl: {
      box: 'w-20 h-20 sm:w-24 sm:h-24',
      name: 'text-4xl sm:text-5xl',
      tagline: 'text-[12px] sm:text-[14px] tracking-[0.2em]',
      gap: 'gap-4',
    },
  }[size];

  const logoSrc = variant === 'emblem' ? KAUSHALYA_BRAND_EMBLEM : KAUSHALYA_BRAND_BADGE;

  const content = (
    <div className={`flex items-center ${dimensions.gap} shrink-0 select-none ${className}`}>
      {/* 3D Kaushalya Emblem Icon / Badge */}
      <div
        className={`${dimensions.box} shrink-0 transition-transform duration-200 group-hover:scale-105 flex items-center justify-center`}
      >
        {!imgError ? (
          <img
            src={logoSrc}
            alt="Kaushalya Brand Mark"
            className={`w-full h-full object-contain pointer-events-none select-none ${
              inverseText
                ? 'drop-shadow-[2px_2px_0px_#F4511E]'
                : 'drop-shadow-[2px_2px_0px_#101D32]'
            }`}
            loading="eager"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="w-full h-full bg-[#F4511E] rounded-xl border-2 border-[#101D32] shadow-[2px_2px_0px_0px_#101D32] flex items-center justify-center text-white">
            <GraduationCap className="w-6 h-6 text-white stroke-[2.2]" />
          </div>
        )}
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col justify-center text-left shrink-0">
        <span
          className={`font-heading font-extrabold ${dimensions.name} tracking-tight leading-none whitespace-nowrap ${
            inverseText ? 'text-white' : 'text-[#101D32]'
          }`}
        >
          Kaushalya
        </span>
        {showTagline && (
          <span
            className={`font-sans font-bold uppercase leading-none mt-1 sm:mt-1.5 ${dimensions.tagline} whitespace-nowrap ${
              inverseText ? 'text-[#FFD6B0]' : 'text-[#F4511E]'
            }`}
          >
            LEARN. BUILD. GROW.
          </span>
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="flex items-center text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4511E] rounded-xl group transition-transform active:scale-95 cursor-pointer shrink-0"
        aria-label="Kaushalya Brand Home"
      >
        {content}
      </button>
    );
  }

  return content;
};
