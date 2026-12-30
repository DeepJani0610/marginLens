const boxClass = 'mt-4 rounded-md bg-accent px-4 py-3 text-sm text-accent-foreground';

export function PriceNotice({ isMock, isStale }) {
  return (
    <>
      {isMock && <p className={boxClass}><strong>Sample prices.</strong> These are not real market prices.</p>}
      {isStale && <p role="status" className={boxClass}>Live prices can’t be reached. Using the last saved prices.</p>}
    </>
  );
}
