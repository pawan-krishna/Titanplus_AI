const BASE_URL = 'http://localhost:5000/api';
let token = '';

async function test() {
  console.log('🚀 Starting Automation Test...');

  try {
    // 1. Auth Test
    console.log('📡 Testing Auth...');
    const authRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'commander@titanpulse.ai', password: 'password123' })
    });
    const authData = await authRes.json();
    if (!authData.token) {
      console.error('Auth Error Body:', authData);
      throw new Error('Auth failed: No token received');
    }
    token = authData.token;
    console.log('✅ Auth Success');

    // 2. Dashboard Test
    console.log('📡 Testing Dashboard...');
    const dashRes = await fetch(`${BASE_URL}/dashboard?date=2026-05-28`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (dashRes.status !== 200) throw new Error(`Dashboard failed: ${dashRes.status}`);
    console.log('✅ Dashboard Success');

    // 3. AI Strategy Test (Mocked or real)
    console.log('📡 Testing Strategy Generation (Dry Run)...');
    const stratRes = await fetch(`${BASE_URL}/ai/body-coach`, {
      method: 'POST',
      headers: { 
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json' 
      },
      body: JSON.stringify({
        photos: [],
        profile: { age: 25, availableDays: 4, dietPreference: 'veg' }
      })
    });
    if (stratRes.status !== 200) {
      const error = await stratRes.json();
      throw new Error(`Strategy failed: ${JSON.stringify(error)}`);
    }
    console.log('✅ Strategy Success');

    // 4. Food Search Test
    console.log('📡 Testing Food Search...');
    const foodRes = await fetch(`${BASE_URL}/food/search?query=Paneer`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const foodData = await foodRes.json();
    if (!foodData.results || foodData.results.length === 0) throw new Error('Food search failed: No results');
    console.log('✅ Food Search Success');

    console.log('✨ ALL SYSTEMS OPERATIONAL');
  } catch (err) {
    console.error('❌ TEST FAILED:', err.message);
    process.exit(1);
  }
}

test();
