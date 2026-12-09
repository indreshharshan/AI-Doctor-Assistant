/**
 * AI Clinical & Wellness Fallback Service
 * Provides intelligent analysis and generates preliminary medical reports and diet plans
 * when the remote AI backend is unavailable or encounters errors.
 */

export const generateSymptomAssessmentReport = (formData) => {
  const { name, age, bloodPressure, pulse, temperature, symptoms: vocalSymptoms, selectedSymptoms = [] } = formData;

  // Normalize symptoms list
  let symptomList = [];
  if (Array.isArray(selectedSymptoms) && selectedSymptoms.length > 0) {
    symptomList = selectedSymptoms.map(s => ({
      id: typeof s === 'string' ? s.toLowerCase() : (s.id || '').toLowerCase(),
      name: typeof s === 'string' ? s : (s.name || s.id || ''),
      category: typeof s === 'object' && s.category ? s.category.toLowerCase() : 'general'
    }));
  } else if (typeof vocalSymptoms === 'string' && vocalSymptoms.trim().length > 0) {
    const rawTokens = vocalSymptoms.split(/,|\sand\s|\.\s/i).map(s => s.trim()).filter(Boolean);
    symptomList = rawTokens.map(token => ({
      id: token.toLowerCase().replace(/\s+/g, '-'),
      name: token,
      category: detectCategoryFromText(token)
    }));
  }

  const symptomIds = symptomList.map(s => s.id);
  const symptomNames = symptomList.map(s => s.name.toLowerCase());
  const allText = `${symptomIds.join(' ')} ${symptomNames.join(' ')} ${vocalSymptoms || ''}`.toLowerCase();

  const hasFever = symptomIds.some(id => id.includes('fever')) || allText.includes('fever') || (temperature && parseFloat(temperature) > 99.5);
  const hasCough = symptomIds.some(id => id.includes('cough')) || allText.includes('cough');
  const hasShortnessOfBreath = symptomIds.some(id => id.includes('breath') || id.includes('shortness')) || allText.includes('breath');
  const hasChestPain = symptomIds.some(id => id.includes('chest')) || allText.includes('chest');
  const hasSoreThroat = symptomIds.some(id => id.includes('throat')) || allText.includes('throat');
  const hasHeadache = symptomIds.some(id => id.includes('headache')) || allText.includes('headache');
  const hasDizziness = symptomIds.some(id => id.includes('dizziness')) || allText.includes('dizzy');
  const hasNausea = symptomIds.some(id => id.includes('nausea')) || allText.includes('nausea');
  const hasVomiting = symptomIds.some(id => id.includes('vomit')) || allText.includes('vomit');
  const hasDiarrhea = symptomIds.some(id => id.includes('diarrhea')) || allText.includes('diarrhea');
  const hasStomachPain = symptomIds.some(id => id.includes('abdominal') || id.includes('stomach')) || allText.includes('stomach') || allText.includes('abdominal');
  const hasFatigue = symptomIds.some(id => id.includes('fatigue') || id.includes('weakness') || id.includes('tired')) || allText.includes('tired') || allText.includes('fatigue');
  const hasVisionIssues = symptomIds.some(id => id.includes('vision')) || allText.includes('vision');
  const hasHearingIssues = symptomIds.some(id => id.includes('hearing') || id.includes('ringing')) || allText.includes('ear');

  const possibleDiagnoses = [];
  const recommendations = [];
  const suggestedTests = [];

  // Diagnostic Rule Matrix
  if (hasChestPain && (hasShortnessOfBreath || hasDizziness)) {
    possibleDiagnoses.push({
      name: "Acute Cardiorespiratory Distress / Angina Evaluation Required",
      explanation: "Chest pain associated with shortness of breath or dizziness requires urgent clinical evaluation to rule out acute cardiac or pulmonary conditions."
    });
    recommendations.push("Seek immediate emergency medical attention or visit the nearest emergency department.");
    suggestedTests.push("12-Lead Electrocardiogram (ECG)", "Cardiac Biomarkers (Troponin I/T)", "Chest X-Ray", "Echocardiogram");
  } else if (hasFever && (hasCough || hasShortnessOfBreath || hasSoreThroat)) {
    possibleDiagnoses.push({
      name: "Upper / Lower Respiratory Tract Infection (URTI/Bronchitis)",
      explanation: "The co-occurrence of fever with respiratory symptoms such as cough or sore throat strongly suggests an infectious respiratory etiology (viral or bacterial)."
    });
    recommendations.push("Stay well hydrated with warm fluids and practice vocal/respiratory rest.");
    recommendations.push("Monitor body temperature and oxygen saturation levels (SpO2).");
    recommendations.push("Use antipyretics (such as Paracetamol) as advised by a qualified healthcare professional.");
    suggestedTests.push("Complete Blood Count (CBC) with Differential", "Rapid Viral / Strep Test", "Pulse Oximetry", "Chest X-Ray if cough persists > 5 days");
  } else if (hasNausea || hasVomiting || hasDiarrhea || hasStomachPain) {
    possibleDiagnoses.push({
      name: "Acute Gastroenteritis / Gastrointestinal Disturbance",
      explanation: "Symptoms of abdominal discomfort, nausea, vomiting, or diarrhea indicate gastrointestinal tract inflammation or mild foodborne irritation."
    });
    recommendations.push("Initiate Oral Rehydration Solutions (ORS) in small, frequent sips to prevent dehydration.");
    recommendations.push("Follow a gentle BRAT diet (Bananas, Rice, Applesauce, Toast) and avoid oily or spicy foods.");
    suggestedTests.push("Stool Routine & Microscopy", "Serum Electrolytes", "Abdominal Ultrasound if pain is localized or severe");
  } else if (hasHeadache && (hasDizziness || hasVisionIssues || hasFatigue)) {
    possibleDiagnoses.push({
      name: "Tension Headache / Migraine / Physical Fatigue",
      explanation: "Headache accompanied by dizziness, vision sensitivity, or fatigue is commonly triggered by muscular tension, dehydration, sleep deprivation, or migraine."
    });
    recommendations.push("Rest in a quiet, dimly lit room and maintain adequate hydration.");
    recommendations.push("Take scheduled breaks from digital screens and apply a cold compress to the forehead/neck.");
    suggestedTests.push("Blood Pressure Monitoring", "Visual Acuity Examination", "Complete Blood Count (CBC) to screen for anemia");
  } else if (hasFever || hasFatigue) {
    possibleDiagnoses.push({
      name: "Acute Viral Syndrome / Systemic Fatigue",
      explanation: "Generalized fever and fatigue without localized respiratory or GI signs are typical for early viral syndromes or physiological exhaustion."
    });
    recommendations.push("Get at least 8 hours of sleep and avoid strenuous physical exertion.");
    recommendations.push("Maintain a nutrient-rich, balanced diet with adequate fluids and electrolytes.");
    suggestedTests.push("Complete Blood Count (CBC)", "Erythrocyte Sedimentation Rate (ESR) / CRP", "Dengue / Malarial screening if fever persists");
  } else {
    possibleDiagnoses.push({
      name: "Non-Specific Symptom Presentation",
      explanation: "The reported symptoms present early or mild systemic signs that require clinical correlation by a medical practitioner."
    });
    recommendations.push("Monitor your symptoms over the next 24-48 hours and note any changes in severity.");
    recommendations.push("Maintain a healthy diet, adequate sleep, and sufficient hydration.");
    suggestedTests.push("Routine General Health Screening (CBC, Routine Urine Analysis)");
  }

  // General hygiene and clinical safety additions
  recommendations.push("Consult a licensed healthcare provider for formal clinical diagnosis and prescription medication.");
  if (bloodPressure) {
    recommendations.push(`Recorded BP (${bloodPressure} mmHg) should be re-checked in a resting state if outside the normal 120/80 range.`);
  }

  // Ensure minimum elements for suggestedTests
  if (suggestedTests.length === 0) {
    suggestedTests.push("Basic Metabolic Panel (BMP)", "Complete Blood Count (CBC)");
  }

  return {
    possibleDiagnoses,
    recommendations,
    suggestedTests
  };
};

/**
 * Fallback diet plan generator
 */
export const generateDietPlanFallback = (userDietData) => {
  const { name = 'User', age = 30, height = 170, weight = 70, selectedDiet = [] } = userDietData;

  const heightInMeters = parseFloat(height) / 100 || 1.7;
  const weightInKg = parseFloat(weight) || 70;
  const bmi = (weightInKg / (heightInMeters * heightInMeters)).toFixed(1);
  const preferences = selectedDiet.map(d => d.name || d.id || d).join(', ') || 'Balanced Nutrition';

  let bmiCategory = 'Normal Weight';
  let targetCalories = 2000;
  if (bmi < 18.5) {
    bmiCategory = 'Underweight';
    targetCalories = 2400;
  } else if (bmi >= 25 && bmi < 30) {
    bmiCategory = 'Overweight';
    targetCalories = 1750;
  } else if (bmi >= 30) {
    bmiCategory = 'Obesity';
    targetCalories = 1500;
  }

  return `
Diet Plan Overview
Personalized 7-Day Nutrition Plan created for ${name} (Age: ${age}, BMI: ${bmi} - ${bmiCategory}).
Preferences: ${preferences}.
Target Daily Energy: ~${targetCalories} kcal with balanced macronutrients (50% Complex Carbs, 25% Lean Protein, 25% Healthy Fats).

Day 1
- Breakfast: 3 Steamed idlis with drumstick sambar, mint coriander chutney, and 1 boiled egg (or soaked almonds).
- Mid-Morning Snack: Fresh tender coconut water or seasonal orange slices.
- Lunch: 1 cup brown or boiled ponni rice with spinach dal (keerai kootu), grilled fish or paneer, and fresh cucumber salad.
- Evening Snack: 1 cup boiled chana sundal seasoned with mustard seeds, curry leaves, and lemon zest.
- Dinner: 2 Whole-wheat phulkas / chapatis with mixed vegetable kurma and light tomato rasam.

Day 2
- Breakfast: Multigrain vegetable upma or poha topped with roasted peanuts and fresh coriander.
- Mid-Morning Snack: 1 Fresh sweet lime or guava with a pinch of rock salt.
- Lunch: 2 Multigrain rotis with paneer bhurji or egg curry, low-fat homemade curd, and carrot-cucumber salad.
- Evening Snack: Roasted makhana (fox nuts) seasoned with turmeric, pepper, and a cup of green tea.
- Dinner: Light vegetable millet khichdi with mint raita and steamed beans poriyal.

Day 3
- Breakfast: 2 Soft vegetable ragi dosas with tomato-onion chutney and boiled sprouts.
- Mid-Morning Snack: Handful of unsalted soaked almonds, walnuts, and pumpkin seeds.
- Lunch: 1 cup rice or foxtail millet with drumstick sambar, steamed beetroot poriyal, and low-fat curd.
- Evening Snack: Sprouted moong salad with diced tomatoes, green chillies, and lime juice.
- Dinner: 2 Chapatis with soya chunk curry or grilled chicken breast and fresh cucumber salad.

Day 4
- Breakfast: Ragi porridge (koozh) or oats porridge with milk, banana slices, and roasted flaxseeds.
- Mid-Morning Snack: Chilled spiced buttermilk (chaas) with roasted cumin and curry leaves.
- Lunch: 1 cup brown rice with rajma or black chana gravy, cabbage poriyal, and fresh curd.
- Evening Snack: Steamed sweet corn seasoned with lime and cracked black pepper.
- Dinner: Sautéed paneer or tofu with stir-fried capsicum, beans, and warm lentil soup.

Day 5
- Breakfast: 3 Steamed vegetable idlis with coriander sambar and 2 boiled egg whites.
- Mid-Morning Snack: Seasonal fruit bowl (papaya, pomegranate, or red apple).
- Lunch: 2 Whole-wheat chapatis with dal tadka, bottle gourd (sorakkay) kootu, and curd.
- Evening Snack: Masala sundal (boiled white peas or chickpeas) with grated carrot and lemon.
- Dinner: Steamed sweet potato wedges with clear vegetable broth and grilled paneer cubes.

Day 6
- Breakfast: Vegetable oats upma or whole-wheat vegetable stuffed paratha with low-fat curd.
- Mid-Morning Snack: Tender coconut water and 5-6 soaked almonds.
- Lunch: Vegetable millet pulao with cucumber raita and boiled egg or steamed paneer cubes.
- Evening Snack: Ginger lemon green tea and a small handful of roasted peanuts.
- Dinner: 2 Phulkas with mixed vegetable stew and light yellow moong dal soup.

Day 7
- Breakfast: 2 Ragi dosas or steamed idlis with coconut-coriander chutney and hot sambar.
- Mid-Morning Snack: Fresh sweet lime or sliced pear.
- Lunch: 1 cup rice with traditional sambar, cabbage-carrot poriyal, and homemade curd.
- Evening Snack: Boiled peanut chaat with diced onions, tomatoes, coriander, and lemon.
- Dinner: Light vegetable clear soup with 2 phulkas and yellow moong dal tadka.

Nutritional Guidelines
- Hydration: Drink at least 2.5 to 3 liters of water throughout the day.
- Mindful Eating: Chew slowly and avoid screens during meal times.
- Sodium Control: Limit processed foods, canned soups, and excess table salt.
- Sugar Intake: Minimize refined sugars, sweet sodas, and artificial sweeteners.

Recommendations
- Combine this diet with at least 30 minutes of moderate physical activity (brisk walking, yoga, cycling) daily.
- Keep dinner light and eat at least 2 hours before bedtime for optimal digestion and sleep quality.
- Consult your nutritionist or doctor before making drastic dietary modifications if you have existing health conditions.
`.trim();
};

function detectCategoryFromText(text) {
  const t = text.toLowerCase();
  if (t.includes('breath') || t.includes('cough') || t.includes('throat') || t.includes('chest')) return 'respiratory';
  if (t.includes('stomach') || t.includes('vomit') || t.includes('nausea') || t.includes('diarrhea') || t.includes('abdominal')) return 'gastrointestinal';
  if (t.includes('head') || t.includes('dizzy') || t.includes('memory') || t.includes('confusion')) return 'neurological';
  if (t.includes('eye') || t.includes('vision') || t.includes('ear') || t.includes('hearing')) return 'sensory';
  return 'general';
}
