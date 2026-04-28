// backend/src/services/fallbackSystem.js

class SafeFallbackSystem {
    async provideSafeFallback(userId, failedContext) {
        console.log('🔄 Activating safe fallback system');
        
        // Strategy 1: Load from previously successful plan
        const previousPlan = await this.loadPreviousSuccessfulPlan(userId);
        if (previousPlan) {
            return {
                source: 'previous_plan',
                plan: previousPlan,
                warning: 'Using your previous week\'s meal plan'
            };
        }
        
        // Strategy 2: Load from templates matching user profile
        const templatePlan = await this.loadMatchingTemplate(userId);
        if (templatePlan) {
            return {
                source: 'template',
                plan: templatePlan,
                warning: 'Using a validated template meal plan'
            };
        }
        
        // Strategy 3: Ultra-safe generic plan
        const genericPlan = this.getUltraSafeGenericPlan();
        return {
            source: 'generic',
            plan: genericPlan,
            warning: 'Using a generic safe meal plan. Please consult with your doctor.'
        };
    }
    
    async loadPreviousSuccessfulPlan(userId) {
        const { data, error } = await supabase
            .from('meal_plans')
            .select('*')
            .eq('user_id', userId)
            .gte('compliance_score', 85)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
        
        if (error || !data) return null;
        
        // Update dates to current week
        return this.updatePlanDates(data);
    }
    
    async loadMatchingTemplate(userId) {
        // Get user conditions
        const { data: userConditions } = await supabase
            .from('user_conditions')
            .select('condition_id')
            .eq('user_id', userId);
        
        if (!userConditions) return null;
        
        const conditionIds = userConditions.map(uc => uc.condition_id);
        
        // Find template that matches all conditions
        const { data: templates } = await supabase
            .from('meal_templates')
            .select('*')
            .contains('suitable_for_conditions', conditionIds)
            .eq('is_safe_fallback', true)
            .limit(1);
        
        if (!templates || templates.length === 0) return null;
        
        return this.expandTemplateToWeek(templates[0]);
    }
    
    getUltraSafeGenericPlan() {
        // Extremely conservative meal plan that works for most conditions
        return {
            days: [1, 2, 3, 4, 5, 6, 7].map(day => ({
                day: day,
                meals: [
                    {
                        meal_type: 'breakfast',
                        meal_name: 'Plain Oatmeal Bowl',
                        items: [
                            { food_name: 'Oatmeal', quantity: 50, unit: 'g' },
                            { food_name: 'Banana', quantity: 100, unit: 'g' },
                            { food_name: 'Almonds', quantity: 10, unit: 'g' },
                            { food_name: 'Cinnamon', quantity: 1, unit: 'g' }
                        ]
                    },
                    {
                        meal_type: 'lunch',
                        meal_name: 'Simple Dal Rice',
                        items: [
                            { food_name: 'Brown rice', quantity: 100, unit: 'g' },
                            { food_name: 'Moong dal', quantity: 80, unit: 'g' },
                            { food_name: 'Carrot', quantity: 50, unit: 'g' },
                            { food_name: 'Cucumber', quantity: 50, unit: 'g' }
                        ]
                    },
                    {
                        meal_type: 'dinner',
                        meal_name: 'Vegetable Khichdi',
                        items: [
                            { food_name: 'Khichdi', quantity: 150, unit: 'g' },
                            { food_name: 'Mixed vegetables', quantity: 100, unit: 'g' },
                            { food_name: 'Plain yogurt', quantity: 100, unit: 'g' }
                        ]
                    }
                ]
            }))
        };
    }
    
    updatePlanDates(plan) {
        const today = new Date();
        plan.days = plan.days.map((day, index) => {
            const date = new Date(today);
            date.setDate(date.getDate() + index);
            return {
                ...day,
                date: date.toISOString().split('T')[0]
            };
        });
        return plan;
    }
    
    expandTemplateToWeek(template) {
        // Expand single-day template to 7 days with slight variations
        const days = [];
        for (let i = 1; i <= 7; i++) {
            days.push({
                day: i,
                date: this.getDateForDay(i),
                meals: template.items
            });
        }
        return { days };
    }
    
    getDateForDay(dayNumber) {
        const date = new Date();
        date.setDate(date.getDate() + dayNumber - 1);
        return date.toISOString().split('T')[0];
    }
}

module.exports = { SafeFallbackSystem };