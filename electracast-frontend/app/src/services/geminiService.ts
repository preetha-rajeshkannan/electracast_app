import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";

const genAI = new GoogleGenerativeAI(API_KEY);

export const generatePodcastContent = async (description: string) => {
    if (!API_KEY) {
        throw new Error("Gemini API Key is not configured in .env");
    }

    // These models were validated via the models list API for this specific key
    const modelsToTry = ["gemini-2.0-flash", "gemini-flash-latest", "gemini-pro-latest", "gemini-2.0-flash-lite"];
    let lastError: any = null;

    for (const modelId of modelsToTry) {
        try {
            console.log(`Attempting generation with model: ${modelId}`);
            const model = genAI.getGenerativeModel({ model: modelId });

            const prompt = `
            You are a professional podcast content creator. 
            Based on the following episode description, generate 3 things:
            1. A catchy and professional Title.
            2. A concise and engaging Description (max 3 sentences).
            3. A list of 5 relevant Hashtags.

            Episode Description: "${description}"

            Return the response ONLY in the following JSON format:
            {
                "title": "Generated Title Here",
                "description": "Generated Description Here",
                "hashtags": "#tag1 #tag2 #tag3 #tag4 #tag5"
            }
            `;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text();

            const cleanedResponse = responseText.replace(/```json|```/g, "").trim();
            return JSON.parse(cleanedResponse);
        } catch (error: any) {
            console.warn(`Model ${modelId} failed:`, error.message);
            lastError = error;
            // Handle specific errors like 429 (Rate Limit) if needed
            continue;
        }
    }

    throw new Error(`AI Generation failed. This usually means the models are overloaded or the API key has restrictions. Error: ${lastError?.message}`);
};
