// backend/src/utils/errorHandler.js

class ProductionErrorHandler {
    static async handleMealGenerationError(error, context) {
        const errorType = this.classifyError(error);
        
        console.error('🚨 Meal Generation Error:', {
            type: errorType,
            message: error.message,
            context: context,
            stack: error.stack
        });
        
        // Log to monitoring service
        await this.logToMonitoring(error, context);
        
        // Determine fallback strategy
        const fallback = await this.determineFallback(errorType, context);
        
        return fallback;
    }
    
    static classifyError(error) {
        if (error.message.includes('API')) {
            return 'API_FAILURE';
        } else if (error.message.includes('timeout')) {
            return 'TIMEOUT';
        } else if (error.message.includes('validation')) {
            return 'VALIDATION_FAILURE';
        } else if (error.message.includes('constraint')) {
            return 'CONSTRAINT_CONFLICT';
        } else if (error.message.includes('database')) {
            return 'DATABASE_ERROR';
        } else {
            return 'UNKNOWN';
        }
    }
    
    static async determineFallback(errorType, context) {
        switch (errorType) {
            case 'API_FAILURE':
                return {
                    strategy: 'use_template',
                    message: 'Using pre-validated meal templates',
                    action: 'load_from_templates'
                };
                
            case 'TIMEOUT':
                return {
                    strategy: 'queue_for_later',
                    message: 'Generation queued for background processing',
                    action: 'queue_async'
                };
                
            case 'VALIDATION_FAILURE':
                return {
                    strategy: 'relax_constraints',
                    message: 'Slightly relaxing constraints and retrying',
                    action: 'retry_with_relaxed_constraints'
                };
                
            case 'CONSTRAINT_CONFLICT':
                return {
                    strategy: 'manual_review',
                    message: 'Constraint conflict requires manual review',
                    action: 'notify_admin'
                };
                
            default:
                return {
                    strategy: 'safe_default',
                    message: 'Using safe default meal plan',
                    action: 'load_safe_default'
                };
        }
    }
    
    static async logToMonitoring(error, context) {
        // Integration with monitoring services (Sentry, DataDog, etc.)
        if (process.env.SENTRY_DSN) {
            const Sentry = require('@sentry/node');
            Sentry.captureException(error, {
                contexts: {
                    meal_generation: context
                }
            });
        }
        
        // Log to database for analytics
        await supabase
            .from('error_logs')
            .insert({
                error_type: this.classifyError(error),
                error_message: error.message,
                stack_trace: error.stack,
                context: context,
                severity: this.determineSeverity(error)
            });
    }
    
    static determineSeverity(error) {
        const message = error.message.toLowerCase();
        
        if (message.includes('critical') || message.includes('gluten') || message.includes('allergy')) {
            return 'critical';
        } else if (message.includes('validation') || message.includes('constraint')) {
            return 'high';
        } else if (message.includes('timeout') || message.includes('api')) {
            return 'medium';
        } else {
            return 'low';
        }
    }
}

module.exports = { ProductionErrorHandler };