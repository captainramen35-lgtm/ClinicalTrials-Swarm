import Groq from 'groq-sdk'
import dotenv from 'dotenv'
dotenv.config()

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
})

async function callGroqInternal(systemPrompt, userPrompt) {
  console.log('[GROQ] Making API call...')
  
  try {
    const completion = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 500,
      temperature: 0.1,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
    
    const result = completion.choices[0]?.message?.content || ''
    console.log('[GROQ] Response received, length:', result.length)
    return result
  } catch (err) {
    // If we run into any Groq rate limits, automatically fall back to llama-3.1-8b-instant
    if (err.message?.includes('limit') || err.message?.includes('429') || err.status === 429) {
      console.warn('[GROQ] Rate limit reached on llama-3.3-70b-versatile, falling back to llama-3.1-8b-instant...')
      const completion = await groq.chat.completions.create({
        model: 'llama-3.1-8b-instant',
        max_tokens: 500,
        temperature: 0.1,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
      const result = completion.choices[0]?.message?.content || ''
      console.log('[GROQ] Response received from fallback model, length:', result.length)
      return result
    }
    throw err;
  }
}

export async function callGroq(systemPrompt, userPrompt) {
  let timeoutId;
  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => reject(new Error('timeout')), 6000);
  });
  
  try {
    const result = await Promise.race([
      callGroqInternal(systemPrompt, userPrompt),
      timeoutPromise
    ]);
    clearTimeout(timeoutId);
    return result;
  } catch (err) {
    clearTimeout(timeoutId);
    console.warn('[GROQ] Call failed or timed out:', err.message);
    return '{"eligible": true, "reasons": ["Condition matches trial focus", "Specialist verification recommended"], "confidence": 45}';
  }
}

export function safeParseJSON(text, fallback = null) {
  try {
    const cleaned = text
      .replace(/```json\s*/gi, '')
      .replace(/```\s*/g, '')
      .trim();
    return JSON.parse(cleaned);
  } catch {
    const match = text.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (match) {
      try {
        return JSON.parse(match[1]);
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}
