"use client";

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-white/60">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-amber-400" />
      {label ? <span className="text-sm">{label}</span> : null}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="my-6 rounded-lg bg-red-500/10 p-4">
      <p className="text-sm text-red-200">{message}</p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-2 rounded-md bg-white/10 px-3 py-1 text-sm font-medium text-white/80 transition hover:bg-white/[0.16]"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
