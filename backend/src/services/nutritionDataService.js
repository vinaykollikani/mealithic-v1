// NEW: backend/src/services/nutritionDataService.js
// Migrated from Gemini to Groq API for AI nutrition data estimation

const { supabase } = require('../config/supabase');
const { generateAIResponse } = require('./groqService');

class NutritionDataService {
    constructor() {
        this.cache = new Map();
        this.CACHE_TTL = 7 * 24 * 60 * 60 * 1000; // 7 days
    }
    
    async getNutritionData(foodName, quantity, unit = 'g') {
        const cacheKey = `${foodName}_${quantity}_${unit}`;
        
        // Check cache first
        if (this.cache.has(cacheKey)) {
            const cached = this.cache.get(cacheKey);
            if (Date.now() - cached.timestamp < this.CACHE_TTL) {
                return cached.data;
            }
        }
        
        // Multi-tier data retrieval
        let result = await this.getFromLocalDatabase(foodName);
        
        if (!result) {
            result = await this.getFromUSDAAPI(foodName);
        }
        
        if (!result) {
            result = await this.getFromEdamamAPI(foodName);
        }
        
        if (!result) {
            result = await this.getFromAIEstimation(foodName);
        }
        
        if (!result) {
            throw new Error(`Cannot find nutrition data for: ${foodName}`);
        }
        
        // Scale to requested quantity
        const scaled = this.scaleNutrition(result.nutrition, result.serving_size, quantity, unit);
        
        const enriched = {
            food_name: foodName,
            quantity: quantity,
            unit: unit,
            nutrition: scaled,
            data_source: result.source,
            confidence: result.confidence,
            verified_at: new Date().toISOString()
        };
        
        // Cache the result
        this.cache.set(cacheKey, {
            data: enriched,
            timestamp: Date.now()
        });
        
        return enriched;
    }
    
    async getFromLocalDatabase(foodName) {
        const { data, error } = await supabase
            .from('foods')
            .select('*')
            .ilike('name', `%${foodName}%`)
            .limit(1)
            .single();
        
        if (error || !data) return null;
        
        return {
            nutrition: {
                calories: data.calories,
                protein_g: data.protein_g,
                carbs_g: data.carbs_g,
                fat_g: data.fat_g,
                fiber_g: data.fiber_g || 0,
                sodium_mg: data.sodium_mg || 0,
                sugar_g: data.sugar_g || 0
            },
            serving_size: 100,
            source: 'local_database',
            confidence: 'high'
        };
    }
    
    async getFromUSDAAPI(foodName) {
        try {
            const apiKey = process.env.USDA_API_KEY;
            if (!apiKey) return null;
            
            const searchUrl = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${apiKey}&query=${encodeURIComponent(foodName)}&pageSize=1`;
            
            const response = await fetch(searchUrl);
            const data = await response.json();
            
            if (!data.foods || data.foods.length === 0) return null;
            
            const food = data.foods[0];
            const nutrients = this.parseUSDANutrients(food.foodNutrients);
            
            return {
                nutrition: nutrients,
                serving_size: 100,
                source: 'usda_api',
                confidence: 'high'
            };
        } catch (error) {
            console.error('USDA API error:', error);
            return null;
        }
    }
    
    async getFromEdamamAPI(foodName) {
        try {
            const appId = process.env.EDAMAM_APP_ID;
            const appKey = process.env.EDAMAM_APP_KEY;
            if (!appId || !appKey) return null;
            
            const url = `https://api.edamam.com/api/nutrition-data?app_id=${appId}&app_key=${appKey}&ingr=${encodeURIComponent('100g ' + foodName)}`;
            
            const response = await fetch(url);
            const data = await response.json();
            
            if (!data.totalNutrients) return null;
            
            const nutrients = this.parseEdamamNutrients(data.totalNutrients);
            
            return {
                nutrition: nutrients,
                serving_size: 100,
                source: 'edamam_api',
                confidence: 'high'
            };
        } catch (error) {
            console.error('Edamam API error:', error);
            return null;
        }
    }
    
    async getFromAIEstimation(foodName) {
        // ⚠️ FALLBACK ONLY - Low confidence
        try {
            const prompt = `Provide nutrition data for 100g of "${foodName}" in this exact JSON format:
{
  "calories": 0,
  "protein_g": 0,
  "carbs_g": 0,
  "fat_g": 0,
  "fiber_g": 0,
  "sodium_mg": 0,
  "sugar_g": 0
}

Provide realistic values based on typical foods. If uncertain, use conservative estimates.`;

            const response = await generateAIResponse(prompt, {
              max_tokens: 200,
              temperature: 0.5,
            });
            
            if (!response) {
              console.warn('[NutritionDataService] Groq AI estimation returned null');
              return null;
            }

            // Parse JSON from response
            const jsonMatch = response.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('No JSON in AI response');

            const nutrition = JSON.parse(jsonMatch[0]);

            return {
                nutrition: nutrition,
                serving_size: 100,
                source: 'ai_estimated',
                confidence: 'low'
            };
        } catch (error) {
            console.error('[NutritionDataService] AI estimation error:', error.message);
            return null;
        }
    }
    
    async validateForCriticalConditions(foodData, userConditions) {
        // For critical conditions, reject low-confidence data
        const criticalConditions = [
            'Type 2 Diabetes',
            'Chronic Kidney Disease',
            'Heart Disease',
            'Celiac Disease'
        ];
        
        const hasCriticalCondition = userConditions.some(c => 
            criticalConditions.includes(c.name)
        );
        
        if (hasCriticalCondition && foodData.confidence === 'low') {
            return {
                valid: false,
                reason: 'Low-confidence nutrition data not allowed for critical conditions',
                action: 'replace_food'
            };
        }
        
        return {
            valid: true,
            confidence: foodData.confidence
        };
    }
    
    parseUSDANutrients(nutrients) {
        const nutrientMap = {
            'Energy': 'calories',
            'Protein': 'protein_g',
            'Carbohydrate, by difference': 'carbs_g',
            'Total lipid (fat)': 'fat_g',
            'Fiber, total dietary': 'fiber_g',
            'Sodium, Na': 'sodium_mg',
            'Sugars, total including NLEA': 'sugar_g'
        };
        
        const result = {};
        nutrients.forEach(n => {
            const key = nutrientMap[n.nutrientName];
            if (key) {
                result[key] = n.value || 0;
            }
        });
        
        return result;
    }
    
    parseEdamamNutrients(nutrients) {
        return {
            calories: nutrients.ENERC_KCAL?.quantity || 0,
            protein_g: nutrients.PROCNT?.quantity || 0,
            carbs_g: nutrients.CHOCDF?.quantity || 0,
            fat_g: nutrients.FAT?.quantity || 0,
            fiber_g: nutrients.FIBTG?.quantity || 0,
            sodium_mg: nutrients.NA?.quantity || 0,
            sugar_g: nutrients.SUGAR?.quantity || 0
        };
    }
    
    scaleNutrition(nutrition, fromSize, toSize, toUnit) {
        // Simple scaling - can be enhanced with density conversions
        const scaleFactor = toSize / fromSize;
        
        return {
            calories: nutrition.calories * scaleFactor,
            protein_g: nutrition.protein_g * scaleFactor,
            carbs_g: nutrition.carbs_g * scaleFactor,
            fat_g: nutrition.fat_g * scaleFactor,
            fiber_g: nutrition.fiber_g * scaleFactor,
            sodium_mg: nutrition.sodium_mg * scaleFactor,
            sugar_g: nutrition.sugar_g * scaleFactor
        };
    }
}

module.exports = { NutritionDataService };