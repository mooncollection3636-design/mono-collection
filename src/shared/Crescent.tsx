// The crescent moon in the Moon Collection logo.
export function Crescent({ className = 'crescent' }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <path
        d="M20.5 14.6A8.9 8.9 0 0 1 9.4 3.5a8.9 8.9 0 1 0 11.1 11.1Z"
        fill="currentColor"
      />
    </svg>
  )
}
