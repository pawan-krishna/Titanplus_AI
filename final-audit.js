const TEST_USER = { email: 'commander@titanpulse.ai', password: 'password123' };
const BASE_URL = 'http://localhost:5000/api';

async function runFullAudit() {
  console.log("🚀 TITANPULSE AI FULL SYSTEM AUDIT STARTING...");
  
  try {
    // 1. LOGIN
    const authRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(TEST_USER)
    });
    const { token } = await authRes.json();
    if (!token) throw new Error("Auth Failure");
    console.log("✅ AUTH: PASSED");

    const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

    // 2. DASHBOARD
    const dashRes = await fetch(`${BASE_URL}/dashboard?date=2026-05-28`, { headers });
    if (dashRes.status !== 200) throw new Error("Dashboard Failure");
    console.log("✅ DASHBOARD: PASSED");

    // 3. LOG WATER
    const waterRes = await fetch(`${BASE_URL}/logs/water`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ amountMl: 500, date: new Date() })
    });
    if (waterRes.status !== 201) throw new Error("Water Log Failure");
    const { log: waterLog } = await waterRes.json();
    console.log("✅ WATER LOG: PASSED");

    // 4. DELETE WATER
    const delWaterRes = await fetch(`${BASE_URL}/logs/water/${waterLog._id}`, { method: 'DELETE', headers });
    if (delWaterRes.status !== 200) throw new Error("Water Delete Failure");
    console.log("✅ WATER DELETE: PASSED");

    // 5. FOOD SEARCH
    const foodSearchRes = await fetch(`${BASE_URL}/food/search?query=Paneer`, { headers });
    if (foodSearchRes.status !== 200) throw new Error("Food Search Failure");
    console.log("✅ FOOD DATABASE: PASSED");

    // 6. COACH STRATEGY
    const coachRes = await fetch(`${BASE_URL}/ai/body-coach`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ photos: [], profile: { age: 25, dietPreference: 'veg' } })
    });
    if (coachRes.status !== 200) {
      const errorData = await coachRes.json().catch(() => ({}));
      throw new Error(`AI Coach Failure: ${JSON.stringify(errorData)}`);
    }
    console.log("✅ AI COACH: PASSED");

    console.log("\n✨ AUDIT COMPLETE: ALL CRITICAL PATHS OPERATIONAL.");
  } catch (err) {
    console.error(`\n❌ AUDIT FAILED: ${err.message}`);
    process.exit(1);
  }
}

runFullAudit();
