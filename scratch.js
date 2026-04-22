const GEMINI_API_KEY = "AIzaSyA8V1RZDFlbYGJ16npO3XMbt7K9JOtk5UA";
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent";

async function test() {
  const prompt = "test";
  try {
    const response = await fetch(`${GEMINI_API_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
          ]
        }],
        generationConfig: {
          temperature: 0.4,
          response_mime_type: "application/json"
        }
      })
    });
    const d = await response.json();
    console.log(JSON.stringify(d, null, 2));
  } catch (e) {
    console.error("fetch failed", e);
  }
}
test();
