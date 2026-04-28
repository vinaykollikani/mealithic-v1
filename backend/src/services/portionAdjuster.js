// NEW: backend/src/services/portionAdjuster.js

class PortionAdjuster {
    async adjustMealToTargets(meal, targetNutrition) {
        const currentNutrition = this.calculateTotalNutrition(meal.items);
        
        // Calculate scaling factors for each macro
        const scalingFactors = {
            calories: targetNutrition.calories / currentNutrition.calories,
            protein: targetNutrition.protein_min / currentNutrition.protein,
            carbs: targetNutrition.carbs_max / currentNutrition.carbs,
            fiber: targetNutrition.fiber_min / currentNutrition.fiber
        };
        
        // Find the limiting factor (most constrained nutrient)
        const criticalNutrients = this.identifyCriticalNutrients(targetNutrition);
        
        // Use multi-objective optimization
        const adjustedMeal = await this.optimizePortions(
            meal, 
            targetNutrition, 
            criticalNutrients
        );
        
        return adjustedMeal;
    }
    
    identifyCriticalNutrients(constraints) {
        const critical = [];
        
        // Identify hard constraints
        if (constraints.sodium_max) {
            critical.push({ nutrient: 'sodium', type: 'max', value: constraints.sodium_max, priority: 1 });
        }
        if (constraints.sugar_max) {
            critical.push({ nutrient: 'sugar', type: 'max', value: constraints.sugar_max, priority: 1 });
        }
        if (constraints.protein_min) {
            critical.push({ nutrient: 'protein', type: 'min', value: constraints.protein_min, priority: 2 });
        }
        if (constraints.fiber_min) {
            critical.push({ nutrient: 'fiber', type: 'min', value: constraints.fiber_min, priority: 2 });
        }
        if (constraints.calories_target) {
            critical.push({ nutrient: 'calories', type: 'target', value: constraints.calories_target, priority: 3 });
        }
        
        return critical.sort((a, b) => a.priority - b.priority);
    }
    
    async optimizePortions(meal, targets, criticalNutrients) {
        let adjustedItems = [...meal.items];
        let iterations = 0;
        const maxIterations = 10;
        
        while (iterations < maxIterations) {
            const currentNutrition = this.calculateTotalNutrition(adjustedItems);
            const violations = this.checkViolations(currentNutrition, targets);
            
            if (violations.length === 0) {
                break; // All constraints met
            }
            
            // Adjust portions to fix violations
            adjustedItems = this.adjustForViolations(
                adjustedItems, 
                violations, 
                criticalNutrients
            );
            
            iterations++;
        }
        
        const finalNutrition = this.calculateTotalNutrition(adjustedItems);
        
        return {
            ...meal,
            items: adjustedItems,
            nutrition: finalNutrition,
            adjustments_made: iterations,
            meets_targets: this.checkViolations(finalNutrition, targets).length === 0
        };
    }
    
    adjustForViolations(items, violations, criticalNutrients) {
        const adjusted = [...items];
        
        violations.forEach(violation => {
            if (violation.type === 'max' && violation.actual > violation.target) {
                // Need to reduce this nutrient
                const contributor = this.findTopContributor(items, violation.nutrient);
                if (contributor) {
                    const reductionFactor = violation.target / violation.actual;
                    contributor.quantity *= reductionFactor;
                }
            } else if (violation.type === 'min' && violation.actual < violation.target) {
                // Need to increase this nutrient
                const contributor = this.findTopContributor(items, violation.nutrient);
                if (contributor) {
                    const increaseFactor = violation.target / violation.actual;
                    contributor.quantity *= Math.min(increaseFactor, 1.3); // Max 30% increase
                }
            }
        });
        
        return adjusted;
    }
    
    findTopContributor(items, nutrient) {
        // Find food item that contributes most to this nutrient
        return items.reduce((top, item) => {
            const itemContribution = item.nutrition[nutrient] || 0;
            const topContribution = top?.nutrition?.[nutrient] || 0;
            return itemContribution > topContribution ? item : top;
        }, null);
    }
    
    checkViolations(nutrition, targets) {
        const violations = [];
        
        if (targets.sodium_max && nutrition.sodium > targets.sodium_max) {
            violations.push({
                nutrient: 'sodium',
                type: 'max',
                target: targets.sodium_max,
                actual: nutrition.sodium,
                severity: 'critical'
            });
        }
        
        if (targets.protein_min && nutrition.protein < targets.protein_min) {
            violations.push({
                nutrient: 'protein',
                type: 'min',
                target: targets.protein_min,
                actual: nutrition.protein,
                severity: 'high'
            });
        }
        
        if (targets.fiber_min && nutrition.fiber < targets.fiber_min) {
            violations.push({
                nutrient: 'fiber',
                type: 'min',
                target: targets.fiber_min,
                actual: nutrition.fiber,
                severity: 'medium'
            });
        }
        
        return violations;
    }
    
    calculateTotalNutrition(items) {
        return items.reduce((total, item) => {
            const itemNutrition = item.nutrition || {};
            return {
                calories: (total.calories || 0) + (itemNutrition.calories || 0),
                protein: (total.protein || 0) + (itemNutrition.protein_g || 0),
                carbs: (total.carbs || 0) + (itemNutrition.carbs_g || 0),
                fat: (total.fat || 0) + (itemNutrition.fat_g || 0),
                fiber: (total.fiber || 0) + (itemNutrition.fiber_g || 0),
                sodium: (total.sodium || 0) + (itemNutrition.sodium_mg || 0),
                sugar: (total.sugar || 0) + (itemNutrition.sugar_g || 0)
            };
        }, {});
    }
}

module.exports = { PortionAdjuster };