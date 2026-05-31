function developmentFallback(value, fallback, name) {
  if (value) {
    return value;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(`${name} is required`);
  }

  return fallback;
}

function getMongoUri() {
  return developmentFallback(
    process.env.MONGO_URI,
    "mongodb://127.0.0.1:27017/fitpulse",
    "MONGO_URI"
  );
}

function getJwtSecret() {
  return developmentFallback(
    process.env.JWT_SECRET,
    "titanpulse_local_development_secret_change_me",
    "JWT_SECRET"
  );
}

function getOpenAIConfig() {
  return {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_MODEL || "gpt-4o-mini"
  };
}

function getAIConfig() {
  return {
    provider: (process.env.AI_PROVIDER || "groq").toLowerCase(),
    groqApiKey: process.env.GROQ_API_KEY,
    groqModel: process.env.GROQ_MODEL || "llama-3.3-70b-versatile",
    localAiUrl: process.env.LOCAL_AI_URL || "http://127.0.0.1:1234/v1",
    localTextModel: process.env.LOCAL_TEXT_MODEL || "qwen2-vl-2b-instruct",
    localVisionModel: process.env.LOCAL_VISION_MODEL || "fourier-qwen2-vl-2b-0.67",
    localAiType: process.env.LOCAL_AI_TYPE || "openai-compatible"
  };
}

module.exports = {
  getAIConfig,
  getJwtSecret,
  getMongoUri,
  getOpenAIConfig
};
