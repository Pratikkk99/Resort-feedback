import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult, GestureType } from "../types";

const API_KEY = process.env.API_KEY || '';

// Mock fallback if no API key is present for demo purposes
const mockAnalyze = (text: string, gesture: GestureType): AnalysisResult => {
  const isPositive = text.toLowerCase().includes('good') || text.toLowerCase().includes('great') || gesture === GestureType.THUMBS_UP;
  return {
    sentimentScore: isPositive ? 0.8 : -0.4,
    keywords: ['mock', 'analysis', 'demo'],
    suggestedReply: "Thank you for your feedback! We appreciate your visit to Blue Beach Resort.",
    flagPriority: !isPositive
  };
};

export const analyzeFeedback = async (
  fullText: string,
  gesture: GestureType
): Promise<AnalysisResult> => {
  if (!API_KEY) {
    console.warn("Gemini API Key missing. Using mock analysis.");
    return new Promise(resolve => setTimeout(() => resolve(mockAnalyze(fullText, gesture)), 1500));
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    
    const prompt = `
      Analyze the following guest feedback for Blue Beach Resort.
      
      Feedback Text: "${fullText}"
      Gesture Detected: "${gesture}" (THUMBS_UP adds positivity, THUMBS_DOWN adds negativity, WAVE is neutral).

      Return a JSON object with:
      - sentimentScore: number between -1.0 (very negative) and 1.0 (very positive).
      - keywords: array of strings (max 5 key topics).
      - suggestedReply: A professional, polite response from the resort management.
      - flagPriority: boolean (true if sentiment is below -0.5 or contains urgent safety/hygiene issues).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentimentScore: { type: Type.NUMBER },
            keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedReply: { type: Type.STRING },
            flagPriority: { type: Type.BOOLEAN },
          }
        }
      }
    });

    const textResponse = response.text;
    if (!textResponse) throw new Error("No response from Gemini");
    
    return JSON.parse(textResponse) as AnalysisResult;

  } catch (error) {
    console.error("Gemini analysis failed:", error);
    return mockAnalyze(fullText, gesture);
  }
};

export const generateQueryResponse = async (queryText: string): Promise<string> => {
  if (!API_KEY) {
     return new Promise(resolve => setTimeout(() => resolve("Thank you for your query. A staff member will be with you shortly (Mock AI Response)."), 1000));
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `You are the Concierge AI at Blue Beach Resort, a luxury beachside hotel. 
      Answer the following guest query professionally, briefly, and helpfully.
      If it requires physical action (like towels), say you have dispatched a team member.
      
      Guest Query: "${queryText}"`
    });
    return response.text || "I have received your request and notified the front desk.";
  } catch (e) {
    console.error("AI Query Gen Failed", e);
    return "Service unavailable. Request logged for manual review.";
  }
};

export const getRealTimeSuggestion = async (currentText: string, category: string): Promise<string | null> => {
  if (!currentText || currentText.length < 5) return null;
  
  // Very simplistic mock for demo speed, real app would debounce call Gemini
  if (!API_KEY) {
    const suggestions = [
      "Would you like to mention the staff friendliness?",
      "How was the cleanliness of the room?",
      "Did you enjoy the view?",
      "Was the service speed okay?"
    ];
    return suggestions[Math.floor(Math.random() * suggestions.length)];
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `The user is typing feedback about ${category} for a hotel. 
      They wrote: "${currentText}".
      Suggest one short question (max 6 words) to prompt them for more detail. 
      Example: "How was the bed comfort?"`
    });
    return response.text;
  } catch {
    return null;
  }
};