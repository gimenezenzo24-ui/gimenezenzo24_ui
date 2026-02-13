
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function getTacticalAdvice(score: number, wave: number, hp: number): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are a military commander providing tactical advice to a lone soldier fighting waves of zombies.
      Current Situation: Wave ${wave}, Score ${score}, HP ${hp}/100.
      Provide one short, gritty, motivational piece of advice (max 15 words).`,
    });
    return response.text || "Keep firing, soldier! No retreat!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Survive at all costs.";
  }
}
