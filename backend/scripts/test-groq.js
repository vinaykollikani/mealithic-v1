'use strict';

require('dotenv').config();

const { callGroqWithRetry } = require('../src/services/groqService');

async function main() {
  const hasKey = Boolean(process.env.GROQ_API_KEY);
  console.log(`[GroqTest] GROQ_API_KEY present: ${hasKey}`);

  if (!hasKey) {
    process.exitCode = 1;
    return;
  }

  const response = await callGroqWithRetry(
    'Reply with exactly this JSON: {"ok":true,"provider":"groq"}',
    {
      max_tokens: 50,
      temperature: 0,
      system: 'You are a terse JSON-only health check responder.',
    }
  );

  console.log('[GroqTest] response:', response);

  if (!response) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[GroqTest] failed:', err.message);
  process.exitCode = 1;
});
