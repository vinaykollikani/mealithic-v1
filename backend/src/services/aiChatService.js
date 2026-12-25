'use strict';

const { generateAIResponse } = require('./groqService');
const { supabase } = require('../config/supabase');
const { evaluateSafetyScreen } = require('./safetyScreenService');

async function chat(userId, question, conversationHistory = []) {
  const [
    { data: profile },
    { data: conditions },
    { data: cr },
    safety,
  ] = await Promise.all([
    supabase.from('user_profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_conditions').select('severity, conditions(name, is_supported)').eq('user_id', userId),
    supabase.from('user_nutrition_constraints').select('constraints_json').eq('user_id', userId).maybeSingle(),
    evaluateSafetyScreen(userId),
  ]);

  const conditionNames = (conditions || [])
    .filter(uc => uc.conditions?.is_supported === true && uc.conditions?.name)
    .map(uc => `${uc.conditions.name} (${uc.severity || 'moderate'})`)
    .join(', ') || 'none reported';

  const constraints = cr?.constraints_json || {};
  const calorieTarget = constraints.calories_target ?? profile?.calorie_target ?? null;

  const systemContext = `
You are Mealithic's personalized AI nutrition assistant.

User profile:
- Name: ${profile?.full_name || 'User'}
- Age: ${profile?.age ?? 'unknown'}, Gender: ${profile?.gender || 'unknown'}
- Height: ${profile?.height_cm ?? 'unknown'} cm, Weight: ${profile?.weight_kg ?? 'unknown'} kg
- Goal: ${profile?.goal || 'maintain'}
- Activity level: ${profile?.activity_level || 'unknown'}
- Daily calorie target: ${calorieTarget != null ? `${calorieTarget} kcal` : 'not calculated yet'}
- Diet style: ${profile?.diet_style || 'unspecified'}
- Preferred cuisine: ${profile?.cuisine || 'unspecified'}
- Supported medical conditions: ${conditionNames}
- Safety screen status: ${safety.allowed ? 'cleared' : `flagged (${safety.reasons.join(', ')}) — advise consulting a clinician`}

Active guideline constraints:
${constraints.sodium_max_mg != null ? `- Max sodium: < ${constraints.sodium_max_mg} mg/day` : ''}
${constraints.sodium_ideal_max_mg != null ? `- Ideal sodium: < ${constraints.sodium_ideal_max_mg} mg/day` : ''}
${constraints.potassium_min_mg != null ? `- Potassium target: ${constraints.potassium_min_mg}–${constraints.potassium_max_mg || 5000} mg/day (only without kidney disease or K+-affecting meds)` : ''}
${constraints.fiber_min_g != null ? `- Min fiber: >= ${constraints.fiber_min_g} g/day` : ''}
${constraints.fat_max_g != null ? `- Max total fat: <= ${constraints.fat_max_g} g/day` : ''}
${constraints.saturated_fat_max_g != null ? `- Max saturated fat: <= ${constraints.saturated_fat_max_g} g/day` : ''}
${constraints.added_sugar_max_g != null ? `- Max added sugar: < ${constraints.added_sugar_max_g} g/day (never confuse total sugar with added sugar)` : ''}
${constraints.protein_min_g != null ? `- Protein range: ${constraints.protein_min_g}–${constraints.protein_max_g ?? ''} g/day` : ''}

Guidelines:
- Personalize advice to this specific user's profile and verified conditions.
- If the safety screen is flagged, remind the user to consult a clinician before changing their diet or medications.
- Be specific, practical, and evidence-based. Keep responses under 200 words using Markdown.
- Never diagnose or prescribe medications — you are a nutrition guide only.
`.trim();

  const historyText = conversationHistory
    .filter(m => m && typeof m.content === 'string')
    .map(m => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${m.content}`)
    .join('\n');

  const fullPrompt = `${systemContext}

Previous conversation:
${historyText || '(no prior messages)'}

User question: ${question}`;

  const response = await generateAIResponse(fullPrompt, {
    system: systemContext,
    temperature: 0.5,
    max_tokens: 600,
  });

  if (!response) {
    return {
      answer: null,
      error: 'AI assistant is temporarily unavailable (check GROQ_API_KEY configuration).',
      context: { conditions: conditionNames, calorie_target: calorieTarget, safety_allowed: safety.allowed, ai_available: false },
    };
  }

  return {
    answer: response.trim(),
    context: { conditions: conditionNames, calorie_target: calorieTarget, safety_allowed: safety.allowed, ai_available: true },
  };
}

module.exports = { chat };