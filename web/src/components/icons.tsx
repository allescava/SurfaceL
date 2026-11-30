import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const S = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Logo = (p: P) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" {...p}>
    <path d="M16 1.5l12.5 7.2v14.6L16 30.5 3.5 23.3V8.7z" fill="currentColor" />
    <path d="M11 21.5l7-10.5 3.2 2.1-7 10.5-4.2.9z" fill="#fff" />
  </svg>
);

export const WandIcon = (p: P) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
    <path {...S} strokeWidth={1.5} d="M3.5 20.5 14 10m-1.5-1.5 3 3M15 3.5l.5 1.5 1.5.5-1.5.5-.5 1.5-.5-1.5L13 5.5l1.5-.5zM19.5 9l.4 1.1 1.1.4-1.1.4-.4 1.1-.4-1.1-1.1-.4 1.1-.4zM8 3l.4 1.1 1.1.4-1.1.4L8 6l-.4-1.1-1.1-.4 1.1-.4zM20 16l.3.8.8.3-.8.3-.3.8-.3-.8-.8-.3.8-.3z" />
  </svg>
);

export const ChevronDown = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}><path {...S} strokeWidth={1.8} d="M6 9l6 6 6-6" /></svg>
);

export const SwapIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M4 8.5h15m0 0-3.5-3.5M19 8.5 15.5 12M20 15.5H5m0 0L8.5 12M5 15.5 8.5 19" />
  </svg>
);

export const CloseIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}><path {...S} strokeWidth={1.8} d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>
);

export const SearchIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <circle cx="11" cy="11" r="6.5" {...S} strokeWidth={1.8} />
    <path {...S} strokeWidth={1.8} d="M20 20l-4.2-4.2" />
  </svg>
);

export const SpeakerIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" />
    <path {...S} strokeWidth={1.6} d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" />
  </svg>
);

export const UndoIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M8.5 13.5 4 9l4.5-4.5" />
    <path {...S} strokeWidth={1.6} d="M4 9h11a5 5 0 0 1 0 10h-4" />
  </svg>
);

export const CopyIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2" {...S} strokeWidth={1.6} />
    <path {...S} strokeWidth={1.6} d="M15.5 5.5V5a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 5v8A1.5 1.5 0 0 0 6 14.5h.5" />
  </svg>
);

export const PanelIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <rect x="4" y="4" width="16" height="16" rx="2" {...S} strokeWidth={1.6} />
    <path {...S} strokeWidth={1.6} d="M9.5 4v16M13.5 9.5 16 12l-2.5 2.5" />
  </svg>
);

export const CorrectionsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M4.5 17.5 9.5 5l5 12.5M6.4 13h6.2" />
    <path {...S} strokeWidth={1.6} d="m14.5 18.5 1.8 1.8 3.2-3.6" />
  </svg>
);

export const StylesIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M8 5h10.5A1.5 1.5 0 0 1 20 6.5V8h-3.5M8 5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h7a1.5 1.5 0 0 0 1.5-1.5V6.5M8 5a2 2 0 0 1 2 2v1H6" />
    <path {...S} strokeWidth={1.6} d="M9.5 12h4M9.5 15h4" />
  </svg>
);

export const EyeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.6} d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
    <circle cx="12" cy="12" r="2.8" {...S} strokeWidth={1.6} />
  </svg>
);

export const QuotesIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.5} d="M10 6.5H6.5A1.5 1.5 0 0 0 5 8v3a1.5 1.5 0 0 0 1.5 1.5H10V9.5M10 6.5v7c0 2.3-1.3 3.8-3.5 4.5M19 6.5h-3.5A1.5 1.5 0 0 0 14 8v3a1.5 1.5 0 0 0 1.5 1.5H19V9.5M19 6.5v7c0 2.3-1.3 3.8-3.5 4.5" />
  </svg>
);

export const BookIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...p}>
    <path {...S} strokeWidth={1.5} d="M12 7c-1.6-1.4-4.2-2-8-2v13c3.8 0 6.4.6 8 2 1.6-1.4 4.2-2 8-2V5c-3.8 0-6.4.6-8 2zm0 0v13M6.5 9h3M6.5 12h3M14.5 9h3M14.5 12h3" />
  </svg>
);
