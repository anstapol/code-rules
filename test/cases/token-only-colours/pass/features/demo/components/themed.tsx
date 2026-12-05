export function Themed({ tone }: { tone: string }) {
  return (
    <div
      className={`bg-card ${tone} text-card-foreground`}
      style={{ borderColor: 'transparent', color: 'var(--primary)' }}
    >
      <svg
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
      >
        <path
          d="M0 0h1"
          fill="url(#fade)"
        />
      </svg>
      <span title="Order #123">red</span>
    </div>
  );
}
