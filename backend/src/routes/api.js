const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdfParse = require('pdf-parse');
const fs = require('fs');
const Document = require('../models/Document');
const geminiService = require('../services/geminiService');

// Multer setup for storing uploaded files temporarily
const upload = multer({ dest: 'uploads/' });

// Helper to chunk text for large PDFs (A simple implementation)
function chunkText(text, maxChars = 30000) {
    if (text.length <= maxChars) return text;
    // For MVP, just truncate the context, or take the first part
    return text.substring(0, maxChars);
}

// 1. Upload PDF Endpoint
router.post('/upload', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No PDF file uploaded.' });
    }

    // Read the uploaded file
    const dataBuffer = fs.readFileSync(req.file.path);
    
    // Parse the PDF
    const data = await pdfParse(dataBuffer);
    const extractedText = data.text;

    if (!extractedText || extractedText.trim() === '') {
        return res.status(400).json({ error: 'Could not extract text from this PDF. It might be scanned or image-based.' });
    }

    // Attempt to store in DB (useful for caching/retrieving later)
    const newDoc = new Document({
      filename: req.file.filename,
      originalName: req.file.originalname,
      textContent: extractedText
    });

    await newDoc.save();

    // Clean up the temporary file
    fs.unlinkSync(req.file.path);

    res.json({
      message: 'Document uploaded and processed successfully.',
      documentId: newDoc._id,
      documentName: newDoc.originalName
    });

  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ error: 'An error occurred during file processing.' });
  }
});

// 2. Chat Endpoint
router.post('/chat', async (req, res) => {
  try {
    const { question, documentId } = req.body;

    if (!question) {
      return res.status(400).json({ error: 'Question is required.' });
    }

    let documentContext = null;

    // If a documentId is provided, fetch its content
    if (documentId) {
      const doc = await Document.findById(documentId);
      if (doc) {
        // Here we'd ideally implement a robust RAG with similarity search
        // For standard PDFs, we chunk. Gemini supports large context windows (like Flash).
        documentContext = chunkText(doc.textContent);
      } else {
        return res.status(404).json({ error: 'Document not found.' });
      }
    }

    // Call Gemini API
    const answer = await geminiService.generateAnswer(question, documentContext);

    res.json({ answer });

  } catch (error) {
    console.error('Chat Error:', error);
    res.status(500).json({ error: 'An error occurred while generating the answer.' });
  }
});

module.exports = router;
