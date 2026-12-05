export function Palette({ active, tone }: { active: boolean; tone: string }) {
  return (
    <div
      className={`px-2 ${tone} bg-white`}
      style={{ color: '#fff' }}
    >
      <svg fill="#000">
        <path stroke="rgb(1, 2, 3)" />
        <stop stopColor="white" />
      </svg>
      <p style={{ color: 'red' }} />
      <p style={{ border: '1px solid #ccc' }} />
      <p style={{ color: active ? '#fff' : 'var(--accent)' }} />
      <p className="text-black" />
    </div>
  );
}
