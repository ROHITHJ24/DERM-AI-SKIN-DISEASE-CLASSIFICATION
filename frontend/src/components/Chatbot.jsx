import { useEffect, useRef, useState } from 'react'
import skinData from '../data/skinData.json'
import { useAuth } from '../context/AuthContext.jsx'

export default function Chatbot() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const listRef = useRef(null)

  useEffect(() => {
    listRef.current?.scrollTo(0, listRef.current.scrollHeight)
  }, [messages, open, loading])

  // 🔹 RULE-BASED RESPONSE FUNCTION WITH SPECIFIC ANSWERS
  const getBotReply = (text) => {
    const query = text.toLowerCase().trim()
    const userName = user?.displayName || 'there'

    // 1️⃣ GREETINGS
    const greetings = ['hi', 'hello', 'hey', 'good morning', 'good evening']
    if (greetings.some(g => query.includes(g))) {
      return `Hello ${userName} 👋
I can help you with general skin care information.
Ask me about acne, eczema, rosacea, pigmentation, dry skin, oily skin, warts, hives, and more.`
    }

    // 2️⃣ SEARCH CONDITION
    for (const condition of skinData.conditions) {
      const match =
        query.includes(condition.name.toLowerCase()) ||
        condition.aliases.some(a => query.includes(a.toLowerCase()))
      if (match) {
        // Determine user intent
        if (query.includes('cause') || query.includes('causes')) {
          return `${userName}, the possible causes of ${condition.name} are:\n- ${condition.causes.join('\n- ')}`
        }
        if (query.includes('symptom') || query.includes('signs')) {
          return `${userName}, common symptoms of ${condition.name} include:\n- ${condition.symptoms.join('\n- ')}`
        }
        if (query.includes('home') || query.includes('remedy') || query.includes('cure')) {
          return `${userName}, here are some home care tips for ${condition.name}:\n- ${condition.home_remedies.join('\n- ')}`
        }
        if (query.includes('prevent') || query.includes('prevention')) {
          return `${userName}, you can prevent ${condition.name} by:\n- ${condition.prevention_tips.join('\n- ')}`
        }
        if (query.includes('routine') || query.includes('daily care')) {
          return `${userName}, recommended daily routine for ${condition.name}:\nMorning:\n- ${condition.daily_care_routine.morning.join('\n- ')}\nNight:\n- ${condition.daily_care_routine.night.join('\n- ')}`
        }
        if (query.includes('ingredients')) {
          return `${userName}, helpful ingredients for ${condition.name}:\n- ${condition.ingredients_to_look_for.join(', ')}\nAvoid:\n- ${condition.ingredients_to_avoid.join(', ')}`
        }
        // Default concise info
        return `${userName}, ${condition.name} is ${condition.description}\nSymptoms: ${condition.symptoms.join(', ')}\nCauses: ${condition.causes.join(', ')}`
      }
    }

    // 3️⃣ FAQ MATCHING
    for (const condition of skinData.conditions) {
      for (const faq of condition.faqs) {
        if (query.includes(faq.question.toLowerCase())) {
          return `${userName}, ${faq.answer}`
        }
      }
    }

    // 4️⃣ GENERAL SKIN QUESTIONS
    for (const q of skinData.general_skin_questions) {
      if (query.includes(q.toLowerCase())) {
        return `${userName}, general advice:\n• Follow a simple routine\n• Use sunscreen daily\n• Stay hydrated\n• Be gentle with your skin\n• Manage stress\n• Sleep well\n\n${skinData.disclaimer}`
      }
    }

    // 5️⃣ EMERGENCY WARNINGS
    if (skinData.emergency_warnings.some(e => query.includes(e.toLowerCase()))) {
      return `🚨 ${userName}, your symptoms may require immediate medical attention. Contact a dermatologist immediately.`
    }

    // 6️⃣ FALLBACK
    const conditionNames = skinData.conditions.map(c => c.name).join(', ')
    return `${userName}, I can help you with these skin topics: ${conditionNames}.
Try asking about symptoms, causes, home care, prevention, daily routine, or ingredients.`
  }

  const send = () => {
    if (!input.trim()) return

    const me = { role: 'user', content: input.trim(), ts: Date.now() }
    setMessages(m => [...m, me])
    setInput('')
    setLoading(true)

    // Simulate bot thinking
    setTimeout(() => {
      const reply = getBotReply(input.trim())
      const bot = { role: 'assistant', content: reply, ts: Date.now() }
      setMessages(m => [...m, bot])
      setLoading(false)
    }, 800)
  }

  return (
    <>
      {/* Chatbot Button */}
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 rounded-full bg-medical-mint text-white w-14 h-14 shadow-lg hover:scale-105 transition-transform"
      >
        💬
      </button>

      {/* Overlay */}
      {open && <div className="fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} />}

      {/* Chat Window */}
      {open && (
        <div className="fixed z-50 bottom-6 right-6 w-[90vw] max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl overflow-hidden">

          {/* Header */}
          <div className="flex items-center justify-between px-4 h-12 border-b">
            <div className="font-semibold">Skin Care Chatbot</div>
            <button onClick={() => setOpen(false)}>✕</button>
          </div>

          {/* Messages */}
          <div ref={listRef} className="h-80 overflow-auto p-3 space-y-2">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-2 rounded-xl whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800'
                }`}>
                  {m.content}
                </div>
              </div>
            ))}

            {/* Loading animation */}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 max-w-[30%] p-2 rounded-xl animate-pulse">
                  <div className="flex space-x-1">
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-75"></span>
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-150"></span>
                    <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce delay-300"></span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-3 flex gap-2 border-t">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
              className="bg-slate-100 dark:bg-slate-800 flex-1 border rounded-xl px-3 py-2"
              placeholder="Ask about skin care..."
            />
            <button onClick={send} className="px-3 py-2 bg-blue-600 text-white rounded-xl">
              Send
            </button>
          </div>
        </div>
      )}
    </>
  )
}
