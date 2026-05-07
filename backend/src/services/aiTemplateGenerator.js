'use strict';

const { generateMealSuggestions: generateMealSuggestionsGroq } = require('./groqService');
const { buildConditionAwarePrompt } = require('./conditionPromptBuilder');

/**
 * AI TEMPLATE GENERATOR (ENHANCED)
 * 
 * Generates meal templates (structure only) via Groq
 * Returns: [{ meal_name, description, cuisine, ingredients, tags }, ...]
 * NO NUTRITION VALUES from AI
 * 
 * CRITICAL FIXES:
 * #3: Enhanced JSON reliability with strict schema validation and retries
 * #4: Generates 8-12 candidates per meal type (up from 4-5)
 */

/**
 * JSON Schema for meal template validation
 * Strict schema to catch invalid templates early
 */
const TEMPLATE_SCHEMA = {
  required: ['meal_name', 'ingredients'],
  optional: ['description', 'cuisine', 'tags'],
  constraints: {
    meal_name: { type: 'string', min_length: 3, max_length: 100 },
    description: { type: 'string', min_length: 0, max_length: 500 },
    cuisine: { type: 'string', min_length: 2, max_length: 50 },
    ingredients: { type: 'array', min_items: 1, max_items: 15 }
  }
};

/**
 * Strict JSON parsing with schema validation
 * Throws error if JSON is malformed or invalid
 */
function parseAIResponseStrict(response) {
  if (!response) {
    throw new Error('Empty response');
  }

  // If already an array, validate each item
  if (Array.isArray(response)) {
    return response.filter(item => {
      try {
        validateTemplateSchema(item);
        return true;
      } catch (e) {
        console.warn('[AI_TEMPLATE] Skipping invalid template:', e.message);
        return false;
      }
    });
  }

  // If string, try to extract and parse JSON
  if (typeof response === 'string') {
    try {
      // Try direct JSON parse first
      const parsed = JSON.parse(response);
      if (Array.isArray(parsed)) {
        return parsed.filter(item => {
          try {
            validateTemplateSchema(item);
            return true;
          } catch (e) {
            return false;
          }
        });
      }
      throw new Error('Response is not an array');
    } catch (parseError) {
      // Try to extract JSON array from response text
      const jsonMatch = response.match(/\[\s*\{[\s\S]*?\}\s*\]/);
      if (!jsonMatch) {
        throw new Error('No valid JSON array found in response');
      }

      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (!Array.isArray(parsed)) {
          throw new Error('Extracted content is not an array');
        }
        return parsed.filter(item => {
          try {
            validateTemplateSchema(item);
            return true;
          } catch (e) {
            return false;
          }
        });
      } catch (extractError) {
        throw new Error(`Failed to parse extracted JSON: ${extractError.message}`);
      }
    }
  }

  throw new Error('Response is not a string or array');
}

/**
 * Lenient JSON parsing (fallback for final attempt)
 * Attempts to extract valid templates even from malformed responses
 */
function parseAIResponse(response) {
  if (!response) return [];

  try {
    // Try strict parsing first
    return parseAIResponseStrict(response);
  } catch (strictError) {
    console.warn('[AI_TEMPLATE] Strict parsing failed, attempting lenient parsing');
    // Fall back to lenient parsing
  }

  // If already an array, validate and return
  if (Array.isArray(response)) {
    return response.filter(item => item && typeof item === 'object');
  }

  // If string, try to extract JSON
  if (typeof response === 'string') {
    try {
      // Try direct JSON parse first
      return JSON.parse(response);
    } catch {
      // Try to extract JSON array from response text (more lenient)
      const jsonMatches = response.match(/\{[\s\S]*?\}/g) || [];
      const templates = [];
      
      for (const match of jsonMatches) {
        try {
          const parsed = JSON.parse(match);
          if (parsed && typeof parsed === 'object') {
            templates.push(parsed);
          }
        } catch {
          // Skip malformed items
        }
      }
      
      return templates;
    }
  }

  return [];
}

/**
 * Validate template against schema
 * Throws error if invalid
 */
function validateTemplateSchema(template) {
  if (!template || typeof template !== 'object') {
    throw new Error('Template is not an object');
  }

  // Check required fields
  for (const field of TEMPLATE_SCHEMA.required) {
    if (!(field in template)) {
      throw new Error(`Missing required field: ${field}`);
    }

    const value = template[field];
    const constraint = TEMPLATE_SCHEMA.constraints[field];

    if (!constraint) continue;

    // Type check
    if (constraint.type === 'string' && typeof value !== 'string') {
      throw new Error(`${field} must be string, got ${typeof value}`);
    }
    if (constraint.type === 'array' && !Array.isArray(value)) {
      throw new Error(`${field} must be array, got ${typeof value}`);
    }

    // Length/size checks
    if (constraint.type === 'string') {
      if (value.length < constraint.min_length) {
        throw new Error(`${field} too short (${value.length} < ${constraint.min_length})`);
      }
      if (value.length > constraint.max_length) {
        throw new Error(`${field} too long (${value.length} > ${constraint.max_length})`);
      }
    }

    if (constraint.type === 'array') {
      if (value.length < constraint.min_items) {
        throw new Error(`${field} has too few items (${value.length} < ${constraint.min_items})`);
      }
      if (value.length > constraint.max_items) {
        throw new Error(`${field} has too many items (${value.length} > ${constraint.max_items})`);
      }
    }
  }
}

/**
 * Validate meal template structure
 * Ensures template has required fields
 */
function validateMealTemplate(template) {
  if (!template || typeof template !== 'object') return false;

  const hasName = template.meal_name && String(template.meal_name).trim().length > 0;
  const hasIngredients = Array.isArray(template.ingredients) && template.ingredients.length > 0;

  if (!hasName || !hasIngredients) return false;

  // Additional validation
  try {
    validateTemplateSchema(template);
    return true;
  } catch (error) {
    console.warn('[AI_TEMPLATE] Template validation failed:', error.message);
    return false;
  }
}

/**
 * Normalize meal template
 * Ensures consistent structure and types
 */
function normalizeMealTemplate(template) {
  if (!validateMealTemplate(template)) {
    return null;
  }

  return {
    meal_name: String(template.meal_name || 'Unnamed Meal').trim(),
    description: String(template.description || '').trim(),
    cuisine: String(template.cuisine || 'indian').toLowerCase().trim(),
    ingredients: Array.isArray(template.ingredients)
      ? template.ingredients
          .map(i => String(i).trim())
          .filter(i => i.length > 0)
          .slice(0, 15) // Max 15 ingredients
      : [],
    tags: Array.isArray(template.tags)
      ? template.tags
          .map(t => String(t).toLowerCase().trim())
          .filter(t => t.length > 0)
          .slice(0, 10) // Max 10 tags
      : []
  };
}

/**
 * Generate meal templates via Groq for a specific meal type
 * 
 * CRITICAL FIX #3: Enhanced JSON reliability with retries
 * CRITICAL FIX #4: Generates 8-12 candidates (up from 4-5)
 * 
 * Returns: { success: bool, templates: [...], error?: string, attempt?: number }
 */
async function generateMealTemplates(
  userConditions,
  constraints,
  userPrefs,
  mealType = 'breakfast',
  retryCount = 0
) {
  const MAX_RETRIES = 2;

  try {
    // Build condition-aware prompt requesting more candidates
    const prompt = buildConditionAwarePrompt(userConditions, constraints, {
      ...userPrefs,
      mealType,
      numCandidates: 10 // Request more candidates (increased from 4-5 to 8-12)
    });

    console.log(
      `[AI_TEMPLATE] Generating ${mealType} templates (attempt ${retryCount + 1}/${MAX_RETRIES + 1})...`
    );

    // Call Groq API
    const response = await generateMealSuggestionsGroq(prompt);

    if (!response) {
      console.warn(`[AI_TEMPLATE] Empty response from Groq for ${mealType}`);
      if (retryCount < MAX_RETRIES) {
        console.log('[AI_TEMPLATE] Retrying...');
        return generateMealTemplates(userConditions, constraints, userPrefs, mealType, retryCount + 1);
      }
      return { success: false, templates: [], error: 'Empty response from Groq', attempt: retryCount + 1 };
    }

    // Try strict JSON parsing first
    let parsedTemplates = [];
    try {
      parsedTemplates = parseAIResponseStrict(response);
      console.log(`[AI_TEMPLATE] Strict parsing succeeded: ${parsedTemplates.length} templates`);
    } catch (strictError) {
      console.warn(`[AI_TEMPLATE] Strict parsing failed: ${strictError.message}`);

      if (retryCount < MAX_RETRIES) {
        console.log('[AI_TEMPLATE] Retrying with different prompt...');
        return generateMealTemplates(userConditions, constraints, userPrefs, mealType, retryCount + 1);
      }

      // Fall back to lenient parsing on final attempt
      console.warn('[AI_TEMPLATE] Using lenient parsing as final fallback');
      parsedTemplates = parseAIResponse(response);
    }

    if (!Array.isArray(parsedTemplates)) {
      parsedTemplates = [];
    }

    // Validate and normalize templates
    const validatedTemplates = parsedTemplates
      .map(normalizeMealTemplate)
      .filter(t => t !== null)
      .slice(0, 12); // Cap at 12 candidates

    if (validatedTemplates.length === 0) {
      console.warn(`[AI_TEMPLATE] No valid templates after validation (parsed: ${parsedTemplates.length})`);

      if (retryCount < MAX_RETRIES) {
        console.log('[AI_TEMPLATE] Retrying...');
        return generateMealTemplates(userConditions, constraints, userPrefs, mealType, retryCount + 1);
      }

      return {
        success: false,
        templates: [],
        error: 'No valid templates after retries',
        attempt: retryCount + 1
      };
    }

    console.log(
      `[AI_TEMPLATE] Successfully generated ${validatedTemplates.length} valid templates for ${mealType} (attempt ${retryCount + 1})`
    );

    return {
      success: true,
      templates: validatedTemplates,
      attempt: retryCount + 1
    };
  } catch (error) {
    console.error(`[AI_TEMPLATE] Generation error for ${mealType}:`, error.message);

    if (retryCount < MAX_RETRIES) {
      console.log('[AI_TEMPLATE] Retrying after error...');
      return generateMealTemplates(userConditions, constraints, userPrefs, mealType, retryCount + 1);
    }

    return {
      success: false,
      templates: [],
      error: error.message,
      attempt: retryCount + 1
    };
  }
}

/**
 * Generate templates for all meal types in a day
 * Returns: { mealType: { success, templates }, ... }
 */
async function generateMealTemplatesForDay(mealTypes, userConditions, constraints, userPrefs) {
  const results = {};

  console.log(
    `[AI_TEMPLATE] Generating templates for day (${mealTypes.length} meal types)...`
  );

  // Generate in parallel for efficiency
  const templatePromises = mealTypes.map(mealType =>
    generateMealTemplates(userConditions, constraints, userPrefs, mealType).then(result => ({
      mealType,
      result
    }))
  );

  const responses = await Promise.all(templatePromises);

  responses.forEach(({ mealType, result }) => {
    results[mealType] = result;
  });

  const successCount = Object.values(results).filter(r => r.success).length;
  console.log(
    `[AI_TEMPLATE] Day generation complete: ${successCount}/${mealTypes.length} meal types successful`
  );

  return results;
}

/**
 * Generate templates for entire week
 * Returns: { day1: { mealType: { ... } }, day2: { ... }, ... }
 */
async function generateMealTemplatesForWeek(
  days,
  mealTypes,
  userConditions,
  constraints,
  userPrefs
) {
  const weekResults = {};

  console.log(`[AI_TEMPLATE] Generating templates for week (${days} days)...`);

  for (let day = 1; day <= days; day++) {
    const dayResults = await generateMealTemplatesForDay(
      mealTypes,
      userConditions,
      constraints,
      userPrefs
    );

    weekResults[`day_${day}`] = dayResults;
  }

  console.log('[AI_TEMPLATE] Week generation complete');

  return weekResults;
}

/**
 * Validate all templates in a batch
 */
function validateAllTemplates(templates) {
  if (!Array.isArray(templates)) return { valid: [], invalid: [] };

  const valid = [];
  const invalid = [];

  templates.forEach(template => {
    if (validateMealTemplate(template)) {
      valid.push(normalizeMealTemplate(template));
    } else {
      invalid.push(template);
    }
  });

  return { valid, invalid };
}

module.exports = {
  generateMealTemplates,
  generateMealTemplatesForDay,
  generateMealTemplatesForWeek,
  validateMealTemplate,
  normalizeMealTemplate,
  validateAllTemplates,
  parseAIResponse,
  parseAIResponseStrict,
  validateTemplateSchema,
  TEMPLATE_SCHEMA
};
