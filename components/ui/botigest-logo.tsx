'use client';

import * as React from 'react';

interface BotiGestIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
  className?: string;
  hasShadow?: boolean;
}

export function BotiGestIcon({
  size = 36,
  className = '',
  hasShadow = true,
  ...props
}: BotiGestIconProps) {
  const uid = React.useId().replace(/:/g, '');
  const bgId = `bgGrad-${uid}`;
  const specularId = `specularGlow-${uid}`;
  const depthId = `depthGlow-${uid}`;
  const crossId = `crossGrad-${uid}`;
  const shadowId = `softShadow-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      fill="none"
      className={`shrink-0 transition-transform duration-200 select-none ${className}`}
      {...props}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1A9CFF" />
          <stop offset="52%" stopColor="#0071E3" />
          <stop offset="100%" stopColor="#003D99" />
        </linearGradient>

        <radialGradient id={specularId} cx="24%" cy="16%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.05" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        <radialGradient id={depthId} cx="85%" cy="88%" r="55%">
          <stop offset="0%" stopColor="#00D4FF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#003D99" stopOpacity="0" />
        </radialGradient>

        <linearGradient id={crossId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#5EF29A" />
          <stop offset="100%" stopColor="#16C45B" />
        </linearGradient>

        {hasShadow && (
          <filter id={shadowId} x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#001B4D" floodOpacity="0.32" />
          </filter>
        )}
      </defs>

      {/* Base Apple-style Squircle */}
      <rect x="16" y="16" width="480" height="480" rx="116" fill={`url(#${bgId})`} />
      <rect x="16" y="16" width="480" height="480" rx="116" fill={`url(#${specularId})`} />
      <rect x="16" y="16" width="480" height="480" rx="116" fill={`url(#${depthId})`} />
      <rect
        x="18"
        y="18"
        width="476"
        height="476"
        rx="114"
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="4"
      />

      {/* Center Emblem: Sculpted Geometric 'B' + Pharmaceutical Cross */}
      <g filter={hasShadow ? `url(#${shadowId})` : undefined}>
        <path
          fill="#FFFFFF"
          fillRule="evenodd"
          d="M 146 120 H 246 C 296 120 324 148 324 186 C 324 218 304 241 278 248 C 316 256 348 282 348 322 C 348 364 316 392 260 392 H 146 C 130 392 118 380 118 364 V 148 C 118 132 130 120 146 120 Z M 182 166 H 234 C 254 166 266 178 266 195 C 266 212 254 224 234 224 H 182 Z M 182 274 H 252 C 276 274 290 288 290 309 C 290 330 276 344 252 344 H 182 Z"
        />

        {/* Pharmaceutical Cross (+) */}
        <rect x="350" y="109" width="28" height="74" rx="14" fill={`url(#${crossId})`} />
        <rect x="327" y="132" width="74" height="28" rx="14" fill={`url(#${crossId})`} />
        <rect x="354" y="113" width="20" height="10" rx="5" fill="#FFFFFF" opacity="0.32" />
      </g>
    </svg>
  );
}

interface BotiGestLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showBadge?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function BotiGestLogo({
  size = 'md',
  showBadge = true,
  showTagline = false,
  className = '',
}: BotiGestLogoProps) {
  const iconSize = size === 'sm' ? 28 : size === 'md' ? 38 : 46;
  const textSize = size === 'sm' ? 'text-sm' : size === 'md' ? 'text-[16px]' : 'text-xl';
  const badgeSize = size === 'sm' ? 'text-[9px] px-1.5' : 'text-[10px] px-2';

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div className="relative group">
        <BotiGestIcon
          size={iconSize}
          className="group-hover:scale-105 active:scale-95 transition-transform duration-200"
        />
      </div>

      <div className="flex flex-col justify-center min-w-0">
        <div className="flex items-center gap-2">
          <span
            className={`font-bold ${textSize} tracking-[-0.03em] text-[#f5f5f7] leading-none`}
          >
            Boti<span className="text-[#2997ff]">Gest</span>
          </span>

          {showBadge && (
            <span
              className={`font-semibold uppercase tracking-wider py-0.5 rounded-full bg-white/[0.08] text-[#a1a1a6] border border-white/[0.08] ${badgeSize}`}
            >
              Botica
            </span>
          )}
        </div>

        {showTagline && (
          <span className="text-[11px] text-[#86868b] tracking-normal mt-1 leading-tight">
            Control Sanitario & Gestión Operativa
          </span>
        )}
      </div>
    </div>
  );
}
