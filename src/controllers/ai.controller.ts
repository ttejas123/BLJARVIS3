import { Request, Response } from 'express';
import { AiService } from '../services/ai.service';
import { AiRepository } from '../repositories/ai.repository';

export class AiController {
  /**
   * Generates embedding for the text and returns as JSON.
   */
  static async createEmbedding(req: Request, res: Response) {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ status: 'error', message: 'Text input is required' });
    }

    try {
      const result = await AiService.generateEmbedding(text);
      // Optional: Log it via repository
      await AiRepository.logRequest('embedding', text, '[Vector Data]');
      return res.json({ status: 'success', data: result });
    } catch (error) {
      console.error('[AiController] Embedding error:', (error as Error).message);
      return res.status(500).json({ status: 'error', message: (error as Error).message });
    }
  }

  /**
   * Generates a streaming response for the prompt.
   * Pipes the Ollama stream directly to the Express response.
   */
  static async generateGeneral(req: Request, res: Response) {
    const { prompt } = req.body;
    if (!prompt) {
      return res.status(400).json({ status: 'error', message: 'Prompt input is required' });
    }

    try {
      // Set appropriate SSE (Server-Sent Events) headers or just text/plain for chunked transfer
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');

      const stream = await AiService.getStreamingResponse(prompt);

      // Pipe the stream to the response
      stream.on('data', (chunk) => {
        // You might want to process the chunk or just pass it as is
        // Ollama sends JSON objects, so we can just pass them.
        res.write(chunk);
      });

      stream.on('end', () => {
        res.end();
      });

      stream.on('error', (err) => {
        console.error('[AiController] Streaming error:', err);
        res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
        res.end();
      });

      // Optional: Log the request via repo
      await AiRepository.logRequest('general-stream', prompt, '[Streaming Response]');
    } catch (error) {
      console.error('[AiController] Stream bootstrap error:', (error as Error).message);
      if (!res.headersSent) {
        return res.status(500).json({ status: 'error', message: (error as Error).message });
      }
      res.end();
    }
  }
}
