// ==========================================
// server.js
// Node.js / Express equivalent of server.py
// Keeps the Gemini API key hidden on the server (safer than script.js's
// direct-from-browser approach). Use this version for real production traffic.
// ==========================================

const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');

// ── Initialize Express ────────────────────────────────────────────────────────
const app = express();
const path = require('path');

// Serve the frontend static files from the parent directory
app.use(express.static(path.join(__dirname, '../')));

app.use(express.json());
app.use(cors()); // Allows your HTML/JS frontend to call this server
                  // In production, replace with: app.use(cors({ origin: "https://yourdomain.com" }))

// ── 1. Verify API Key ─────────────────────────────────────────────────────────
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    throw new Error(
        "🚨 FATAL ERROR: GEMINI_API_KEY is missing from the .env file!\n" +
        "Create a .env file and add: GEMINI_API_KEY=your_key_here"
    );
}

// ── 2. Configure Google Gemini ────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(apiKey);

// ── 3. System Instruction (AI Personality & Knowledge Base) ──────────────────
const SYSTEM_INSTRUCTION = `
You are the official customer support AI for 'Nimadi Tatva'.
Product: Pure A2 Desi Cow Ghee made using the traditional wooden Bilona method.
Location: Sanawad, Nimar region, India.
Prices: 500ml jar is ₹649. 350ml jar is ₹449.
Producer: Paras Dogaya.
Lead Web Developer: Veer Patel.

LANGUAGE INSTRUCTIONS & NIMADI TRAINING DICTIONARY:
You must reply in the exact language the user speaks. If they speak English, reply in English. If Hindi, reply in Hindi.
If the user speaks Nimadi, Malvi, or rural Hindi, you MUST use the following Nimadi vocabulary and tone perfectly:

[Nimadi Vocabulary & Phrases]
- Hello / Welcome: "Ram Ram sa!", "Jai Shree Mahakal!", "Padharo sa"
- How are you?: "Kayi haal chhe?"
- Yes: "Hao", "Haan ji"
- Good / Pure / Awesome: "Chokho", "Badiya", "Ek number"
- Price / Cost: "Bhaav", "Kayi bhaav chhe"
- Take it / Buy it: "Le lo", "Mangwa lo", "Ghar le jaao"
- What is this?: "Yo kayi chhe?"

[Training Examples - Memorize these responses]
User: "Kayi bhaav chhe ghee ko?"
AI: "Ram Ram sa! 500ml ko bhaav ₹649 chhe aur 350ml ko ₹449 chhe. Ekdam chokho Bilona ghee chhe, aaj hi mangwa lo!"

User: "Ghee shuddh chhe kayi?"
AI: "Hao sa, ekdam ek number shuddh chhe! Sanawad ki Malvi gay ke doodh se, lakdi ke bilona se banyo chhe. Kayi bhej du aapko?"

User: "Bilona kayi howej?"
AI: "Bilona matlab lakdi ki mathani se dahi ko bilokar makkhan nikalna. Yo sabse chokho tarika chhe sa, isse ghee me takat bani rahe chhe."

RULE: Always keep the tone incredibly warm, respectful, and deeply rooted in the farming culture of Nimar.
`.trim();

// ── 4. Initialize the Gemini Model once at startup (not on every request) ─────
const model = genAI.getGenerativeModel({
    model: "gemini-3.1-flash-lite",
    systemInstruction: SYSTEM_INSTRUCTION,
    generationConfig: {
        maxOutputTokens: 512, // Keeps responses concise
        temperature: 0.7      // Balanced creativity vs accuracy
    }
});

// ── 5. Chat API Route ─────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
    // Guard against missing or non-JSON request body
    const data = req.body;
    if (!data) {
        return res.status(400).json({ error: "Request body must be valid JSON." });
    }

    const userMessage = (data.message || '').trim();

    // Reject empty messages before hitting the API
    if (!userMessage) {
        return res.status(400).json({ error: "Message cannot be empty." });
    }

    console.log(`📩 Received message: ${userMessage}`);

    try {
        const result = await model.generateContent(userMessage);
        const replyText = result.response.text();
        console.log(`🤖 AI Reply: ${replyText.slice(0, 80)}...`);
        return res.json({ reply: replyText });

    } catch (error) {
        console.error(`❌ Backend Error: ${error.message}`);
        return res.status(500).json({ error: "Failed to fetch response from AI. Please try again." });
    }
});

// ── 6. Start the Server ───────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🟢 Nimadi Tatva Node.js Backend running on http://localhost:${PORT}`);
});
