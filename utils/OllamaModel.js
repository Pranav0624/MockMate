// utils/OllamaModel.js

export const chatSession = {
  sendMessage: async (prompt) => {
    try {
      const response = await fetch("http://localhost:11434/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama3.2:1b", // or "llama2", "mistral", etc.
          prompt: prompt,
          stream: false,
          format: "json", // Ensures Ollama returns valid JSON
        }),
      });

      const data = await response.json();
      
      // We return an object that mimics the Gemini response structure 
      // so you don't have to change much in your component.
      return {
        response: {
          text: () => data.response,
        },
      };
    } catch (error) {
      console.error("Ollama Error:", error);
      throw error;
    }
  },
};