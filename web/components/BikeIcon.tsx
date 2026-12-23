export default function BikeIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 56 32" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="23" r="6.5" strokeWidth="3.6" />
        <circle cx="45" cy="23" r="6.5" strokeWidth="3.6" />
        <path d="m45 23-8-15-5-2M11 23l12-1" strokeWidth="2.6" />
        <path d="M8 28h18" strokeWidth="2" />
      </g>
      <path d="M4 12c6-2 11-1 16 1 3-4 9-6 15-4l4 6-5 3-2 7H20l-3-7C12 17 8 15 4 12Z" fill="currentColor" />
      <circle cx="42" cy="10" r="2.8" fill="currentColor" />
    </svg>
  );
}
