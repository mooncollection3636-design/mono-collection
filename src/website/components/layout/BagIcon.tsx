type BagIconProps = {
  size?: number
}

// The shop's own bag icon: a soft tote drawn in the same fine line as the rest
// of the site, with a rust dot that echoes the rust crescent in the Moon Collection logo.
export function BagIcon({ size = 22 }: BagIconProps) {
  return (
    <svg
      aria-hidden="true"
      className="bag-icon"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {/* handle */}
      <path
        d="M8.6 9.4V7.2a3.4 3.4 0 0 1 6.8 0v2.2"
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="1.5"
      />
      {/* body: slightly flared, softly rounded at the base */}
      <path
        d="M5.4 8.6h13.2a.8.8 0 0 1 .8.86l-.86 9.6a2.2 2.2 0 0 1-2.19 2H7.65a2.2 2.2 0 0 1-2.19-2l-.86-9.6a.8.8 0 0 1 .8-.86Z"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.5"
      />
      {/* the rust accent from the logo */}
      <circle className="bag-icon-dot" cx="12" cy="15.2" r="1.35" />
    </svg>
  )
}
