import { useEffect, useRef, useState } from 'react'

export default function CameraCapture({ open, onClose, onCapture }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let mounted = true
    async function start() {
      if (!open) return
      setErr('')
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
        if (!mounted) { stream.getTracks().forEach(t => t.stop()); return }
        streamRef.current = stream
        if (videoRef.current) videoRef.current.srcObject = stream
      } catch (e) {
        setErr('Camera not available or permission denied')
      }
    }
    start()
    return () => {
      mounted = false
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop())
        streamRef.current = null
      }
    }
  }, [open])

  const takePhoto = async () => {
    const video = videoRef.current
    if (!video) return
    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth || 640
    canvas.height = video.videoHeight || 480
    const ctx = canvas.getContext('2d')
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9))
    if (!blob) return
    const file = new File([blob], `scan_${Date.now()}.jpg`, { type: 'image/jpeg' })
    if (onCapture) onCapture(file)
    if (onClose) onClose()
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="absolute inset-0 grid place-items-center p-4">
        <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 ring-1 ring-black/5 dark:ring-white/10 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <div className="text-lg font-semibold">Scan with Camera</div>
            <button onClick={onClose} aria-label="Close" className="w-9 h-9 grid place-items-center rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
          </div>
          <div className="p-5 space-y-4">
            {err ? (
              <div className="text-sm text-red-600" role="alert">{err}</div>
            ) : (
              <div className="rounded-xl overflow-hidden bg-black">
                <video ref={videoRef} autoPlay playsInline className="w-full max-h-[60vh] object-contain" />
              </div>
            )}
            <div className="flex items-center justify-end gap-3">
              <button onClick={takePhoto} className="px-4 py-2 rounded-xl bg-medical-mint text-white hover:bg-emerald-600">Capture</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
