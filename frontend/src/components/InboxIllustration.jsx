// Animated inbox tray: envelopes (New / In progress / Resolved colours) drop into it.
// Pure SVG + CSS animations (see .env / .pop / .tw in index.css). Decorative only.

const ENVELOPES = [
  { fill: '#FFFFFF', stroke: '#2563EB', delay: '0s' },
  { fill: '#FEF0C7', stroke: '#DC6803', delay: '1.5s' },
  { fill: '#DCFAE6', stroke: '#17B26A', delay: '3s' },
];

function LargeTray() {
  return (
    <svg aria-hidden="true" width="360" height="300" viewBox="0 0 360 300">
      <circle cx="180" cy="165" r="128" fill="#131C2E" />
      <circle className="tw" cx="70" cy="70" r="3" fill="#93C5FD" />
      <circle className="tw" cx="300" cy="90" r="4" fill="#93C5FD" style={{ animationDelay: '1s' }} />
      <circle className="tw" cx="285" cy="250" r="3" fill="#93C5FD" style={{ animationDelay: '2s' }} />
      <circle className="tw" cx="60" cy="220" r="2.5" fill="#93C5FD" style={{ animationDelay: '1.5s' }} />
      <rect x="100" y="178" width="160" height="22" rx="7" fill="#1E3A8A" />
      {ENVELOPES.map((e) => (
        <g key={e.delay} className="env" style={{ animationDelay: e.delay }}>
          <rect x="145" y="148" width="70" height="46" rx="7" fill={e.fill} />
          <path d="M147 152 L180 175 L213 152" fill="none" stroke={e.stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <path d="M84 196 h48 l10 18 h76 l10 -18 h48 v52 a14 14 0 0 1 -14 14 h-164 a14 14 0 0 1 -14 -14 z" fill="#2563EB" />
      <path d="M84 196 h48 l10 18 h76 l10 -18 h48" fill="none" stroke="#60A5FA" strokeWidth="3" strokeLinejoin="round" />
      <g className="pop">
        <circle cx="270" cy="190" r="17" fill="#17B26A" stroke="#0B1220" strokeWidth="4" />
        <path d="M262 190 l5 5 l10 -10" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

function SmallTray({ size }) {
  return (
    <svg aria-hidden="true" width={size} height={(size * 96) / 120} viewBox="0 0 120 96">
      <rect x="30" y="50" width="60" height="10" rx="4" fill="#1E3A8A" />
      {ENVELOPES.map((e) => (
        <g key={e.delay} className="env env-sm" style={{ animationDelay: e.delay }}>
          <rect x="42" y="30" width="36" height="24" rx="4" fill={e.fill} />
          <path d="M43 32 L60 44 L77 32" fill="none" stroke={e.stroke} strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
      <path d="M22 58 h22 l5 9 h22 l5 -9 h22 v24 a8 8 0 0 1 -8 8 h-60 a8 8 0 0 1 -8 -8 z" fill="#2563EB" />
    </svg>
  );
}

export default function InboxIllustration({ variant = 'large', size = 120 }) {
  return variant === 'large' ? <LargeTray /> : <SmallTray size={size} />;
}
