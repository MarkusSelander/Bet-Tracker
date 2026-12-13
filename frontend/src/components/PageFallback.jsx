export default function PageFallback() {
  return (
    <div role="status" aria-busy="true" aria-label="Laster side" className="space-y-5">
      <div className="skeleton h-9 w-32 sm:h-11" />
      <div className="skeleton h-[min(56dvh,33.5rem)] rounded-xl" />
    </div>
  );
}
