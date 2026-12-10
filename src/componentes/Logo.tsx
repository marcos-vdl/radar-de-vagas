export function Logo({ tamanho = 28 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="12" stroke="#5b8cff" strokeWidth="2" />
      <circle cx="14" cy="14" r="6.5" stroke="#5b8cff" strokeWidth="2" opacity=".6" />
      <path d="M14 14 23 6" stroke="#3ddc97" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="20" cy="9" r="2.2" fill="#3ddc97" />
    </svg>
  );
}
