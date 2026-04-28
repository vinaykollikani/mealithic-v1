// NEW: backend/src/services/mealDiversityManager.js

class MealDiversityManager {
    constructor() {
        this.mealHistory = new Map(); // userId -> recent meals
        this.HISTORY_DAYS = 5;
        this.SIMILARITY_THRESHOLD = 0.7;
    }
    
    async getMealHistory(userId, days = this.HISTORY_DAYS) {
        const { data, error } = await supabase
            .from('meal_plans')
            .select('meals, created_at')
            .eq('user_id', userId)
            .gte('created_at', new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
            .order('created_at', { ascending: false });
        
        if (error) return [];
        
        // Extract all meal items from recent plans
        const recentMeals = data.flatMap(plan => 
            plan.meals.map(m => ({
                name: m.meal_name,
                items: m.items.map(i => i.food_name),
                date: plan.created_at
            }))
        );
        
        return recentMeals;
    }
    
    async filterDuplicates(candidateMeals, userId) {
        const history = await this.getMealHistory(userId);
        
        return candidateMeals.filter(candidate => {
            // Check if meal is too similar to recent history
            for (const historical of history) {
                const similarity = this.calculateMealSimilarity(
                    candidate.items.map(i => i.food_name),
                    historical.items
                );
                
                if (similarity > this.SIMILARITY_THRESHOLD) {
                    console.log(`Filtering out ${candidate.meal_name} - too similar to ${historical.name} (${(similarity * 100).toFixed(0)}%)`);
                    return false; // Too similar - exclude
                }
            }
            return true; // Sufficiently different - include
        });
    }
    
    calculateMealSimilarity(items1, items2) {
        const set1 = new Set(items1.map(i => i.toLowerCase()));
        const set2 = new Set(items2.map(i => i.toLowerCase()));
        
        const intersection = new Set([...set1].filter(x => set2.has(x)));
        const union = new Set([...set1, ...set2]);
        
        // Jaccard similarity
        return intersection.size / union.size;
    }
    
    async generateDiverseWeeklyPlan(userId, constraints) {
        const diverseMeals = {
            breakfast: [],
            lunch: [],
            dinner: [],
            snacks: []
        };
        
        for (let day = 1; day <= 7; day++) {
            for (const mealType of ['breakfast', 'lunch', 'dinner']) {
                // Generate multiple candidates
                const candidates = await generateMultipleMealCandidates(
                    constraints, 
                    mealType, 
                    5 // generate 5 options
                );
                
                // Filter out duplicates
                const filtered = await this.filterDuplicates(candidates, userId);
                
                // Also filter against already selected meals this week
                const weekFiltered = filtered.filter(candidate => {
                    const alreadySelected = diverseMeals[mealType];
                    for (const selected of alreadySelected) {
                        const similarity = this.calculateMealSimilarity(
                            candidate.items.map(i => i.food_name),
                            selected.items.map(i => i.food_name)
                        );
                        if (similarity > this.SIMILARITY_THRESHOLD) {
                            return false;
                        }
                    }
                    return true;
                });
                
                if (weekFiltered.length === 0) {
                    throw new Error(`Cannot generate diverse ${mealType} for day ${day}`);
                }
                
                // Pick best from filtered options
                const bestMeal = weekFiltered.sort((a, b) => b.score - a.score)[0];
                diverseMeals[mealType].push(bestMeal);
            }
        }
        
        return diverseMeals;
    }
}

async function generateMultipleMealCandidates(constraints, mealType, count) {
    const candidates = [];
    
    // Generate multiple meals in parallel
    const promises = Array(count).fill(null).map((_, idx) => 
        generateMealWithGuidedRetry({
            ...constraints,
            meal_type: mealType,
            variation_seed: idx // Add variety
        })
    );
    
    const results = await Promise.allSettled(promises);
    
    results.forEach(result => {
        if (result.status === 'fulfilled' && result.value.success) {
            candidates.push(result.value.meal);
        }
    });
    
    return candidates;
}

module.exports = { MealDiversityManager };