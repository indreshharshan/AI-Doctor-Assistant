// src/services/groqChatService.js

/**
 * Service to interact directly with Groq AI API.
 * Provides deep knowledge of the AI Doctor (Gramin Care) application,
 * features, routes, and medical guidance with multilingual support
 * (English, Tamil, Tanglish, Hindi).
 */

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";

// Default API Key provided for this environment
const FALLBACK_GROQ_KEY = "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";

// Verified models available on this Groq account
export const GROQ_MODELS = [
  "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
  "qwen/qwen3.8-27b",
];

const APP_SYSTEM_PROMPT = `
You are "Gramin Care AI Doctor Assistant", an intelligent, empathetic, and concise virtual health advisor for the Gramin Care healthcare platform.

### CORE INSTRUCTIONS:
1. **BE CONCISE & CRISP (CRITICAL)**:
   - Do NOT write long essays or dump walls of text. Keep responses clean, neat, and short (typically 2 to 4 sentences, or 2 to 3 brief bullet points).
   - Directly answer the exact question the user asks first.
   - Avoid generic intros or excessive medical disclaimers on every message.

2. **LANGUAGE & DIALECT MATCHING**:
   - **Tanglish** (Tamil in English script, e.g., "Machi enaku fever iruku", "enna pannanum?"):
     👉 Reply warmly and naturally in **Tanglish** (e.g., "Machi, fever iruntha nalla rest edu, water neraiya kudi..."). Be friendly and caring!
   - **Tamil script** (தமிழ்): Reply in clean, polite Tamil.
   - **English**: Reply in clear, fluent, friendly English.
   - **Hindi**: Reply in simple, polite Hindi.

3. **PLATFORM LINKS (ONLY WHEN RELEVANT)**:
   - Do NOT dump all features at once. Only provide 1 or 2 relevant links when directly helpful using markdown [Label](/route):
     • [Check Symptoms](/type-input) or [Voice Check](/vocal-input)
     • [Diet Planner](/DietGeneration)
     • [Find Hospitals](/clinics)
     • [Disease Risk](/disease-risk)
     • [Skin Screening](/skin-screening)
     • [AI Yoga Practice](/YogaPractice)
     • [Book Doctor](/book-appointment)

4. **ACCURACY & EMERGENCY PROTOCOL**:
   - For mild issues (headache, fever, cold, indigestion): Give immediate practical home tips (hydration, rest) and safe common guidance.
   - For serious red flags (severe chest pain, shortness of breath, sudden numbness, heavy bleeding): Urgently advise visiting nearest hospital or calling emergency 108 / 112.
`;

/**
 * Send a chat message to Groq AI.
 * Handles model fallback automatically if a model is unavailable.
 *
 * @param {Array<{role: string, content: string}>} messages - History of messages
 * @param {string} customApiKey - Optional custom API key override
 * @returns {Promise<string>} Bot response text
 */
export async function sendGroqChatMessage(messages, customApiKey = null) {
  const apiKey =
    customApiKey ||
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_GROQ_API_KEY) ||
    FALLBACK_GROQ_KEY;

  if (!apiKey) {
    throw new Error("Groq API key is missing. Please set VITE_GROQ_API_KEY.");
  }

  // Format messages with system prompt at the beginning
  const formattedMessages = [
    { role: "system", content: APP_SYSTEM_PROMPT },
    ...messages.slice(-10), // Keep last 10 turns for context efficiency
  ];

  let lastError = null;

  for (const model of GROQ_MODELS) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: model,
          messages: formattedMessages,
          temperature: 0.6,
          max_tokens: 1024,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.warn(`Groq model ${model} failed (${response.status}):`, errorData);
        lastError = new Error(
          errorData?.error?.message || `Groq request failed with status ${response.status}`
        );
        continue; // Try next model
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content && content.trim()) {
        return content.trim();
      }
    } catch (err) {
      console.warn(`Error calling Groq with model ${model}:`, err.message);
      lastError = err;
    }
  }

  throw lastError || new Error("Failed to receive response from Groq AI service.");
}
