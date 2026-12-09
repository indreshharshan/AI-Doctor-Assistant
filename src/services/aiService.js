/**
 * Mock AI Service for generating prescriptions from transcripts.
 * In a real application, this would call an API like OpenAI (GPT-4) or Anthropic (Claude).
 */

export const generatePrescriptionFromTranscript = async (transcript) => {
  // Simulate network delay and AI processing time
  await new Promise((resolve) => setTimeout(resolve, 2000));

  console.log("Processing transcript:", transcript);

  // Fallback if transcript is empty
  if (!transcript || transcript.trim().length === 0) {
    return {
      symptoms: ["No symptoms recorded."],
      diagnosis: "Pending evaluation.",
      prescription: ["Please consult directly."],
      notes: "The audio transcript was empty. Unable to generate automated notes.",
    };
  }

  // Very basic mock logic based on keywords
  const lowerTranscript = transcript.toLowerCase();
  
  let symptoms = [];
  let diagnosis = "General Consultation";
  let prescription = [];
  let notes = "Patient requires monitoring.";

  if (lowerTranscript.includes("headache") || lowerTranscript.includes("fever")) {
    symptoms.push("Headache", "Fever");
    diagnosis = "Viral Infection / Migraine";
    prescription.push("Paracetamol 500mg - 1-0-1 after food");
    notes = "Advised rest and plenty of fluids. Follow up in 3 days if symptoms persist.";
  } else if (lowerTranscript.includes("stomach") || lowerTranscript.includes("pain")) {
    symptoms.push("Abdominal Pain");
    diagnosis = "Gastritis";
    prescription.push("Pantoprazole 40mg - 1-0-0 before food");
    notes = "Advised to avoid spicy food.";
  } else {
    symptoms.push("Reported discomfort");
    diagnosis = "Under observation";
    prescription.push("Vitamin C Supplements");
    notes = "Generated based on consultation.";
  }

  // Return structured data
  return {
    symptoms,
    diagnosis,
    prescription,
    notes,
  };
};
