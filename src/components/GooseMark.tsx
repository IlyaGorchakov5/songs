// The app mark, same geometry as public/icon.svg.
// «Мурашки» — гусиная кожа, отсюда и поющий гусь.
export default function GooseMark({ size = 30 }: { size?: number }) {
  return (
    <svg
      className="brand-goose"
      width={size}
      height={size}
      viewBox="0 0 512 512"
      role="img"
      aria-label="Мурашки"
    >
      <rect width="512" height="512" rx="132" fill="#C9F73E" />
      <path
        d="M212 524 C 208 444, 194 322, 226 272"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="82"
        strokeLinecap="round"
      />
      <circle cx="252" cy="212" r="70" fill="#FFFFFF" />
      <path d="M300 206 L 392 188 L 392 232 Z" fill="#14161B" />
      <path d="M296 188 L 404 158 L 400 184 L 302 206 Z" fill="#FF8A2B" />
      <path d="M300 224 L 400 238 L 404 264 L 298 232 Z" fill="#EF7115" />
      <circle cx="278" cy="192" r="11" fill="#14161B" />
      <g fill="#14161B">
        <circle cx="116" cy="168" r="14" />
        <circle cx="158" cy="120" r="9" />
        <circle cx="92" cy="226" r="7" />
      </g>
    </svg>
  )
}
