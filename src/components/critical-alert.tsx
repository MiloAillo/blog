export default function CriticalAlert({
  open,
  title,
  message,
  onDismiss,
}: {
  open: boolean;
  title: string;
  message: string;
  onDismiss: () => void;
}) {
  if (!open) return null;
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="critical-alert-title"
      aria-describedby="critical-alert-message"
      className="fixed inset-0 z-50 flex items-center justify-center"
    >
      <div className="fixed inset-0 bg-black/20" onClick={onDismiss} />
      <div className="relative z-10 w-[min(90vw,380px)] rounded-xl border border-[#e28080] bg-[#fceeee] px-4 py-3 shadow-lg">
        <h3 id="critical-alert-title" className="text-base font-semibold text-[#8c1d1d]">
          {title}
        </h3>
        <p id="critical-alert-message" className="mt-2 text-sm text-[#5a1a1a]">
          {message}
        </p>
        <button
          type="button"
          onClick={onDismiss}
          className="mt-4 shrink-0 rounded-full border border-[#e28080] px-3 py-1 text-xs text-[#8c1d1d] hover:bg-[#f4d9d9]"
        >
          OK
        </button>
      </div>
    </div>
  );
}
