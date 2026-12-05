// Logo NovaTask (Orbite) : même dessin que public/favicon.svg (icône de l'onglet).
export default function Logo({ size = 26 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill="#6D4AEF"/><ellipse cx="32" cy="32" rx="23" ry="9" fill="none" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="3" transform="rotate(-24 32 32)"/><circle cx="32" cy="32" r="10" fill="#FFFFFF"/><circle cx="51.5" cy="23.5" r="5" fill="#FF5A36"/>
    </svg>
  );
}
