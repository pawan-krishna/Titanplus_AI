const OpenAI = require("openai");
const asyncHandler = require("../utils/asyncHandler");
const { getAIConfig } = require("../utils/env");

const macroSchema = {
  type: "OBJECT",
  properties: {
    name: { type: "STRING" },
    serving: { type: "STRING" },
    mealType: {
      type: "STRING",
      enum: ["breakfast", "lunch", "dinner", "snack"]
    },
    calories: { type: "NUMBER" },
    protein: { type: "NUMBER" },
    carbs: { type: "NUMBER" },
    fat: { type: "NUMBER" },
    confidence: { type: "NUMBER" },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          name: { type: "STRING" },
          quantity: { type: "STRING" },
          calories: { type: "NUMBER" },
          protein: { type: "NUMBER" },
          carbs: { type: "NUMBER" },
          fat: { type: "NUMBER" }
        },
        required: ["name", "quantity", "calories", "protein", "carbs", "fat"]
      }
    },
    notes: { type: "STRING" }
  },
  required: [
    "name",
    "serving",
    "mealType",
    "calories",
    "protein",
    "carbs",
    "fat",
    "confidence",
    "items",
    "notes"
  ]
};

const coachSchema = {
  type: "OBJECT",
  properties: {
    bodyFat: {
      type: "OBJECT",
      properties: {
        estimatedPercent: { type: "NUMBER" },
        lowPercent: { type: "NUMBER" },
        highPercent: { type: "NUMBER" },
        confidence: { type: "NUMBER" }
      },
      required: ["estimatedPercent", "lowPercent", "highPercent", "confidence"]
    },
    recommendation: {
      type: "STRING",
      enum: ["cut", "lean_bulk", "maintain", "recomp"]
    },
    recommendationLabel: { type: "STRING" },
    physiqueSummary: { type: "STRING" },
    rationale: { type: "STRING" },
    calorieTarget: { type: "NUMBER" },
    proteinGrams: { type: "NUMBER" },
    carbsGrams: { type: "NUMBER" },
    fatGrams: { type: "NUMBER" },
    weeklyScaleTarget: { type: "STRING" },
    dietPlan: {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING" },
        mealRules: {
          type: "ARRAY",
          items: { type: "STRING" }
        },
        sampleDay: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              meal: { type: "STRING" },
              foods: { type: "STRING" },
              macros: { type: "STRING" }
            },
            required: ["meal", "foods", "macros"]
          }
        }
      },
      required: ["summary", "mealRules", "sampleDay"]
    },
    workoutPlan: {
      type: "OBJECT",
      properties: {
        split: { type: "STRING" },
        weeklySchedule: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              day: { type: "STRING" },
              focus: { type: "STRING" },
              exercises: {
                type: "ARRAY",
                items: { type: "STRING" }
              }
            },
            required: ["day", "focus", "exercises"]
          }
        },
        cardio: { type: "STRING" },
        progression: { type: "STRING" }
      },
      required: ["split", "weeklySchedule", "cardio", "progression"]
    },
    safetyNotes: {
      type: "ARRAY",
      items: { type: "STRING" }
    }
  },
  required: [
    "bodyFat",
    "recommendation",
    "recommendationLabel",
    "physiqueSummary",
    "rationale",
    "calorieTarget",
    "proteinGrams",
    "carbsGrams",
    "fatGrams",
    "weeklyScaleTarget",
    "dietPlan",
    "workoutPlan",
    "safetyNotes"
  ]
};

// Safely parses AI JSON strings, stripping markdown and catching crashes.
function safeParseJSON(text) {
  try {
    return JSON.parse(text);
  } catch (directError) {
    try {
      const firstBrace = text.indexOf("{");
      const lastBrace = text.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace !== -1) {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1));
      }
      throw directError;
    } catch (error) {
      const truncated = text.length > 500 ? text.substring(0, 500) + "... [TRUNCATED]" : text;
      console.error("AI JSON Parse Error. Raw output was:", truncated);
      throw new Error("Invalid AI Response format.");
    }
  }
}

function buildDataUrl(imageBase64, mimeType) {
  return `data:${mimeType || "image/jpeg"};base64,${imageBase64}`;
}

const openAIImagePart = (image) => ({
  type: "image_url",
  image_url: { url: buildDataUrl(image.imageBase64, image.mimeType) }
});

const geminiImagePart = (image) => ({
  inlineData: { data: image.imageBase64, mimeType: image.mimeType || "image/jpeg" }
});

function geminiModelName(model) {
  return model.replace("gemini/", "");
}

function extractGeminiText(payload) {
  try {
    return payload.candidates[0].content.parts[0].text;
  } catch (e) {
    return "";
  }
}

async function callGeminiJson({ apiKey, model, instructions, parts, schema, maxOutputTokens }) {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModelName(model))}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: `${instructions}\n\nReturn JSON: ${JSON.stringify(schema)}` }, ...parts] }],
        generationConfig: { maxOutputTokens }
      })
    }
  );
  const payload = await response.json();
  const text = extractGeminiText(payload);
  return safeParseJSON(text);
}

async function callOpenAIJson({ apiKey, model, instructions, content, schema, schemaName, maxOutputTokens }) {
  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model,
    messages: [{ role: "system", content: instructions }, { role: "user", content }],
    response_format: { type: "json_schema", json_schema: { name: schemaName, schema, strict: true } },
    max_tokens: maxOutputTokens
  });
  return safeParseJSON(response.choices[0].message.content);
}

async function callGroqJson({ apiKey, model, instructions, content, schema, maxOutputTokens }) {
  let targetModel = model;
  const hasImages = Array.isArray(content) && content.some(c => c.type === "image_url");
  
  if (hasImages && (!targetModel || targetModel.includes("70b") || targetModel.includes("versatile"))) {
    targetModel = "llama-3.2-11b-vision-preview";
  }

  const enrichedInstructions = `${instructions}\n\nYou MUST return a valid JSON object strictly matching this schema: ${JSON.stringify(schema)}`;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { 
      "Content-Type": "application/json", 
      "Authorization": `Bearer ${apiKey}` 
    },
    body: JSON.stringify({ 
      model: targetModel, 
      messages: [
        { role: "system", content: enrichedInstructions }, 
        { role: "user", content: content }
      ], 
      response_format: { type: "json_object" }, 
      max_tokens: maxOutputTokens 
    })
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Groq API error: ${response.status}`);
  }
  
  const payload = await response.json();
  const rawContent = payload.choices[0].message.content;
  return safeParseJSON(rawContent);
}

async function callLocalAIJson({ instructions, content, schema, maxOutputTokens }) {
  const config = getAIConfig();
  console.log(`📡 [Local AI] Dispatching request to: ${config.localAiUrl}/chat/completions`);
  console.log(`📡 [Local AI] Target Model: ${config.localTextModel}`);
  
  // Format prompt and handle multimodal content (images)
  let messages = [
    { role: "system", content: `${instructions}\n\nSTRICT REQUIREMENT: Return ONLY a valid JSON object matching this schema: ${JSON.stringify(schema)}. Do not include any text before or after the JSON.` }
  ];

  if (Array.isArray(content)) {
    // If it's the standard OpenAI format with images
    messages.push({ role: "user", content: content });
  } else {
    messages.push({ role: "user", content: String(content) });
  }

  try {
    const response = await fetch(`${config.localAiUrl}/chat/completions`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": "Bearer lm-studio"
      },
      body: JSON.stringify({
        model: config.localTextModel,
        messages: messages,
        max_tokens: maxOutputTokens || 1000,
        temperature: 0.2 // Lower temp for more stable JSON
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ [Local AI] Server responded with error ${response.status}:`, errorText);
      throw new Error(`Local AI server error (${response.status})`);
    }

    const payload = await response.json();
    const rawContent = payload.choices[0].message.content;
    console.log("✅ [Local AI] Response received successfully.");
    return safeParseJSON(rawContent);
  } catch (err) {
    console.error("❌ [Local AI] Connection or parsing failed:", err.message);
    throw err;
  }
}

async function callAIJson({ instructions, openAIContent, schema, schemaName, maxOutputTokens }) {
  const config = getAIConfig();
  
  // 1. ALWAYS TRY LOCAL FIRST (User preference)
  try {
    return {
      result: await callLocalAIJson({
        instructions,
        content: openAIContent,
        schema,
        maxOutputTokens
      }),
      model: config.localTextModel,
      provider: "local"
    };
  } catch (localErr) {
    // 2. FALLBACK TO GROQ ONLY IF LOCAL FAILS OR IS OFFLINE
    console.warn("⚠️ LOCAL AI UNAVAILABLE OR FAILED, ATTEMPTING CLOUD FALLBACK:", localErr.message);
    
    const hasImages = Array.isArray(openAIContent) && openAIContent.some(c => c.type === "image_url");
    
    return {
      result: await callGroqJson({
        apiKey: config.groqApiKey,
        model: hasImages ? "llama-3.2-11b-vision-preview" : config.groqModel,
        instructions,
        content: openAIContent,
        schema,
        maxOutputTokens
      }),
      model: hasImages ? "llama-3.2-11b-vision-preview" : config.groqModel,
      provider: "groq"
    };
  }
}

async function callAIText({ instructions, prompt, forceLocal = false }) {
  const config = getAIConfig();
  
  // ALWAYS try local first for text-only, unless explicitly told otherwise or if it's already local
  try {
    const res = await fetch(`${config.localAiUrl}/chat/completions`, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": "Bearer lm-studio"
      },
      body: JSON.stringify({ 
        model: config.localTextModel, 
        messages: [
          { role: "system", content: instructions }, 
          { role: "user", content: prompt }
        ], 
        max_tokens: 1000 
      })
    });

    if (res.ok) {
      const payload = await res.json();
      const text = payload.choices?.[0]?.message?.content;
      return { text, model: config.localTextModel, provider: "local" };
    }
  } catch (err) {
    console.warn("⚠️ LOCAL AI UNAVAILABLE, FALLING BACK TO CLOUD:", err.message);
  }
  
  // Fallback to Groq if local fails
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Authorization": `Bearer ${config.groqApiKey}` },
    body: JSON.stringify({ 
      model: "llama-3.1-8b-instant", 
      messages: [
        { role: "system", content: instructions }, 
        { role: "user", content: prompt }
      ], 
      max_tokens: 1000 
    })
  });
  
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || "Groq API error");
  }

  const payload = await res.json();
  return { text: payload.choices[0].message.content, model: "llama-3.1-8b-instant", provider: "groq" };
}

function roundMacro(value) {
  const numberValue = Number(value);
  if (!Number.isFinite(numberValue)) return 0;
  return Math.max(0, Math.round(numberValue * 10) / 10);
}

function forceString(val) {
  if (typeof val === "string") return val;
  if (val === null || val === undefined) return "";
  if (typeof val === "object") {
    if (Array.isArray(val)) {
      if (typeof val[0] === "string") return val[0];
      return JSON.stringify(val[0]);
    }
    if (val.name) return val.name;
    if (val.label) return val.label;
    if (val.value) return String(val.value);
    return JSON.stringify(val);
  }
  return String(val);
}

function normalizeCoachPlan(plan) {
  if (!plan) return null;
  const bodyFat = plan.bodyFat || {};

  return {
    bodyFat: {
      estimatedPercent: roundMacro(bodyFat.estimatedPercent) || 15,
      lowPercent: roundMacro(bodyFat.lowPercent) || 12,
      highPercent: roundMacro(bodyFat.highPercent) || 18,
      confidence: Math.min(Math.max(roundMacro(bodyFat.confidence) || 0.5, 0), 1)
    },
    recommendation: forceString(plan.recommendation) || "recomp",
    recommendationLabel: forceString(plan.recommendationLabel) || "Recomposition",
    physiqueSummary: forceString(plan.physiqueSummary) || "Analysis complete.",
    rationale: forceString(plan.rationale) || "Balanced strategy based on metrics.",
    calorieTarget: Math.round(roundMacro(plan.calorieTarget)) || 2200,
    proteinGrams: Math.round(roundMacro(plan.proteinGrams)) || 150,
    carbsGrams: Math.round(roundMacro(plan.carbsGrams)) || 250,
    fatGrams: Math.round(roundMacro(plan.fatGrams)) || 60,
    weeklyScaleTarget: forceString(plan.weeklyScaleTarget) || "Steady progress.",
    dietPlan: {
      summary: forceString(plan.dietPlan?.summary) || "Macros calculated.",
      mealRules: Array.isArray(plan.dietPlan?.mealRules) 
        ? plan.dietPlan.mealRules.map(r => forceString(r)) 
        : [],
      sampleDay: Array.isArray(plan.dietPlan?.sampleDay) 
        ? plan.dietPlan.sampleDay.map(meal => ({
            meal: forceString(meal.meal),
            foods: forceString(meal.foods),
            macros: forceString(meal.macros)
          }))
        : []
    },
    workoutPlan: {
      split: forceString(plan.workoutPlan?.split) || "Resistance Training",
      weeklySchedule: Array.isArray(plan.workoutPlan?.weeklySchedule) 
        ? plan.workoutPlan.weeklySchedule.map(day => ({
            day: forceString(day.day),
            focus: forceString(day.focus),
            exercises: Array.isArray(day.exercises) ? day.exercises.map(ex => forceString(ex)) : []
          }))
        : [],
      cardio: forceString(plan.workoutPlan?.cardio) || "Moderate activity.",
      progression: forceString(plan.workoutPlan?.progression) || "Progressive overload."
    },
    safetyNotes: Array.isArray(plan.safetyNotes) ? plan.safetyNotes.map(n => forceString(n)) : []
  };
}

const scanFoodImage = asyncHandler(async (req, res) => {
  const image = { imageBase64: req.body.imageBase64, mimeType: req.body.mimeType };
  
  // Step 1: Vision Model -> Describe food
  // We use a broader instruction to ensure we get a solid description
  const visionResponse = await callAIJson({
    instructions: "You are a visual food identifier specialized in Global and Indian cuisine. Describe the food items, ingredients (like paneer, dal, chicken, spices), quantity, and preparation method (fried, roasted, curry) visible in the image. Output JSON with a 'description' field.",
    openAIContent: [{ type: "text", text: "Identify this food." }, openAIImagePart(image)],
    schema: { type: "OBJECT", properties: { description: { type: "STRING" } }, required: ["description"] },
    schemaName: "food_vision",
    maxOutputTokens: 500
  });

  const description = visionResponse.result?.description || "Mixed food item";

  // Step 2: 70B Model -> Exact Macros
  // This model is better at reasoning about portions and macro density
  const aiResponse = await callAIJson({
    instructions: "You are an expert nutritionist specialized in Indian and Global foods. Estimate the macros for the described food. If it looks like an Indian dish, use traditional recipe standards. Return strictly JSON matching the schema.",
    openAIContent: [{ type: "text", text: `Food Description: ${description}\n\nProvide the estimated macros. Provide a concise 'name'. Use '100g' or '1 piece' as 'serving'.` }],
    schema: macroSchema,
    schemaName: "food_scan",
    maxOutputTokens: 900
  });

  // Ensure result is clean
  const estimate = aiResponse.result || {};
  
  // Final safeguard for common missing fields
  if (!estimate.name) estimate.name = description.split(".")[0].substring(0, 30);
  if (estimate.calories === undefined) estimate.calories = 0;

  res.json({ 
    estimate: estimate, 
    model: aiResponse.model, 
    provider: aiResponse.provider,
    visualDescription: description 
  });
});

const generateBodyCoachPlan = asyncHandler(async (req, res) => {
  console.log("🛠️ [Strategy Builder] Request received from Commander:", req.user.name);
  const photos = Array.isArray(req.body.photos) ? req.body.photos : [];
  const profile = req.body.profile || {};
  const userProfile = req.user.toProfile();
  
  const dietPref = profile.dietPreference || userProfile.dietPreference || "veg";
  const dietRule = dietPref === "veg" 
    ? "STRICT VEGETARIAN. Focus on High-Protein Indian sources: Paneer, Soya, Lentils, Greek Yogurt. No meat/fish/eggs."
    : "Include lean proteins like Chicken, Fish, Egg whites along with Indian staples.";

  let visualSummary = "No photos provided. Assuming average physique.";
  
  if (photos.length > 0) {
    const visionContent = [{ type: "text", text: "ULTRA-HIGH PRECISION SCAN: You are a senior clinical anthropometrist. Conduct a forensic scan of the provided biomass. 1. Estimate body fat % with extreme realism. Do not underestimate. Evaluate costal visibility, abdominal separation (or lack thereof), and significant subcutaneous fat in the midsection, lower back (love handles), and chest. 2. If abdominal definition is blurred or non-existent, Body Fat MUST be estimated above 15-18%. 3. If iliac crest fat is visible, Body Fat MUST be above 20%. 4. Provide a clinical technical briefing." }];
    photos.forEach(p => visionContent.push(openAIImagePart(p)));
    
    // Step 1: Use Vision model just to get text description
    const visionResponse = await callAIJson({
      instructions: "SYSTEM ROLE: FORENSIC ANALYST. Output strict JSON with a single 'summary' field. Be clinical, realistic, and highly critical. Do not be overly optimistic about leanness.",
      openAIContent: visionContent,
      schema: { type: "OBJECT", properties: { summary: { type: "STRING" } }, required: ["summary"] },
      schemaName: "clinical_briefing",
      maxOutputTokens: 1000
    });
    visualSummary = visionResponse.result.summary;
  }

  const splitPref = profile.splitPreference || userProfile.splitPreference || "auto";
  const experience = profile.trainingExperience || userProfile.trainingExperience || "intermediate";
  const days = profile.availableDays || userProfile.availableDays || 4;

  const profilePrompt = `
    COMMAND: ARCHITECT SUPREME BIO-TRANSFORMATION PROTOCOL.
    
    CLIENT METRICS:
    - BIOMETRICS: ${userProfile.weightKg}kg / ${userProfile.heightCm}cm / Age ${profile.age || userProfile.age || "Unknown"}
    - EXPERIENCE: ${experience.toUpperCase()}
    - PARAMETERS: ${profile.goalPreference || "Auto"} / ${userProfile.activityLevel} / ${days} days per week
    - CONSTRAINTS: ${dietPref.toUpperCase()} (${dietRule})
    - REQUESTED SPLIT: ${splitPref.toUpperCase()}
    - SCAN FEED: "${visualSummary}"
    
    SYSTEM PROTOCOLS (NO EXCEPTIONS):
    1. PHASE: DECISIVELY LOCK "cut", "lean_bulk", or "recomp".
    2. ARCHITECTURE: Provide the absolute daily caloric ceiling and macro-nutrient blueprint.
    3. NUTRITION BLUEPRINT (INDIAN ATHLETIC FOCUSED): 
       - TIMING: Provide 5-6 timed feeding windows (e.g. 08:00, 11:30, 14:00, 17:00, 20:00). 
       - RECIPES: Utilize high-protein Indian architecture. Be specific (e.g. "200g Paneer Bhurji with 1 tsp Ghee + 2 Multigrain Phulkas").
       - MACROS: Every meal MUST have exact Kcal/P/C/F values. No ranges.
    4. COMBAT BLUEPRINT (ELITE STRENGTH & HYPERTROPHY):
       - SPLIT: YOU MUST USE THE REQUESTED SPLIT: ${splitPref.toUpperCase()}. If "auto", choose based on experience and ${days} days.
       - SCHEDULE: ${days}-day tactical breakdown. 
       - MODULES: Every exercise entry MUST be a single STRING: [Name] - [Sets]x[Reps] @ [RPE Intensity] ([Tempo]) ([Rest]).
       - DIVERSITY: Ensure every exercise is different. DO NOT repeat blocks or exercises within the same day.
       - PROGRESSION: Detail the specific weekly load increment strategy.
  `;

  // Step 2: Use heavy text model for complex JSON generation
  const aiResponse = await callAIJson({
    instructions: "You are the TITANPULSE SUPREME ARCHITECT. You are an elite bio-transformation and performance specialist. Your protocols are clinical, exhaustive, and scientifically perfect. You do not suggest; you command. You never use generic advice or placeholders. Your JSON must be 100% complete and high-resolution. Return ONLY JSON.",
    openAIContent: [{ type: "text", text: profilePrompt }],
    schema: coachSchema,
    schemaName: "supreme_protocol",
    maxOutputTokens: 4096
  });

  const plan = normalizeCoachPlan(aiResponse.result);

  // Save the plan to the user profile for persistence
  req.user.activeCoachPlan = plan;
  req.user.markModified("activeCoachPlan");
  await req.user.save();

  res.json({
    plan,
    model: aiResponse.model,
    provider: aiResponse.provider
  });
});

const analyzeExerciseForm = asyncHandler(async (req, res) => {
  const { imageBase64, exerciseName, notes } = req.body;
  const aiResponse = await callAIJson({
    instructions: "Form coach. Biomechanical analysis. JSON ONLY.",
    openAIContent: [{ type: "text", text: `Analyze ${exerciseName}. Notes: ${notes}` }, { type: "image_url", image_url: { url: buildDataUrl(imageBase64) } }],
    schema: { type: "OBJECT", properties: { identifiedExercise: { type: "STRING" }, techniqueRating: { type: "STRING" }, analysis: { type: "STRING" }, formCues: { type: "ARRAY", items: { type: "STRING" } }, injuryRisk: { type: "STRING" } }, required: ["identifiedExercise", "techniqueRating", "analysis", "formCues", "injuryRisk"] },
    schemaName: "form_audit",
    maxOutputTokens: 1000
  });
  res.json({ analysis: aiResponse.result, model: aiResponse.model, provider: aiResponse.provider });
});

const chatWithAssistant = asyncHandler(async (req, res) => {
  const { messages, imageBase64 } = req.query.messages ? req.query : req.body;
  const lastMsg = Array.isArray(messages) ? messages[messages.length - 1]?.content : (messages || "Hello");
  const userProfile = req.user.toProfile();
  
  const systemInstructions = `You are Golu AI, a world-class performance specialist and tactical advisor. 
  Your tone is professional, authoritative, clinically precise, and motivating. 
  User Metrics: ${JSON.stringify(userProfile)}. 
  Current Date: ${new Date().toISOString()}.
  Your goal is to provide high-resolution, science-based tactical advice. 
  If the user mentions their body fat estimation is wrong, explain that lighting and posture can affect AI telemetry, but you will help them calibrate the sensors. 
  If they ask about past workouts, remind them they can tap any log in the Combat tab to see detailed sets and reps.
  Always provide a 'GOLU-TIP' at the end of your response. 
  Provide high-protein Indian dietary architecture advice when applicable.`;

  // Use Groq for better personality/reasoning even for text
  if (!imageBase64) {
    try {
      const ai = await callAIText({ 
        instructions: systemInstructions, 
        prompt: lastMsg, 
        forceLocal: false 
      });
      return res.json({ reply: ai.text, model: ai.model, provider: ai.provider });
    } catch (err) {
      console.warn("⚠️ CHAT FAILED:", err.message);
      throw err;
    }
  }

  // VISION-BASED CHAT: Use Groq (Mandatory for images)
  const ai = await callAIJson({ 
    instructions: systemInstructions, 
    openAIContent: [
      { type: "text", text: lastMsg }, 
      { type: "image_url", image_url: { url: buildDataUrl(imageBase64) } }
    ], 
    schema: { type: "OBJECT", properties: { reply: { type: "STRING" } }, required: ["reply"] }, 
    schemaName: "chat", 
    maxOutputTokens: 1000 
  });
  
  res.json({ reply: ai.result.reply, model: ai.model, provider: ai.provider });
});

module.exports = { generateBodyCoachPlan, scanFoodImage, analyzeExerciseForm, chatWithAssistant, callAIText, callAIJson };
