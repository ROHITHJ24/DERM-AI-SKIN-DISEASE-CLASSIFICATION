
import Chatbot from './Chatbot.jsx'

export default function ChatbotPage() {
  return (
    <div className="max-w-3xl">
      <Chatbot />
      <h2 className="text-2xl font-semibold mb-4">Clinical Assistant</h2>
      <p className="text-slate-600 dark:text-slate-300 mb-4">Ask questions about cases, differentials, or next steps. The floating button opens the chat anywhere.</p>
      <div className="rounded-2xl border bg-white dark:bg-slate-900 p-4 shadow-card">
        <div className="text-sm text-slate-500 mb-2">Quick access:</div>
        <div className="text-sm">Use the 💬 button at bottom-right to open the chat.</div>
      </div>
   
    </div>
  )
}
