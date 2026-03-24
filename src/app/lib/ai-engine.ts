// AI Engine: NLP Allergy Processing, No-Show Prediction, Budget Optimization

import { Event, RSVP } from './storage';

export interface AllergyInsight {
  ingredient: string;
  count: number;
  severity: 'red-alert' | 'caution';
}

export interface AIRecommendation {
  standardMeals: number;
  vegetarianMeals: number;
  veganMeals: number;
  noBeefPorkMeals: number;
  totalCost: number;
  noShowRate: number;
  justification: string;
  allergyInsights: AllergyInsight[];
  kitchenInstructions: string[];
}

// NLP Allergy Analysis (Mock)
export const analyzeAllergies = (rsvps: RSVP[]): { insights: AllergyInsight[], instructions: string[] } => {
  const allergyMap = new Map<string, number>();
  
  rsvps.forEach(rsvp => {
    if (rsvp.hasMedicalAllergies && rsvp.allergyDetails) {
      const text = rsvp.allergyDetails.toLowerCase();
      
      // Simple keyword extraction (mock NLP)
      const keywords = ['shellfish', 'shrimp', 'peanut', 'peanuts', 'tree nut', 'nuts', 
                       'dairy', 'milk', 'egg', 'eggs', 'soy', 'wheat', 'gluten',
                       'fish', 'sesame'];
      
      keywords.forEach(keyword => {
        if (text.includes(keyword)) {
          const normalized = keyword === 'peanuts' ? 'peanut' : 
                            keyword === 'eggs' ? 'egg' :
                            keyword === 'tree nut' ? 'nuts' : keyword;
          allergyMap.set(normalized, (allergyMap.get(normalized) || 0) + 1);
        }
      });
    }
  });

  const insights: AllergyInsight[] = Array.from(allergyMap.entries()).map(([ingredient, count]) => ({
    ingredient,
    count,
    severity: count >= 5 ? 'red-alert' : 'caution'
  })).sort((a, b) => b.count - a.count);

  const instructions: string[] = [];
  
  insights.forEach(insight => {
    if (insight.severity === 'red-alert') {
      instructions.push(`🚨 RED ALERT: ${insight.count} ${insight.ingredient} allergies. Use separate pans and utensils.`);
    } else {
      instructions.push(`⚠️ Caution: ${insight.count} ${insight.ingredient} allergy/allergies. Label clearly.`);
    }
  });

  return { insights, instructions };
};

// No-Show Prediction Matrix
export const predictNoShowRate = (event: Event): number => {
  const { category, ticketType, registrationModel } = event;
  
  // Matrix-based prediction
  if (category === 'workshop' && ticketType === 'free' && registrationModel === 'open') {
    return 0.30; // 30% no-show
  }
  if (category === 'hackathon' && ticketType === 'free' && registrationModel === 'application') {
    return 0.05; // 5% no-show
  }
  if (category === 'party' && ticketType === 'paid') {
    return 0.10; // 10% no-show
  }
  if (ticketType === 'paid') {
    return 0.10;
  }
  if (registrationModel === 'application') {
    return 0.08;
  }
  if (registrationModel === 'open' && ticketType === 'free') {
    return 0.25;
  }
  
  return 0.15; // Default
};

// Budget Optimization with Survival Rule
export const generateAIRecommendation = (event: Event, rsvps: RSVP[]): AIRecommendation => {
  const confirmedAttendees = rsvps.filter(r => r.attendance === 'yes');
  
  // Count dietary preferences
  const standardCount = confirmedAttendees.filter(r => r.dietaryOption === 'standard').length;
  const vegetarianCount = confirmedAttendees.filter(r => r.dietaryOption === 'vegetarian').length;
  const veganCount = confirmedAttendees.filter(r => r.dietaryOption === 'vegan').length;
  const noBeefPorkCount = confirmedAttendees.filter(r => r.dietaryOption === 'no-beef-pork').length;

  const noShowRate = predictNoShowRate(event);
  
  // Survival Rule: Only reduce standard meals
  const standardMealsAdjusted = Math.ceil(standardCount * (1 - noShowRate));
  const vegetarianMeals = vegetarianCount; // 100% kept
  const veganMeals = veganCount; // 100% kept
  const noBeefPorkMeals = noBeefPorkCount; // 100% kept

  const totalMeals = standardMealsAdjusted + vegetarianMeals + veganMeals + noBeefPorkMeals;
  const totalCost = totalMeals * event.basePricePerMeal;

  // Allergy analysis
  const { insights, instructions } = analyzeAllergies(confirmedAttendees);

  const justification = `Based on event type (${event.category}, ${event.ticketType}, ${event.registrationModel}), AI predicts ${(noShowRate * 100).toFixed(0)}% no-show rate. Standard meals reduced from ${standardCount} to ${standardMealsAdjusted}. Special dietary meals (${vegetarianMeals} vegetarian, ${veganMeals} vegan, ${noBeefPorkMeals} no-beef/pork) kept at 100% to ensure availability. ${insights.length > 0 ? `Detected ${insights.length} allergy type(s) requiring special attention.` : ''}`;

  return {
    standardMeals: standardMealsAdjusted,
    vegetarianMeals,
    veganMeals,
    noBeefPorkMeals,
    totalCost,
    noShowRate,
    justification,
    allergyInsights: insights,
    kitchenInstructions: instructions
  };
};

// Export to vendor PO format
export const generateVendorPO = (event: Event, recommendation: AIRecommendation): string => {
  const lines: string[] = [];
  
  lines.push('═══════════════════════════════════════════════');
  lines.push('           VENDOR PURCHASE ORDER');
  lines.push('═══════════════════════════════════════════════');
  lines.push('');
  lines.push(`Event: ${event.name}`);
  lines.push(`Date: ${new Date(event.date).toLocaleDateString()}`);
  lines.push(`Generated: ${new Date().toLocaleString()}`);
  lines.push('');
  lines.push('───────────────────────────────────────────────');
  lines.push('MEAL QUANTITIES');
  lines.push('───────────────────────────────────────────────');
  lines.push(`Standard Meals: ${recommendation.standardMeals}`);
  lines.push(`Vegetarian Meals: ${recommendation.vegetarianMeals}`);
  lines.push(`Vegan Meals: ${recommendation.veganMeals}`);
  lines.push(`No Beef/Pork Meals: ${recommendation.noBeefPorkMeals}`);
  lines.push('');
  lines.push(`TOTAL MEALS: ${recommendation.standardMeals + recommendation.vegetarianMeals + recommendation.veganMeals + recommendation.noBeefPorkMeals}`);
  lines.push(`Estimated Cost: $${recommendation.totalCost.toLocaleString()}`);
  lines.push('');
  
  if (recommendation.kitchenInstructions.length > 0) {
    lines.push('───────────────────────────────────────────────');
    lines.push('⚠️  CRITICAL KITCHEN INSTRUCTIONS');
    lines.push('───────────────────────────────────────────────');
    recommendation.kitchenInstructions.forEach(instruction => {
      lines.push(instruction);
    });
    lines.push('');
  }
  
  if (recommendation.allergyInsights.length > 0) {
    lines.push('───────────────────────────────────────────────');
    lines.push('ALLERGY SUMMARY');
    lines.push('───────────────────────────────────────────────');
    recommendation.allergyInsights.forEach(insight => {
      const marker = insight.severity === 'red-alert' ? '🚨' : '⚠️';
      lines.push(`${marker} ${insight.ingredient}: ${insight.count} person(s)`);
    });
    lines.push('');
  }
  
  lines.push('───────────────────────────────────────────────');
  lines.push('AI JUSTIFICATION');
  lines.push('───────────────────────────────────────────────');
  lines.push(recommendation.justification);
  lines.push('');
  lines.push('═══════════════════════════════════════════════');
  lines.push('End of Purchase Order');
  lines.push('═══════════════════════════════════════════════');
  
  return lines.join('\n');
};
