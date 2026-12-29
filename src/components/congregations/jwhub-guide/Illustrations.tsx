type ExtractProps = { fileLabel: string; actionLabel: string };
type DeveloperProps = { label: string };
type LoadProps = { buttonLabel: string; folderLabel: string };

const svgText = { fontFamily: "system-ui, sans-serif" } as const;

export function ExtractIllustration({ fileLabel, actionLabel }: ExtractProps) {
  return (
    <svg viewBox="0 0 640 260" className="h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="8" y="8" width="624" height="244" rx="24" fill="currentColor" opacity="0.04" />
      <rect x="70" y="48" width="120" height="140" rx="20" fill="currentColor" opacity="0.1" />
      <path d="M130 48h60l30 30v110H130z" fill="currentColor" opacity="0.14" />
      <path d="M190 48v30h30" fill="none" stroke="currentColor" strokeWidth="5" opacity="0.35" />
      <text x="175" y="135" textAnchor="middle" fontSize="30" fontWeight="700" fill="currentColor" opacity="0.65" {...svgText}>ZIP</text>
      <path d="M245 118h85" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity="0.35" />
      <path d="m308 96 26 22-26 22" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" opacity="0.35" />
      <rect x="370" y="48" width="220" height="140" rx="20" fill="currentColor" opacity="0.08" />
      <path d="M400 82h70l16 18h76v60H400z" fill="currentColor" opacity="0.16" />
      <text x="130" y="222" textAnchor="middle" fontSize="20" fill="currentColor" opacity="0.75" {...svgText}>{fileLabel}</text>
      <text x="480" y="222" textAnchor="middle" fontSize="20" fill="currentColor" opacity="0.75" {...svgText}>{actionLabel}</text>
    </svg>
  );
}

export function DeveloperModeIllustration({ label }: DeveloperProps) {
  return (
    <svg viewBox="0 0 640 250" className="h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="18" y="20" width="604" height="210" rx="22" fill="currentColor" opacity="0.06" />
      <path d="M18 70h604" stroke="currentColor" strokeWidth="4" opacity="0.12" />
      <circle cx="48" cy="45" r="8" fill="currentColor" opacity="0.25" />
      <circle cx="72" cy="45" r="8" fill="currentColor" opacity="0.18" />
      <circle cx="96" cy="45" r="8" fill="currentColor" opacity="0.12" />
      <text x="44" y="132" fontSize="22" fontWeight="600" fill="currentColor" opacity="0.75" {...svgText}>{label}</text>
      <rect x="438" y="96" width="126" height="58" rx="29" fill="currentColor" opacity="0.2" />
      <circle cx="535" cy="125" r="22" fill="currentColor" opacity="0.7" />
      <path d="M44 174h330" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity="0.1" />
      <path d="M44 196h250" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity="0.08" />
    </svg>
  );
}

export function LoadUnpackedIllustration({ buttonLabel, folderLabel }: LoadProps) {
  return (
    <svg viewBox="0 0 640 270" className="h-auto w-full" aria-hidden="true" focusable="false">
      <rect x="18" y="16" width="604" height="238" rx="22" fill="currentColor" opacity="0.06" />
      <path d="M18 62h604" stroke="currentColor" strokeWidth="4" opacity="0.12" />
      <rect x="44" y="88" width="310" height="62" rx="16" fill="currentColor" opacity="0.14" />
      <text x="199" y="127" textAnchor="middle" fontSize="20" fontWeight="600" fill="currentColor" opacity="0.75" {...svgText}>{buttonLabel}</text>
      <path d="M404 92h70l18 20h92v76H404z" fill="currentColor" opacity="0.16" />
      <path d="M404 92h70l18 20" fill="none" stroke="currentColor" strokeWidth="5" opacity="0.3" />
      <text x="494" y="218" textAnchor="middle" fontSize="20" fill="currentColor" opacity="0.75" {...svgText}>{folderLabel}</text>
      <path d="M199 198v28" stroke="currentColor" strokeWidth="7" strokeLinecap="round" opacity="0.3" />
      <path d="m181 212 18 18 18-18" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity="0.3" />
    </svg>
  );
}
