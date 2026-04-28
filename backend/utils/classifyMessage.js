const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY, {
  apiVersion: "v1beta"
});

const model = genAI.getGenerativeModel({ 
  model: "gemini-2.0-flash",
  generationConfig: {
    responseMimeType: "application/json",
    temperature: 0,
  }
});

async function classifyMessage(text) {
  const now = new Date();
  const currentTime = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit'});

  try {
    const prompt = `
Analyze: "${text}"
Current Time (24h format): ${currentTime}
Your goal is to decide if the user is actually setting a NEW task or just chatting/venting.

Categories:
1. "task": Only if they say they WILL do something (e.g., "I will study", "Remind me to fix code"). 
2. "chat": Greetings, insults, random words ("hush", "damn", "jojo", "u r the reason").
3. "excuse": Reasons for not working ("I'm tired", "going to sleep").
Rules:
1. "I am going to sleep", "I'm tired", "taking rest" = "excuse".
2. If "task", calculate minutes_from_now. 
   Example: If Current Time is 11:30 and task is "at 14:00", minutes_from_now is 150.
3. If no time is mentioned, return 60.
4. If time mentioned is in the past, assume it's for the next day (+1440 mins).

Return ONLY JSON: {"type": "task", "confidence": 0.9, "minutes_from_now": 150}
`;

    const result = await model.generateContent({
      contents: [{ parts: [{ text: prompt }] }]
    });

    const responseText = result.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    
    // Gemini might return JSON wrapped in markdown ```json ... ``` blocks
    const cleanedText = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(cleanedText);

  } catch (err) {
    console.error("Gemini Error:", err.message);
    return { type: "chat", confidence: 0.5, minutes_from_now: 0 };
  }
}

module.exports = classifyMessage;