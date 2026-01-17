

import Groq from "groq-sdk";

const groq = new Groq({
  apiKey: process.env.NEXT_PUBLIC_GROQ_API_KEY,
  dangerouslyAllowBrowser: true,
});

export const chatSession = {
  sendMessage: async (prompt) => {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile", // or "mixtral-8x7b-32768"
      messages: [
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2000,
    });

    // Mimic Gemini response structure
    return {
      response: {
        text: () => completion.choices[0].message.content
      }
    };
  }
};