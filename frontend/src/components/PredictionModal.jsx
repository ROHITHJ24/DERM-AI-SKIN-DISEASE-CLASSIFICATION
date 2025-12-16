import { Fragment, useMemo } from 'react'

export default function PredictionModal({ open, onClose, result, classes = [] }) {
  if (!open || !result) return null

  const { label, confidence, logits = [] } = result

  const risk = useMemo(() => {
    const c = confidence
    if (c >= 0.9) return { level: 'Critical', color: 'bg-red-500', text: 'text-red-600' }
    if (c >= 0.75) return { level: 'High', color: 'bg-orange-500', text: 'text-orange-600' }
    if (c >= 0.5) return { level: 'Moderate', color: 'bg-amber-500', text: 'text-amber-600' }
    if (c >= 0.25) return { level: 'Low', color: 'bg-lime-500', text: 'text-lime-600' }
    return { level: 'Very Low', color: 'bg-emerald-500', text: 'text-emerald-600' }
  }, [confidence])

  const maxProb = Math.max(...logits, 1)

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-slate-900 ring-1 ring-black/5 dark:ring-white/10 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="text-lg font-semibold">AI Diagnosis</div>
            <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
          </div>

          <div className="p-5 space-y-5">
            {/* Summary card */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500 dark:text-slate-400">Predicted condition</div>
                  <div className="text-2xl font-semibold mt-0.5">{label}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-500 dark:text-slate-400">Confidence</div>
                  <div className="text-2xl font-semibold">{(confidence * 100).toFixed(2)}%</div>
                </div>
              </div>
              <div className="mt-3">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Risk level</div>
                <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div className={`${risk.color} h-full`} style={{ width: `${Math.max(6, Math.min(100, Math.round(confidence * 100)))}%` }} />
                </div>
                <div className={`mt-1 text-sm font-medium ${risk.text}`}>{risk.level}</div>
              </div>
            </div>

            {/* Distribution chart */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-sm">
              <div className="font-medium mb-3">Class probabilities</div>
              <div className="space-y-2">
                {logits.map((p, i) => (
                  <div key={i} className="grid grid-cols-5 items-center gap-3">
                    <div className="col-span-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 truncate">{classes[i] || `Class ${i+1}`}</div>
                    <div className="col-span-3">
                      <div className="h-2 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className={`h-full ${i === logits.indexOf(Math.max(...logits)) ? 'bg-medical-mint' : 'bg-slate-400 dark:bg-slate-600'}`} style={{ width: `${Math.max(1, Math.round((p / (maxProb || 1)) * 100))}%` }} />
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{(p * 100).toFixed(2)}%</div>
                    </div>
                  </div>
                ))}
                {logits.length === 0 && (
                  <div className="text-sm text-slate-500">No probability breakdown available.</div>
                )}
              </div>
            </div>

            {/* Legend */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-white dark:bg-slate-900 shadow-sm">
              <div className="font-medium mb-2">Risk legend</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-sm">
                <LegendChip color="bg-emerald-500" label="Very Low" />
                <LegendChip color="bg-lime-500" label="Low" />
                <LegendChip color="bg-amber-500" label="Moderate" />
                <LegendChip color="bg-orange-500" label="High" />
                <LegendChip color="bg-red-500" label="Critical" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function LegendChip({ color, label }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`w-3 h-3 rounded ${color}`} />
      <span className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm">{label}</span>
    </div>
  )
}
