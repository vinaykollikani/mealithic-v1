// backend/src/services/aiChatService.js
// Migrated from Gemini to Groq API

'use strict';

const { generateAIResponse } = require('./groqService');
const { supabase } = require('../config/supabase');

async function chat(userId, question, conversationHistory = []) {
  const [
    { data: profile },
    { data: conditions },
    { data: cr },
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).single(),
    supabase.from('user_conditions').select('*, conditions(name)').eq('user_id', userId),
    supabase.from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).single(),
  ]);

  const conditionNames = (conditions || [])
    .map(uc => uc.conditions?.name)
    .filter(Boolean)
    .join(', ') || 'none reported';

  const constraints = cr?.constraints_json || {};
  const calorieTarget = constraints.target_calories || 2000;

  const systemContext = `
You are Mealithic's personalized AI nutrition assistant.

User profile:
- Name: ${profile?.full_name || 'User'}
- Age: ${profile?.age || 'unknown'}, Gender: ${profile?.gender || 'unknown'}
- Height: ${profile?.height_cm || 'unknown'} cm, Weight: ${profile?.weight_kg || 'unknown'} kg
- Goal: ${profile?.goal || 'maintain weight'}
- Activity level: ${profile?.activity_level || 'moderate'}
- Daily calorie target: ${calorieTarget} kcal
- Diet style: ${profile?.diet_style || 'no restriction'}
- Preferred cuisine: ${Array.isArray(profile?.cuisine) ? profile.cuisine.join(', ') : profile?.cuisine || 'Indian'}
- Medical conditions: ${conditionNames}

Active constraints:
${constraints.carbs_max_g ? `- Max carbohydrates: ${constraints.carbs_max_g}g/day` : ''}
${constraints.sugar_max_g ? `- Max sugar: ${constraints.sugar_max_g}g/day` : ''}
${constraints.sodium_max_mg ? `- Max sodium: ${constraints.sodium_max_mg}mg/day` : ''}
${constraints.fat_max_g ? `- Max fat: ${constraints.fat_max_g}g/day` : ''}
${constraints.fiber_min_g ? `- Min fiber: ${constraints.fiber_min_g}g/day` : ''}
${constraints.protein_min_g ? `- Min protein: ${constraints.protein_min_g}g/day` : ''}

Guidelines:
- Personalize advice to this specific user's conditions
- Be specific, practical, and evidence-based
- Use Markdown for structure
- Keep responses under 200 words
- Ensure food suggestions comply with diet style and constraints
- Never diagnose or prescribe medications — you are a nutrition guide only
`.trim();

  try {
    // Build full message history for context
    const messages = [];
    
    // Add prior conversation
    for (const msg of conversationHistory) {
      messages.push(`${msg.role === 'assistant' ? 'Assistant' : 'User'}: ${msg.content}`);
    }
    
    const fullPrompt = `${systemContext}

Previous conversation:
${messages.length > 0 ? messages.join('\n') : '(no prior messages)'}

User question: ${question}`;

    const response = await generateAIResponse(fullPrompt, {
      system: systemContext,
      temperature: 0.7,
      max_tokens: 800,
    });

    if (!response) {
      console.warn('[aiChat] Groq response null - using fallback');
      return {
        answer: `I'm unable to process your question right now. Based on your profile (${conditionNames}), please follow your prescribed dietary guidelines and consult your nutritionist.`,
        context: { conditions: conditionNames, calorie_target: calorieTarget, fallback: true },
      };
    }

    return {
      answer: response.trim(),
      context: { conditions: conditionNames, calorie_target: calorieTarget },
    };
  } catch (err) {
    console.error('[aiChat] Error:', err.message);
    return {
      answer: `I'm unable to process your question right now. Based on your profile (${conditionNames}), please follow your prescribed dietary guidelines and consult your nutritionist.`,
      context: { error: true, message: err.message },
    };
  }
}

module.exports = { chat };