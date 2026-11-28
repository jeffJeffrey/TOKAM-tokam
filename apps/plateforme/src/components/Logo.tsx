/** Le symbole TOKAM : la bulle du parent (indigo) et celle de l'enfant (safran). */
export function Logo({ titre = 'TOKAM', className }: { titre?: string | null; className?: string }) {
  return (
    <svg viewBox="0 0 128 104" className={className} role={titre ? 'img' : undefined} aria-hidden={titre ? undefined : true} aria-label={titre ?? undefined}>
      <path d="M23 6 H71 A17 17 0 0 1 88 23 V47 A17 17 0 0 1 71 64 H46 L26 84 L30 64 H23 A17 17 0 0 1 6 47 V23 A17 17 0 0 1 23 6 Z" fill="var(--logo-parent, #1F3A5F)" />
      <path d="M79 44 H107 A15 15 0 0 1 122 59 V71 A15 15 0 0 1 107 86 H104 L104 99 L92 86 H79 A15 15 0 0 1 64 71 V59 A15 15 0 0 1 79 44 Z" fill="#F2A516" stroke="var(--surface, #FDFCFA)" strokeWidth="7" strokeLinejoin="round" />
    </svg>
  );
}
