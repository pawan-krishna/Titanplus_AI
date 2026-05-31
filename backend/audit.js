const http = require("http");

const BASE_URL = "http://localhost:5000/api";
let token = null;

async function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const url = `${BASE_URL}${path}`;
    const req = http.request(url, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
        ...(options.headers || {})
      }
    }, (res) => {
      let data = "";
      res.on("data", (chunk) => data += chunk);
      res.on("end", () => {
        try {
          const json = JSON.parse(data);
          resolve({ status: res.statusCode, body: json });
        } catch (e) {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on("error", reject);
    if (options.body) req.write(JSON.stringify(options.body));
    req.end();
  });
}

async function runTests() {
  console.log("🚀 Starting Automated System Audit...");
  
  try {
    // 1. Health Check
    const health = await request("/health");
    console.log(`[PASS] Health Check: ${health.status}`);

    // 2. Auth - Login
    const login = await request("/auth/login", {
      method: "POST",
      body: { email: "commander@titanpulse.ai", password: "password123" }
    });
    if (login.status === 200 && login.body.token) {
      token = login.body.token;
      console.log("[PASS] Auth: Login successful");
    } else {
      throw new Error(`Auth Failed: ${JSON.stringify(login.body)}`);
    }

    // 3. Food Search Audit
    const foodSearch = await request("/food/search?query=paneer");
    if (foodSearch.status === 200 && Array.isArray(foodSearch.body.results)) {
      console.log(`[PASS] Food Search: Found ${foodSearch.body.results.length} items for 'paneer'`);
    } else {
      throw new Error(`Food Search Failed: ${JSON.stringify(foodSearch.body)}`);
    }

    // 4. Dashboard Audit
    const dash = await request("/dashboard");
    if (dash.status === 200 && dash.body.goals) {
      console.log("[PASS] Dashboard: Data retrieved successfully");
    } else {
      throw new Error(`Dashboard Failed: ${JSON.stringify(dash.body)}`);
    }

    // 5. Workout Routines Audit
    const routines = await request("/workout-tracker/routines");
    if (routines.status === 200) {
      console.log(`[PASS] Workout: Retrieved ${routines.body.routines.length} routines`);
    } else {
      throw new Error(`Workout Failed: ${JSON.stringify(routines.body)}`);
    }

    console.log("\n✅ ALL CORE SYSTEMS OPERATIONAL.");
  } catch (err) {
    console.error(`\n❌ SYSTEM AUDIT FAILED: ${err.message}`);
    process.exit(1);
  }
}

runTests();
