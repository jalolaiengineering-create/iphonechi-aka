/** Shisha effekti ko'rinishi uchun orqa fondagi yumshoq rangli dog'lar. */
export function AppBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="blob -left-24 -top-28 h-80 w-80" style={{ background: 'var(--blob-1)' }} />
      <div className="blob blob-2 -right-28 top-[30%] h-96 w-96" style={{ background: 'var(--blob-2)' }} />
      <div className="blob blob-3 -bottom-32 left-[12%] h-80 w-80" style={{ background: 'var(--blob-3)' }} />
    </div>
  );
}
