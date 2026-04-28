// backend/src/utils/cache.js

const { supabase } = require('../config/supabase');
const NodeCache = require('node-cache');

class CacheManager {
    constructor() {
        // In-memory cache (for single-server)
        this.memoryCache = new NodeCache({ 
            stdTTL: 3600, // 1 hour
            checkperiod: 600 // Cleanup every 10 minutes
        });
        
        // Database cache (for multi-server)
        this.dbCacheEnabled = true;
    }
    
    async get(key) {
        // Try memory first
        const memoryResult = this.memoryCache.get(key);
        if (memoryResult) {
            console.log(`✓ Cache HIT (memory): ${key}`);
            return memoryResult;
        }
        
        // Try database cache
        if (this.dbCacheEnabled) {
            const dbResult = await this.getFromDatabase(key);
            if (dbResult) {
                console.log(`✓ Cache HIT (database): ${key}`);
                // Populate memory cache
                this.memoryCache.set(key, dbResult);
                return dbResult;
            }
        }
        
        console.log(`✗ Cache MISS: ${key}`);
        return null;
    }
    
    async set(key, value, ttl = 3600) {
        // Set in memory
        this.memoryCache.set(key, value, ttl);
        
        // Set in database
        if (this.dbCacheEnabled) {
            await this.setInDatabase(key, value, ttl);
        }
    }
    
    async getFromDatabase(key) {
        const { data, error } = await supabase
            .from('meal_cache')
            .select('meal_data, hit_count')
            .eq('cache_key', key)
            .gt('expires_at', new Date().toISOString())
            .single();
        
        if (error || !data) return null;
        
        // Increment hit count
        await supabase
            .from('meal_cache')
            .update({ hit_count: data.hit_count + 1 })
            .eq('cache_key', key);
        
        return data.meal_data;
    }
    
    async setInDatabase(key, value, ttl) {
        const expiresAt = new Date(Date.now() + ttl * 1000);
        
        await supabase
            .from('meal_cache')
            .upsert({
                cache_key: key,
                meal_data: value,
                expires_at: expiresAt.toISOString(),
                hit_count: 0
            });
    }
    
    generateKey(userId, constraints) {
        // Create deterministic cache key from constraints
        const keyData = {
            conditions: constraints.condition_ids?.sort(),
            calories: `${constraints.daily_calories_min}-${constraints.daily_calories_max}`,
            diet: constraints.diet_style
        };
        
        const hash = this.hashObject(keyData);
        return `meal_plan_${userId}_${hash}`;
    }
    
    hashObject(obj) {
        const crypto = require('crypto');
        const str = JSON.stringify(obj);
        return crypto.createHash('md5').update(str).digest('hex');
    }
}

module.exports = { CacheManager };