export function GalpalipiLogo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* left page */}
      <path d="M16 6 Q9.5 7.5 6 11 L6 26 Q9.5 23.5 16 22 Z" fill="#DC2626" />
      {/* right page */}
      <path d="M16 6 Q22.5 7.5 26 11 L26 26 Q22.5 23.5 16 22 Z" fill="#B91C1C" />
      {/* spine */}
      <path d="M16 6 L16 22" stroke="#991B1B" strokeWidth="1.2" strokeLinecap="round" />
      {/* eye */}
      <ellipse cx="16" cy="14" rx="6" ry="4" fill="white" />
      <circle cx="16" cy="14" r="2.5" fill="#1C0A0A" />
      <circle cx="17.4" cy="13" r="1" fill="white" />
    </svg>
  );
}
