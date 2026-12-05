/** Kovan logosu: sarı bal peteği (üç altıgen) ve yanında ad. */
export function KovanLogo({ size = 28 }: Readonly<{ size?: number }>) {
  return (
    <span className="kovan-logo">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <polygon points="10,3 15,6 15,12 10,15 5,12 5,6" fill="#f2b705" />
        <polygon points="21,3 26,6 26,12 21,15 16,12 16,6" fill="#f7c948" />
        <polygon points="15.5,13 20.5,16 20.5,22 15.5,25 10.5,22 10.5,16" fill="#e09f00" />
      </svg>
      <span className="kovan-logo__name">Kovan</span>
    </span>
  );
}
