'use strict';

/**
 * Safe Service Wrapper
 * 
 * Provides safe, non-blocking wrappers for external services:
 * - ML Service (scoring, recommendations)
 * - AI Service (insights, recipe generation)
 * 
 * Key patterns:
 * - Always has timeout
 * - Always has fallback
 * - Never blocks main flow
 * - Logs failures but doesn't crash
 */

const axios = require('axios');

/**
 * Safe ML Score Call
 * Returns fallback if ML unavailable
 */
async function scoreMealSafe(meal) {
  if (!meal) return 0.5;
  
  const ML_URL = process.env.ML_URL || 'http://localhost:8000/score';
  const TIMEOUT_MS = 3000; // 3 second timeout
  
  try {
    const res = await axios.post(ML_URL, meal, {
      timeout: TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    
    const score = parseFloat(res.data?.score || 0.5);
    return Math.max(0, Math.min(1, score)); // Clamp 0-1
  } catch (err) {
    console.warn('[safeServiceWrapper] ML score failed:', err.message);
    return 0.5; // Neutral fallback score
  }
}

/**
 * Safe Batch ML Scoring
 * Scores multiple meals with timeout
 */
async function scoreMealsBatchSafe(meals) {
  if (!Array.isArray(meals)) return [];
  
  const ML_URL = process.env.ML_URL || 'http://localhost:8000/score-batch';
  const TIMEOUT_MS = 5000; // 5 second timeout for batch
  
  try {
    const res = await axios.post(ML_URL, { meals }, {
      timeout: TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    
    return (res.data?.scores || []).map(s => Math.max(0, Math.min(1, parseFloat(s) || 0.5)));
  } catch (err) {
    console.warn('[safeServiceWrapper] ML batch score failed:', err.message);
    // Return neutral scores for all
    return meals.map(() => 0.5);
  }
}

/**
 * Safe AI Insight Generation
 * Generates insights but doesn't block if AI fails
 */
async function generateInsightsSafe(plan, userId) {
  const AI_URL = process.env.AI_URL || 'http://localhost:8001/insights';
  const TIMEOUT_MS = 5000; // 5 second timeout
  
  try {
    const res = await axios.post(AI_URL, { plan, userId }, {
      timeout: TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    
    return res.data?.insights || null;
  } catch (err) {
    console.warn('[safeServiceWrapper] AI insights generation failed:', err.message);
    return null; // No insights, but system continues
  }
}

/**
 * Safe AI Recipe Generation
 * Generates recipe or returns fallback
 */
async function generateRecipeSafe(meal) {
  if (!meal) return null;
  
  const AI_URL = process.env.AI_URL || 'http://localhost:8001/recipe';
  const TIMEOUT_MS = 5000; // 5 second timeout
  
  try {
    const res = await axios.post(AI_URL, { meal }, {
      timeout: TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' }
    });
    
    return res.data?.recipe || null;
  } catch (err) {
    console.warn('[safeServiceWrapper] AI recipe generation failed:', err.message);
    return null; // No recipe generated, but system continues
  }
}

/**
 * Generic Safe Call Wrapper
 * Executes any async function with timeout and fallback
 */
async function safeCall(fn, fallback = null, timeoutMs = 5000) {
  if (typeof fn !== 'function') {
    console.warn('[safeServiceWrapper] Invalid function provided');
    return fallback;
  }
  
  try {
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), timeoutMs)
    );
    
    return await Promise.race([fn(), timeoutPromise]);
  } catch (err) {
    console.warn('[safeServiceWrapper] Safe call failed:', err.message);
    return fallback;
  }
}

/**
 * Fire-and-Forget Pattern
 * Executes task without blocking, logs errors but doesn't fail
 */
function fireAndForget(asyncFn, label = 'async task') {
  if (typeof asyncFn !== 'function') {
    console.warn('[safeServiceWrapper] Invalid async function for fireAndForget');
    return;
  }
  
  asyncFn()
    .catch(err => {
      console.warn(`[safeServiceWrapper] ${label} failed (non-blocking):`, err.message);
    });
}

module.exports = {
  scoreMealSafe,
  scoreMealsBatchSafe,
  generateInsightsSafe,
  generateRecipeSafe,
  safeCall,
  fireAndForget,
};
