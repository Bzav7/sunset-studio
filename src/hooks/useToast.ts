import { useCallback, useState } from 'react';

export function useToast(durationMs = 2400) {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback(
    (msg: string) => {
      setToastMessage(msg);
      setTimeout(() => {
        setToastMessage((prev) => (prev === msg ? null : prev));
      }, durationMs);
    },
    [durationMs]
  );

  return { toastMessage, showToast };
}
