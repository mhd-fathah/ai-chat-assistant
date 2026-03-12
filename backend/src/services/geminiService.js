const { GoogleGenAI } = require('@google/genai');
require('dotenv').config();

// Initialize the Gemini API client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Generates an answer based on the provided document context and the user's question.
 * @param {string} question - The user's question.
 * @param {string} context - The text extracted from the uploaded PDF document.
 * @returns {Promise<string>} The generated answer from the Gemini model.
 */
async function generateAnswer(question, context = null) {
  try {
    let promptText = question;

    if (context) {
      promptText = `
You are a helpful AI assistant for the Yulubi shop discovery application.
Use the following document context to answer the user's question.
If the answer is not contained within the document context, you can use your general knowledge, but state that the information was not found in the uploaded document.

### Document Context:
${context}

### User Question:
${question}

### Answer:`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: promptText,
    });
    
    return response.text;
  } catch (error) {
    console.error('Error in generateAnswer:', error);
    throw new Error('Failed to generate answer from Gemini API');
  }
}

module.exports = {
  generateAnswer
};
