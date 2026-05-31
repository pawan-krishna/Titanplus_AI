const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

async function testLocalVision() {
  const url = "http://127.0.0.1:1234/v1/chat/completions";
  const model = "moondream2";

  console.log(`🚀 TESTING LOCAL VISION: ${model}`);
  console.log(`📡 Sending to: ${url}\n`);

  // 1x1 Green Pixel Base64
  const greenPixel = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8z8BQDAAFIQGFf2fL7AAAAABJRU5ErkJggg==";

  const body = {
    model: model,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: "What is the color of this 1-pixel image? Respond with one word only." },
          {
            type: "image_url",
            image_url: {
              url: `data:image/png;base64,${greenPixel}`
            }
          }
        ]
      }
    ],
    temperature: 0.1,
    max_tokens: 50
  };

  try {
    const start = Date.now();
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    const duration = (Date.now() - start) / 1000;
    const payload = await response.json();

    if (response.ok) {
      console.log(`✅ LOCAL VISION SUCCESS! (Took ${duration}s)`);
      console.log(`🤖 Golu (Local) says: "${payload.choices[0].message.content.trim()}"`);
      
      if (payload.choices[0].message.content.toLowerCase().includes("green")) {
        console.log("🎯 ACCURACY: PERFECT.");
      } else {
        console.log("⚠️ ACCURACY: The model responded but didn't identify the color correctly.");
      }
    } else {
      console.log(`❌ LOCAL SERVER ERROR: ${response.status}`);
      console.log(JSON.stringify(payload, null, 2));
    }
  } catch (err) {
    console.error(`❌ CONNECTION FAILED: ${err.message}`);
    console.log("\n💡 ENSURE:");
    console.log("1. LM Studio is OPEN.");
    console.log("2. The Local Server tab (<-> icon) has 'Start Server' clicked.");
    console.log("3. A Vision Model (like Moondream2) is LOADED at the top.");
  }
}

testLocalVision();
