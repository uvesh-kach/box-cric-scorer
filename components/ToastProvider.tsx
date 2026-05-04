"use client"

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react"
import { X } from "lucide-react"

type ToastType = "error" | "success" | "info"

interface Toast {
  id: string
  message: string
  type: ToastType
  isLeaving?: boolean
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void
  errorToast: (message: string) => void
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return context
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isLeaving: true } : t))
    )
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 200) // matches toast-leave duration
  }, [])

  const addToast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).substring(2, 9)
    setToasts((prev) => [...prev, { id, message, type }])

    setTimeout(() => {
      removeToast(id)
    }, 5000)
  }, [removeToast])

  const errorToast = useCallback((message: string) => addToast(message, "error"), [addToast])
  const toast = useCallback((message: string, type?: ToastType) => addToast(message, type), [addToast])

  return (
    <ToastContext.Provider value={{ toast, errorToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center justify-between gap-4 rounded-lg px-4 py-3 shadow-lg backdrop-blur min-w-[300px] max-w-[400px] ${
              t.isLeaving ? "animate-toast-leave" : "animate-toast-enter"
            } ${
              t.type === "error"
                ? "bg-red-50 text-red-900 border border-red-200"
                : t.type === "success"
                ? "bg-green-50 text-green-900 border border-green-200"
                : "bg-white text-slate-900 border border-slate-200"
            }`}
          >
            <p className="text-sm font-medium">{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              className="text-slate-500 hover:text-slate-700 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
