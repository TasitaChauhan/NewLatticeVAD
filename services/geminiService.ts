
import { GoogleGenAI, Type } from "@google/genai";
import { DetectionRequest, DetectionResponse, Language, Classification } from "../types";
import { SYSTEM_INSTRUCTION } from "../constants";

export class GeminiService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  async analyzeVoice(request: DetectionRequest): Promise<DetectionResponse> {
    try {
      const aiInstance = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
      
      const response = await aiInstance.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: [
          {
            parts: [
              {
                inlineData: {
                  mimeType: 'audio/mp3',
                  data: request.audioBase64
                }
              },
              {
                text: `Classify this audio sample. The known spoken language is: ${request.language}. Use this as context only. Do NOT perform language detection. Return the same language in the response.`
              }
            ]
          }
        ],
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              status: { type: Type.STRING },
              language: { type: Type.STRING },
              classification: { type: Type.STRING },
              confidenceScore: { type: Type.NUMBER },
              explanation: { type: Type.STRING }
            },
            required: ["status", "language", "classification", "confidenceScore", "explanation"]
          }
        }
      });

      const resultText = response.text || '';
      const parsed = JSON.parse(resultText);
      
      // Strict validation of echoing the language
      return {
        status: parsed.status === 'success' ? 'success' : 'error',
        language: request.language, // Enforce request language in response mapping
        classification: parsed.classification as Classification,
        confidenceScore: parsed.confidenceScore,
        explanation: parsed.explanation
      };
    } catch (error: any) {
      console.error("Gemini Analysis Error:", error);
      return {
        status: 'error',
        language: request.language,
        classification: Classification.HUMAN,
        confidenceScore: 0,
        explanation: "Analysis failed",
        message: error.message || "Unknown error during processing"
      } as any;
    }
  }
}

export const geminiService = new GeminiService();

// Call an external tester endpoint (hosted on Render or similar).
export async function analyzeViaEndpoint(apiKey: string, endpoint: string, request: DetectionRequest): Promise<DetectionResponse> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey || ''
      },
      body: JSON.stringify(request),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Endpoint returned ${res.status}: ${text}`);
    }

    const parsed = await res.json();

    // Basic normalization to the same DetectionResponse shape
    return {
      status: parsed.status === 'success' ? 'success' : 'error',
      language: parsed.language || request.language,
      classification: parsed.classification as any,
      confidenceScore: typeof parsed.confidenceScore === 'number' ? parsed.confidenceScore : (parsed.confidenceScore ? Number(parsed.confidenceScore) : 0),
      explanation: parsed.explanation || parsed.message || ''
    } as DetectionResponse;
  } catch (error: any) {
    console.error('External Endpoint Error:', error);
    return {
      status: 'error',
      language: request.language,
      classification: Classification.HUMAN,
      confidenceScore: 0,
      explanation: error.message || 'Failed to call external endpoint'
    } as any;
  }
}
