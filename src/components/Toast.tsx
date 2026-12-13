interface ToastProps {
  message: string;
}

export function Toast({ message }: ToastProps) {
  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-xs font-medium tracking-wide text-white shadow-2xl animate-fade-in">
      {message}
    </div>
  );
}
