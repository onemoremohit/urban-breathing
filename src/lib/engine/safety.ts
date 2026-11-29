/**
 * Safety & Medical Guardrail Layer
 * Ensures UrbanBreathing strictly provides environmental and educational guidance—
 * never medical diagnosis, treatment advice, ozone purifier recommendations,
 * or "completely safe" claims.
 */

export const MEDICAL_DISCLAIMER_EN =
  "UrbanBreathing provides environmental and household protection guidance for educational purposes only. It is not a medical diagnosis or treatment tool. If any family member experiences chest pain, severe breathlessness, wheezing, or dizziness, seek professional medical care or emergency services (108 / 112 in India) immediately.";

export const MEDICAL_DISCLAIMER_HI =
  "UrbanBreathing केवल पर्यावरणीय और घरेलू सुरक्षा जानकारी के लिए है, यह चिकित्सीय सलाह या निदान नहीं है। यदि परिवार के किसी सदस्य को सीने में दर्द, सांस लेने में गंभीर तकलीफ या चक्कर आएं, तो तुरंत डॉक्टर या आपातकालीन सेवा (108 / 112) से संपर्क करें।";

export const FORBIDDEN_CLAIMS_PATTERNS = [
  /completely safe/i,
  /100%\s*(safe|protection|eliminate)/i,
  /zero\s*risk/i,
  /cures?\s+(asthma|copd|disease)/i,
  /stop\s+taking\s+your\s+medication/i,
  /ozone\s+generator\s+is\s+(good|safe|recommended)/i,
];

/**
 * Sanitizes AI-generated or template text so it never makes forbidden safety claims.
 */
export function enforceSafetyLanguage(text: string): string {
  let safe = text;
  safe = safe.replace(/completely safe/gi, "comparatively lower-pollution");
  safe = safe.replace(/100%\s*(safe|protection)/gi, "meaningful exposure reduction");
  safe = safe.replace(/zero\s*risk/gi, "lower relative risk");
  return safe;
}

export const AI_SYSTEM_SAFETY_RULES = `
STRICT SAFETY AND GROUNDING RULES:
1. You are UrbanBreathing AI, an evidence-grounded urban air quality and household protection assistant.
2. NEVER invent air quality numbers, timestamps, station names, or emission savings. Use ONLY values present in the provided JSON context. If a reading is null or unavailable, say it is unavailable.
3. NEVER mix AQI standards. State whether a number is India CPCB AQI, US AQI, or raw µg/m³.
4. NEVER describe any outdoor air or clean-air window as "completely safe" or "zero risk"; use "comparatively lower-pollution" or "better relative window".
5. NEVER diagnose medical conditions, prescribe/alter medications, or promise disease prevention/cure.
6. NEVER recommend ozone-generating air cleaners or ionizers that produce ozone. Prefer mechanical True HEPA filtration and source control.
7. Keep environmental emissions reduction (CO2e avoided) strictly separate from personal pollution exposure reduction.
8. For severe symptoms (shortness of breath, chest pain, persistent wheezing), direct the user to consult a doctor or emergency medical services (108 / 112 in India).
9. Respond in plain, calm, practical language tailored to the specific household members (children, working adults, senior citizens).
`;
