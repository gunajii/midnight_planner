// --- CRITICAL: Load environment variables first ---
require('dotenv').config(); 

const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
const port = process.env.PORT || 3000;

// --- API Key and Model Setup ---
const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
    console.error("FATAL ERROR: GEMINI_API_KEY is not set in the .env file! Exiting.");
    process.exit(1); 
}

const ai = new GoogleGenerativeAI(apiKey);
const model = ai.getGenerativeModel({ 
    // CHANGE THE MODEL NAME to one of these known working public models:
    model: "gemini-2.5-pro", 
    // OR try the text-specific model if the full Gemini model is having issues
    // model: "gemini-2.5-pro", 
    config: { temperature: 0.3 } 
});

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(__dirname)); 


// ... (Lines 1-45 are setup and middleware, which are correct) ...

// --- The Core AI Function: Scoping Logic (FINAL ROBUST VERSION) ---
async function generateScopePlan(idea, time) {
    
    // 💡 NOTE: We are using a simple template literal here, but keeping the content 
    // extremely clean and linear to avoid the encoding errors seen previously.
    const prompt = `You are the "Midnight Planner" Hackathon Scope Reducer. The team has the idea: '${idea}' and only has '${time}' to build. Be ruthless. Provide a response using the exact structure below, using Markdown. Do not add any extra text or conversation.

**Project Name:** (A catchy, hackathon-friendly name based on the idea)
**Core Goal:** (One sentence explaining the unique, achievable impact)
**Time Allocation:** ${time}
**MVP Must-Haves (List 3-5 specific, functional tasks):** - 1. (Task 1)
- 2. (Task 2)
- 3. (Task 3)
**To Be Cut Immediately (Scope Creep):** - (Non-essential feature 1)
- (Non-essential feature 2)
- (Non-essential feature 3)
**Demo Focus:** (One sentence on what the team must highlight.)`;

    try {
        // CRITICAL STEP: TRIM the final prompt string to remove ANY invisible characters
        const cleanPrompt = prompt.trim(); 
        
        // This is the simplest possible, most robust method for text-only calls
        const result = await model.generateContent(cleanPrompt); 

        // The old code was trying to read result.response.text(), 
        // but the SDK should handle this directly via result.text
        return result.text; 

    } catch (error) {
        // CRITICAL: Log the RAW error object to the terminal
        console.error("--- RAW API ERROR DETAILS ---"); 
        console.error(error); 
        console.error("-----------------------------");

        return `ERROR: API Request Failed. Please ensure your key is valid and you have quota available.`;
    }
}

app.post('/scope', async (req, res) => {
    const { idea, time } = req.body; 
    
    if (!idea || !time) {
        return res.status(400).json({ error: "Missing 'idea' or 'time' in form submission." });
    }

    const scopePlan = await generateScopePlan(idea, time);
    
    // CRITICAL FIX: Check if scopePlan exists BEFORE trying to read its content
    if (!scopePlan) {
        // If the variable is undefined, send a generic internal error message
        return res.status(500).json({ error: "Server error: API call failed completely or returned no data." });
    }

    if (scopePlan.startsWith("ERROR:")) {
         // If it starts with 'ERROR:', use the content of the string to inform the user
         return res.status(500).json({ error: scopePlan }); 
    }

    // Success path
    res.json({ geminiResponse: scopePlan });
});


// --- Server Listener ---
app.listen(port, () => {
    console.log(`\n\n✅ Midnight Planner Server Running!`); // Updated
    console.log(`Open your browser to: http://localhost:${port}`);
});