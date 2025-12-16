const BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

export async function predict(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE_URL}/predict`, { method: 'POST', body: form })
  if (!res.ok) {
    let detail = 'Request failed'
    try {
      const data = await res.json()
      detail = data.detail || JSON.stringify(data)
    } catch (error) {
      try { 
        detail = await res.text() 
      } catch (error) {}
    }
    throw new Error(detail)
  }
  return res.json()
}

export async function getClasses() {
  const res = await fetch(`${BASE_URL}/classes`)
  if (!res.ok) throw new Error('Failed to fetch classes')
  const data = await res.json()
  return data.classes || []
}

export async function chat(messages, model = 'gemini-1.5-flash') {
  try {
    const res = await fetch(`${BASE_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, model })
    })
    if (!res.ok) throw new Error('Chat request failed')
    return res.json()
  } catch (e) {
    const guidance = "As your dermatology assistant: I’m having trouble connecting to the server right now. General guidance: describe the concern’s location, duration, symptoms (itch/pain/bleeding), changes in size/shape/color, and any triggers or treatments tried. For itchy, dry rashes, moisturize and avoid irritants; for acne, consider benzoyl peroxide or adapalene; for suspected fungal rashes, keep the area dry and consider a topical antifungal. Seek in-person care urgently for rapidly changing or bleeding lesions, severe pain, fever, or widespread rash.";
    return { reply: guidance }
  }
}
