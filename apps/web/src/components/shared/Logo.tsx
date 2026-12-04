export default function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="relative">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent-coral to-accent-blue flex items-center justify-center">
          <span className="text-white font-extrabold text-sm font-[var(--font-display)]">V</span>
        </div>
        <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-accent-coral rounded-full animate-pulse" />
      </div>
      <span className="text-xl font-bold tracking-tight font-[var(--font-display)]">
        VENU
      </span>
    </div>
  );
}
