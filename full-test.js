const fetch = require('node-fetch');

const BASE_URL = 'http://192.168.29.201:5000/api';
const TEST_USER = { email: 'commander@titanpulse.ai', password: 'password123' };

async function runTests() {
  console.log("🛡️ COMMAND SYSTEM: INITIALIZING AUTOMATION SEQUENCE...");
  let token = '';

  try {
    // 1. Auth Login
    console.log("📡 SIGNAL: Testing Auth Login...");
    const authRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TEST_USER)
    });
    const authData = await authRes.json();
    if (!authData.token) throw new Error("Auth failed: Token not found in response");
    token = authData.token;
    console.log("✅ AUTHENTICATED: Token secured.");

    // 2. Fetch Dashboard
    console.log("📡 SIGNAL: Testing Dashboard Telemetry...");
    const dashRes = await fetch(`${BASE_URL}/dashboard?date=2026-05-28`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (dashRes.status !== 200) throw new Error(`Dashboard fetch failed with status ${dashRes.status}`);
    console.log("✅ TELEMETRY: Dashboard operational.");

    // 3. AI Coach Strategy (Dry Run)
    console.log("📡 SIGNAL: Testing AI Strategy Pipeline...");
    const aiRes = await fetch(`${BASE_URL}/ai/body-coach`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        photos: [],
        profile: { age: 30, availableDays: 5, dietPreference: 'non-veg' }
      })
    });
    if (aiRes.status !== 200) {
        const errorData = await aiRes.json();
        throw new Error(`AI Pipeline Error: ${JSON.stringify(errorData)}`);
    }
    console.log("✅ INTELLIGENCE: Strategy generation active.");

    // 4. Food Search
    console.log("📡 SIGNAL: Testing Global Food Database...");
    const foodRes = await fetch(`${BASE_URL}/food/search?query=Biryani`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const foodData = await foodRes.json();
    if (!foodData.results) throw new Error("Food search failed: No results array");
    console.log(`✅ DATABASE: Found ${foodData.results.length} items for 'Biryani'.`);

    console.log("\n✨ ALL SYSTEMS GREEN: VITA-FORGE CORE IS STABLE.");
  } catch (err) {
    console.error(`\n❌ SYSTEM CRITICAL: ${err.message}`);
    process.exit(1);
  }
}

runTests();
