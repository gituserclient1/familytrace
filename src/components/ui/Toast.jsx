import { createContext, useContext, useState, useCallback } from 'react'

/**
 * Toast system — a minimal, dependency-free notification layer.
 *
 * Usage:
 *   1. Wrap the app in <ToastProvider>
 *   2. Call const { toast } = useToast() from any component
 *   3. toast('Saved!', 'success')   // variants: success | error | info
 *
 * Toasts auto-dismiss after 3.5 seconds.
 */

const ToastContext = createContext(null)

const VARIANT_CLASSES = {
  success: 'bg-emerald-600 text-white',
  error:   'bg-red-600    text-white',
  info:    'bg-indigo-600 text-white',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const toast = useCallback((message, variant = 'info') => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message, variant }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* Toast container — fixed bottom-centre, safe above mobile nav */}
      <div className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium shadow-lg
              transition-all duration-300 pointer-events-auto
              ${VARIANT_CLASSES[t.variant] ?? VARIANT_CLASSES.info}`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
