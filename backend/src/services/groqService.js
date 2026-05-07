'use strict';

/**
 * Groq AI Service - Centralized AI provider using Groq API
 * 
 * Uses OpenAI SDK with Groq's OpenAI-compatible endpoint
 * Model: llama-3.3-70b-versatile
 * 
 * Replaces: Google Gemini AI
 * 
 * Features:
 * - Retry logic with exponential backoff
 * - Rate limit detection and graceful degradation
 * - Fallback responses for all AI features
 * - Clean, structured logging
 */

const OpenAI = require('openai').default;

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const MAX_RETRIES = 2;

// Track AI disabled state (quota/rate limit)
let aiDisabledUntil = 0;

// Initialize Groq client
const client = GROQ_API_KEY
  ? new OpenAI({
      apiKey: GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    })
  : null;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isQuotaError(error) {
  const message = String(error?.message || '').toLowerCase();
  const status = error?.status || error?.response?.status;
  return (
    status === 429 ||
    status === 503 ||
    message.includes('quota') ||
    message.includes('rate limit') ||
    message.includes('overloaded')
  );
}

function extractJson(text) {
  if (!text) return null;
  try {
    const cleaned = String(text)
      .replace(/^```json\s*/i, '')
      .replace(/```\s*$/i, '')
      .trim();
    const match = cleaned.match(/\{[\s\S]*\}|\[[\s\S]*\]/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch (err) {
    return null;
  }
}

/**
 * Core Groq API call with retry logic
 * Handles quota limits, rate limits, and transient errors
 */
async function callGroqWithRetry(prompt, options = {}) {
  if (!client) {
    console.warn('[Groq] API key not configured - using fallback');
    return null;
  }

  if (Date.now() < aiDisabledUntil) {
    console.warn('[Groq] AI temporarily disabled due to rate limit');
    return null;
  }

  let lastError = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      console.log(`[Groq] Request started (attempt ${attempt + 1}/${MAX_RETRIES + 1})`);

      const response = await client.chat.completions.create({
        model: GROQ_MODEL,
        max_tokens: options.max_tokens || 1024,
        temperature: options.temperature || 0.7,
        messages: [
          {
            role: 'system',
            content: options.system || 'You are a helpful AI nutrition assistant.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      const text = response.choices[0]?.message?.content || '';
      console.log('[Groq] Success');
      return text;
    } catch (error) {
      lastError = error;

      // Handle quota/rate limit
      if (isQuotaError(error)) {
        aiDisabledUntil = Date.now() + 10 * 60 * 1000; // Disable for 10 minutes
        console.warn('[Groq] Rate limit/quota exceeded. Disabling AI until', new Date(aiDisabledUntil).toISOString());
        return null;
      }

      // Retry on transient errors
      if (attempt < MAX_RETRIES) {
        const delay = Math.min(4000, 500 * Math.pow(2, attempt));
        console.warn(`[Groq] Attempt ${attempt + 1} failed: ${error.message}. Retrying in ${delay}ms`);
        await sleep(delay);
      }
    }
  }

  console.warn('[Groq] Failed after retries:', lastError?.message);
  return null;
}

/**
 * Generate AI response for generic prompts
 * Used by chatbot and general AI features
 */
async function generateAIResponse(prompt, options = {}) {
  return await callGroqWithRetry(prompt, options);
}

/**
 * Generate recipe for a meal
 * Returns JSON with ingredients, steps, and health explanation
 */
async function generateRecipe(mealName, itemNames, constraints = {}) {
  const notes = [];
  if (constraints.carbs_max_g) notes.push(`max ${constraints.carbs_max_g}g carbs`);
  if (constraints.sodium_max_mg) notes.push(`max ${constraints.sodium_max_mg}mg sodium`);
  if (constraints.sugar_max_g) notes.push(`max ${constraints.sugar_max_g}g sugar`);
  if (constraints.fiber_min_g) notes.push(`at least ${constraints.fiber_min_g}g fiber`);

  const prompt = `
You are a medical nutrition expert. Create a practical recipe for this multi-item meal.

Meal: ${mealName}
Components: ${itemNames.join(', ')}
Nutritional constraints: ${notes.length > 0 ? notes.join(', ') : 'None'}

Respond ONLY with a valid JSON object — no markdown, no extra text:
{
  "ingredients": ["150g item with quantity", "..."],
  "steps": ["Step 1: detailed instruction", "..."],
  "health_explanation": "2-3 sentences: why this meal supports the user's nutritional needs"
}
`.trim();

  const response = await callGroqWithRetry(prompt, { max_tokens: 1500 });
  if (!response) {
    console.warn('[Groq] Recipe generation failed - using fallback');
    return {
      ingredients: ['Components as listed above'],
      steps: ['Follow standard cooking instructions for each component'],
      health_explanation: 'This meal provides balanced nutrition across key macronutrients and micronutrients.',
    };
  }

  const parsed = extractJson(response);
  if (!parsed) {
    console.warn('[Groq] Could not parse recipe JSON - using fallback');
    return {
      ingredients: ['Components as listed above'],
      steps: ['Follow standard cooking instructions for each component'],
      health_explanation: 'This meal provides balanced nutrition across key macronutrients and micronutrients.',
    };
  }

  return parsed;
}

/**
 * Generate meal insights for nutrition information
 */
async function generateInsight(mealName, itemNames, macros = {}) {
  const prompt = `
Write one short nutrition insight for this meal. No markdown. Keep under 500 characters.
Meal: ${mealName}
Items: ${itemNames.join(', ')}
Calories: ${macros.calories || 'N/A'}
Protein: ${macros.protein || 'N/A'}g, Carbs: ${macros.carbs || 'N/A'}g, Fat: ${macros.fat || 'N/A'}g
`.trim();

  const response = await callGroqWithRetry(prompt, { max_tokens: 200 });
  if (!response) {
    console.warn('[Groq] Insight generation failed - using fallback');
    return 'This meal provides a balanced combination of nutrients to support your nutritional goals.';
  }

  return response.trim().slice(0, 500);
}

/**
 * Generate meal suggestions based on dietary preferences
 */
async function generateMealSuggestions(profile = {}, constraints = {}, mealTypes = []) {
  const prompt = `
Create meal-planning suggestions as JSON only.
Diet style: ${profile.diet_style || 'no restriction'}
Cuisine: ${Array.isArray(profile.cuisine) ? profile.cuisine.join(', ') : profile.cuisine || 'Indian'}
Meal types: ${mealTypes.join(', ')}
Daily calorie target: ${constraints.calories_target || 2000}

Return this exact JSON shape (no markdown):
{
  "breakfast": ["food name", "food name"],
  "lunch": ["food name", "food name", "food name"],
  "dinner": ["food name", "food name", "food name"],
  "snack": ["food name"]
}
`.trim();

  const response = await callGroqWithRetry(prompt, { max_tokens: 500 });
  if (!response) {
    console.warn('[Groq] Meal suggestion generation failed - using fallback');
    return null;
  }

  return extractJson(response);
}

module.exports = {
  generateAIResponse,
  generateRecipe,
  generateInsight,
  generateMealSuggestions,
  callGroqWithRetry,
  extractJson,
};