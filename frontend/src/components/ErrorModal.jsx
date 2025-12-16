import React from 'react'

export default function ErrorModal({ open, message, onClose }) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="
        relative z-10 w-full max-w-md mx-4
        rounded-2xl bg-white dark:bg-slate-900
        shadow-2xl border border-slate-200 dark:border-slate-700
        p-5 md:p-6
        animate-[fadeIn_0.15s_ease-out]
      ">
        {/* Header */}
        <div className="flex items-start gap-3 mb-3">
          <div className="
            inline-flex h-9 w-9 items-center justify-center
            rounded-full bg-red-100 text-red-600
            dark:bg-red-500/15 dark:text-red-400
          ">
            {/* simple alert icon */}
            <span className="text-lg font-bold">!</span>
          </div>
          <div className="flex-1">
            <h2 className="text-base md:text-lg font-semibold text-slate-900 dark:text-slate-50">
              Something went wrong
            </h2>
            <p className="mt-1 text-xs md:text-sm text-slate-600 dark:text-slate-300">
              Please review the message below and try again.
            </p>
          </div>
          <button
            onClick={onClose}
            className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            aria-label="Close error dialog"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="mt-2 rounded-xl bg-red-50 dark:bg-red-500/10 px-3 py-2.5">
          <p className="text-sm text-red-700 dark:text-red-300">
            {message}
          </p>
        </div>

        {/* Footer */}
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="
              px-4 py-1.5 rounded-lg text-sm
              border border-slate-200 dark:border-slate-600
              text-slate-700 dark:text-slate-200
              bg-white dark:bg-slate-900
              hover:bg-slate-50 dark:hover:bg-slate-800
              transition-colors
            "
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  )
}