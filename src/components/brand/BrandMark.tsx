import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'md', className = '' }) => {
  const dimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-14 h-14' : 'w-9 h-9';
  const uid = React.useId().replace(/:/g, '');

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${dimensions} shrink-0 ${className}`}
      aria-label="CTFL Study Mentor"
    >
      <defs>
        <linearGradient id={`facetTop-${uid}`} x1="12" y1="6" x2="52" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
        <linearGradient id={`facetSide-${uid}`} x1="12" y1="24" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`ribbon-${uid}`} x1="20" y1="22" x2="50" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
      </defs>

      {/* Architectural Chamfered Hexagon Base (No generic outer border box) */}
      <polygon
        points="32,4 56,18 56,46 32,60 8,46 8,18"
        fill={`url(#facetSide-${uid})`}
        stroke="rgba(56, 189, 248, 0.35)"
        strokeWidth="1.75"
      />

      {/* Upper Precision Prism Facet */}
      <polygon
        points="32,4 56,18 32,32 8,18"
        fill={`url(#facetTop-${uid})`}
        fillOpacity="0.22"
      />

      {/* Geometric Left Structural Pillar */}
      <path
        d="M17 23.5L32 15L47 23.5V31.5L32 23L17 31.5V23.5Z"
        fill={`url(#facetTop-${uid})`}
      />

      {/* Interlocking Precision Calibration / QA Verification Ribbon */}
      <path
        d="M17 35.5L28.5 46.5L47.5 27.5"
        stroke={`url(#ribbon-${uid})`}
        strokeWidth="5.2"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />

      {/* Crisp Corner Accent Node */}
      <polygon points="32,51 36,48.5 32,46 28,48.5" fill="#38BDF8" />
    </svg>
  );
};

export const BrandBannerSVG: React.FC<{ className?: string }> = ({ className = '' }) => {
  const chapters = [
    { x: 64, y: 84, code: '01', title: 'Fundamentos' },
    { x: 204, y: 84, code: '02', title: 'SDLC' },
    { x: 344, y: 84, code: '03', title: 'Estático' },
    { x: 64, y: 176, code: '04', title: 'Análise' },
    { x: 204, y: 176, code: '05', title: 'Gestão' },
    { x: 344, y: 176, code: '06', title: 'Ferramentas' },
  ];

  return (
    <svg
      viewBox="0 0 540 248"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full h-auto ${className}`}
      role="img"
      aria-label="Arquitetura de estudo ISTQB CTFL 4.0.1"
    >
      <rect
        x="1"
        y="1"
        width="538"
        height="246"
        rx="16"
        fill="#090D16"
        stroke="rgba(56, 189, 248, 0.2)"
        strokeWidth="1.5"
      />

      {/* Subtle architectural coordinate lines */}
      <g stroke="rgba(148, 163, 184, 0.05)" strokeWidth="1">
        <line x1="0" y1="62" x2="540" y2="62" />
        <line x1="0" y1="124" x2="540" y2="124" />
        <line x1="0" y1="186" x2="540" y2="186" />
        <line x1="135" y1="0" x2="135" y2="248" />
        <line x1="270" y1="0" x2="270" y2="248" />
        <line x1="405" y1="0" x2="405" y2="248" />
      </g>

      {/* Top Schematic Header */}
      <text
        x="28"
        y="34"
        fill="#94A3B8"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        fontWeight="700"
        letterSpacing="1.5"
      >
        ISTQB CTFL v4.0.1 · MATRIZ COGNITIVA K1–K3
      </text>
      <text
        x="512"
        y="34"
        textAnchor="end"
        fill="#38BDF8"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
        fontWeight="700"
      >
        22 LIÇÕES · 6 CAPÍTULOS
      </text>
      <line x1="28" y1="46" x2="512" y2="46" stroke="rgba(56, 189, 248, 0.15)" strokeWidth="1.5" />

      {/* Connecting workflow lines */}
      <path
        d="M172 104H204M312 104H344M452 104H478V150H36V196H64M172 196H204M312 196H344"
        stroke="rgba(56, 189, 248, 0.4)"
        strokeWidth="1.5"
        strokeDasharray="4 4"
      />

      {/* Chapter Nodes */}
      {chapters.map((ch, idx) => (
        <g key={ch.code}>
          <rect
            x={ch.x}
            y={ch.y}
            width="108"
            height="42"
            rx="8"
            fill={idx === 0 ? '#0F1E36' : '#0E1626'}
            stroke={idx === 0 ? 'rgba(56, 189, 248, 0.6)' : 'rgba(148, 163, 184, 0.22)'}
            strokeWidth="1.5"
          />
          <text
            x={ch.x + 12}
            y={ch.y + 16}
            fill={idx === 0 ? '#38BDF8' : '#64748B'}
            fontSize="9"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
            letterSpacing="0.5"
          >
            CAP {ch.code}
          </text>
          <text
            x={ch.x + 12}
            y={ch.y + 31}
            fill="#F8FAFC"
            fontSize="11.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
          >
            {ch.title}
          </text>
        </g>
      ))}

      {/* Footer Retention Metric Line */}
      <line x1="28" y1="224" x2="512" y2="224" stroke="rgba(148, 163, 184, 0.12)" />
      <text
        x="28"
        y="238"
        fill="#64748B"
        fontSize="9.5"
        fontFamily="JetBrains Mono, monospace"
      >
        PIPELINE: SYLLABUS RAG → LIÇÃO INTERATIVA → SM-2 FLASHCARDS → SIMULADO K1-K3
      </text>
    </svg>
  );
};
