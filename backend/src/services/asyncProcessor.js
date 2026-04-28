'use strict';

// FIXED: Lazy-load Bull so the server starts even without Redis.
// Bull is only instantiated when queueMealGeneration() is first called.

class AsyncMealProcessor {
  constructor() {
    this.mealQueue = null;
    this._initialized = false;
  }

  _init() {
    if (this._initialized) return;
    const REDIS_URL = process.env.REDIS_URL;
    if (!REDIS_URL) {
      console.warn('[AsyncMealProcessor] REDIS_URL not set — async queue disabled');
      this._initialized = true;
      return;
    }
    try {
      const Queue = require('bull'); // lazy require
      this.mealQueue = new Queue('meal-generation', { redis: REDIS_URL });

      this.mealQueue.on('completed', (job, result) => {
        console.log(`✓ Job ${job.id} completed`);
      });
      this.mealQueue.on('failed', (job, err) => {
        console.error(`✗ Job ${job.id} failed:`, err.message);
      });
    } catch (e) {
      console.warn('[AsyncMealProcessor] Bull unavailable:', e.message);
    }
    this._initialized = true;
  }

  async queueMealGeneration(userId, constraints) {
    this._init();
    if (!this.mealQueue) {
      // Synchronous fallback — run inline
      const { generateMealPlan } = require('./mealEngine');
      const result = await generateMealPlan(userId);
      return { job_id: 'sync', result };
    }
    const job = await this.mealQueue.add('generate-weekly', { userId, constraints }, {
      attempts: 3,
      backoff: { type: 'exponential', delay: 2000 },
    });
    return { job_id: job.id, message: 'Meal generation queued.' };
  }

  async getJobStatus(jobId) {
    this._init();
    if (!this.mealQueue) return { status: 'unavailable' };
    const job = await this.mealQueue.getJob(jobId);
    if (!job) return { status: 'not_found' };
    const state = await job.getState();
    return { id: job.id, status: state, result: state === 'completed' ? job.returnvalue : null };
  }
}

module.exports = { AsyncMealProcessor };