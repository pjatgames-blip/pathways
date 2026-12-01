import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

/**
 * Event-driven global Toast emitter
 */
export const toast = (message, type = 'info', duration = 2600) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('podar-toast', {
      detail: {
        id: 'toast-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        message: String(message || ''),
        type,
        duration
      }
    }));
  }
};

toast.success = (message, duration = 2600) => toast(message, 'success', duration);
toast.error = (message, duration = 3200) => toast(message, 'error', duration);
toast.warning = (message, duration = 3000) => toast(message, 'warning', duration);
toast.info = (message, duration = 2600) => toast(message, 'info', duration);

export function smartToast(message, explicitType = null) {
  if (!message) return;
  if (typeof message === 'object' && message.message) {
    message = message.message;
  }
  const text = String(message).trim();
  if (!text) return;

  if (explicitType && ['success', 'error', 'warning', 'info'].includes(explicitType)) {
    return toast(text, explicitType);
  }

  const lower = text.toLowerCase();
  if (
    lower.includes('error') ||
    lower.includes('failed') ||
    lower.includes('could not') ||
    lower.includes('unable to') ||
    lower.includes('invalid') ||
    lower.includes('incorrect') ||
    lower.includes('denied') ||
    lower.includes('forbidden') ||
    lower.includes('unauthorized') ||
    lower.includes('not found') ||
    lower.includes('cannot')
  ) {
    return toast.error(text);
  }

  if (
    lower.includes('success') ||
    lower.includes('saved') ||
    lower.includes('updated') ||
    lower.includes('created') ||
    lower.includes('added') ||
    lower.includes('deleted') ||
    lower.includes('verified') ||
    lower.includes('welcome') ||
    lower.includes('exported') ||
    lower.includes('copied') ||
    lower.includes('approved') ||
    lower.includes('sent')
  ) {
    return toast.success(text);
  }

  if (lower.includes('warning') || lower.includes('caution') || lower.includes('required') || lower.includes('missing')) {
    return toast.warning(text);
  }

  return toast.info(text);
}

export function ToastContainer() {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  useEffect(() => {
    const timers = new Map();
    const handleToastEvent = (e) => {
      const toastItem = e.detail;
      if (!toastItem || !toastItem.message) return;

      setToasts((prev) => [...prev, toastItem].slice(-3));

      const timer = setTimeout(() => {
        timers.delete(toastItem.id);
        removeToast(toastItem.id);
      }, toastItem.duration || 2600);
      timers.set(toastItem.id, timer);
    };

    window.addEventListener('podar-toast', handleToastEvent);
    return () => {
      window.removeEventListener('podar-toast', handleToastEvent);
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, [removeToast]);

  if (toasts.length === 0) return null;

  return (
    <div className="podar-toast-container" aria-live="polite" role="region">
      {toasts.map((t) => {
        const isSuccess = t.type === 'success';
        const isError = t.type === 'error';
        const isWarning = t.type === 'warning';

        return (
          <div key={t.id} className={`podar-toast-item ${t.type}`} role="alert">
            <span className="podar-toast-icon">
              {isSuccess && <CheckCircle2 size={16} strokeWidth={2} color="#10b981" />}
              {isError && <AlertCircle size={16} strokeWidth={2} color="#dc2626" />}
              {isWarning && <AlertTriangle size={16} strokeWidth={2} color="#d97706" />}
              {!isSuccess && !isError && !isWarning && <Info size={16} strokeWidth={2} color="#2878b7" />}
            </span>
            <span className="podar-toast-msg">{t.message}</span>
            <button
              type="button"
              className="podar-toast-close"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
