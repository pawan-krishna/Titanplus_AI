const FoodDefinition = require("../models/FoodDefinition");
const FoodLog = require("../models/FoodLog");
const asyncHandler = require("../utils/asyncHandler");

const { callAIJson } = require("./aiController");

// Utility to parse OpenFoodFacts response
function parseOFFProduct(product) {
  if (!product || !product.nutriments) return null;
  const n = product.nutriments;
  return {
    name: product.product_name || "Unknown Food",
    calories: n["energy-kcal_100g"] || Math.round((n["energy_100g"] || 0) / 4.184) || 0,
    protein: n["proteins_100g"] || 0,
    carbs: n["carbohydrates_100g"] || 0,
    fat: n["fat_100g"] || 0,
    serving: "100g",
    source: "openfoodfacts"
  };
}

const searchFood = asyncHandler(async (req, res) => {
  const { query } = req.query;

  if (!query) {
    res.status(400);
    throw new Error("Search query is required.");
  }

  const normalizedQuery = query.toLowerCase().trim();

  // 1. Fetch from Local Custom Database (Prioritize "Starts With")
  const dbResults = await FoodDefinition.find({
    name: { $regex: new RegExp(normalizedQuery, "i") }
  }).limit(20);
  
  const mappedDbResults = dbResults.map(r => ({ ...r.toObject(), source: "local" }));
  
  // Sort local results to bring "starts with" to the top
  mappedDbResults.sort((a, b) => {
    const aStarts = a.name.toLowerCase().startsWith(normalizedQuery);
    const bStarts = b.name.toLowerCase().startsWith(normalizedQuery);
    if (aStarts && !bStarts) return -1;
    if (!aStarts && bStarts) return 1;
    return a.name.length - b.name.length; // Shorter names first
  });

  let offResults = [];
  // Skip external APIs for single-character searches to prevent noise and slow response
  if (normalizedQuery.length > 1) {
    try {
      // 2. Fetch from OpenFoodFacts (Try India first, then Global)
      const tryOFF = async (isIndia) => {
        const indiaTag = isIndia ? "&tagtype_0=countries&tag_contains_0=contains&tag_0=india" : "";
        const offUrl = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(normalizedQuery)}&search_simple=1&action=process&json=1&page_size=10${indiaTag}`;
        const offRes = await fetch(offUrl);
        const contentType = offRes.headers.get("content-type");
        
        if (offRes.ok && contentType && contentType.includes("application/json")) {
          const offData = await offRes.json();
          if (offData.products) {
            return offData.products
              .map(parseOFFProduct)
              .filter(p => p !== null && p.calories > 0);
          }
        } else if (!offRes.ok) {
          console.warn(`OpenFoodFacts Search Failed (Status ${offRes.status}) for ${isIndia ? 'India' : 'Global'}.`);
        }
        return [];
      };

      offResults = await tryOFF(true); // Try India
      if (offResults.length === 0) {
        offResults = await tryOFF(false); // Fallback to Global
      }
    } catch (err) {
      console.error("OpenFoodFacts Search Error:", err.message);
    }
  }

  // 3. AI Fallback: If results are very low or it's a known brand search with no hits
  let aiResults = [];
  const isChainSearch = /burger king|mcdonald|subway|starbucks|domino|kfc|pizza hut/i.test(normalizedQuery);
  
  if (normalizedQuery.length > 1 && (mappedDbResults.length + offResults.length < 2 || (isChainSearch && offResults.length < 3))) {
    try {
      const aiResponse = await callAIJson({
        instructions: "You are a comprehensive global and Indian food database, including restaurant chains. Provide nutritional information for the searched item. If it's a chain like Burger King or McDonald's, provide their standard menu items. Provide EXACT macros per 100g or per standard serving. Return an array of up to 5 relevant items in JSON.",
        openAIContent: [{ type: "text", text: `Search Query: ${normalizedQuery}. Provide macros.` }],
        schema: {
          type: "OBJECT",
          properties: {
            results: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  name: { type: "STRING" },
                  calories: { type: "NUMBER" },
                  protein: { type: "NUMBER" },
                  carbs: { type: "NUMBER" },
                  fat: { type: "NUMBER" },
                  serving: { type: "STRING" }
                },
                required: ["name", "calories", "protein", "carbs", "fat", "serving"]
              }
            }
          },
          required: ["results"]
        },
        schemaName: "food_search_fallback",
        maxOutputTokens: 1000
      });
      if (aiResponse.result && Array.isArray(aiResponse.result.results)) {
        aiResults = aiResponse.result.results.map(r => ({ ...r, source: "ai_global" }));
      }
    } catch (aiErr) {
      console.error("AI Search Fallback Failed:", aiErr.message);
    }
  }

  // 4. Merge and deduplicate (by Name + Source to show variety)
  const combined = [...mappedDbResults, ...offResults, ...aiResults];
  const unique = [];
  const seen = new Set();
  
  for (const item of combined) {
    const key = `${item.name.toLowerCase()}-${item.source}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(item);
    }
  }
  
  res.json({ 
    results: unique.slice(0, 20), 
    source_counts: {
      local: mappedDbResults.length,
      off: offResults.length,
      ai: aiResults.length
    }
  });
});

const scanBarcode = asyncHandler(async (req, res) => {
  const { barcode } = req.params;

  if (!barcode) {
    res.status(400);
    throw new Error("Barcode is required.");
  }

  try {
    const offRes = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    const offData = await offRes.json();

    if (offData.status === 1 && offData.product) {
      const parsed = parseOFFProduct(offData.product);
      if (parsed) {
        return res.json({ result: parsed });
      }
    }
    
    res.status(404);
    throw new Error("Food not found in database for this barcode.");
  } catch (err) {
    console.error("Barcode Lookup Error:", err.message);
    res.status(404);
    throw new Error("Barcode lookup failed. Product may not exist.");
  }
});

const createFood = asyncHandler(async (req, res) => {
  const { name, calories, protein, carbs, fat, serving } = req.body;
  if (!name || !calories) {
    res.status(400);
    throw new Error("Name and calories are required.");
  }
  
  const food = await FoodDefinition.create({
    name: name.trim(),
    calories: Number(calories),
    protein: Number(protein || 0),
    carbs: Number(carbs || 0),
    fat: Number(fat || 0),
    serving: serving || "100g",
    user: req.user._id
  });
  
  res.status(201).json({ message: "Food saved to database.", food });
});

const getFrequentFoods = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const frequent = await FoodLog.aggregate([
    { $match: { user: userId } },
    { $sort: { createdAt: -1 } },
    {
      $group: {
        _id: "$name",
        count: { $sum: 1 },
        calories: { $first: "$calories" },
        protein: { $first: "$protein" },
        carbs: { $first: "$carbs" },
        fat: { $first: "$fat" },
        servingStr: { $first: "$serving" }
      }
    },
    { $sort: { count: -1 } },
    { $limit: 8 }
  ]);

  const normalized = frequent.map(f => {
    let multiplier = 1;
    // Attempt to extract numeric weight from strings like "250g"
    const match = String(f.servingStr || "").match(/(\d+(\.\d+)?)g$/);
    if (match) {
      const weight = parseFloat(match[1]);
      if (weight > 0) multiplier = 100 / weight;
    }
    
    return {
      name: f._id,
      calories: Math.round(f.calories * multiplier),
      protein: Math.round(f.protein * multiplier * 10) / 10,
      carbs: Math.round(f.carbs * multiplier * 10) / 10,
      fat: Math.round(f.fat * multiplier * 10) / 10,
      serving: "100", // Passing numeric string for the frontend field
      source: "history"
    };
  });

  res.json({ results: normalized });
});

module.exports = {
  searchFood,
  scanBarcode,
  createFood,
  getFrequentFoods
};
