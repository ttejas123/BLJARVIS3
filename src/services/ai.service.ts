import axios from 'axios';
import { env } from '../config/env';
import { IncomingMessage } from 'http';

export class AiService {
  private static baseUrl = env.OLLAMA.baseUrl;

  /**
   * Generates embedding for the given input text.
   */
  static async generateEmbedding(text: string): Promise<any> {
    const response = await axios.post(`${this.baseUrl}/api/embed`, {
      model: env.OLLAMA.embedModel,
      input: text,
    });
    return response.data;
  }

  /**
   * Generates a streaming response for the given prompt.
   * Returns a node readable stream from Axios.
   */
  static async getStreamingResponse(prompt: string): Promise<IncomingMessage> {
    const response = await axios.post(`${this.baseUrl}/api/generate`, {
      model: env.OLLAMA.spellModel,
      prompt,
      stream: true,
    }, {
      responseType: 'stream',
    });

    return response.data as IncomingMessage;
  }

  /**
   * Generates a non-streaming completion for the given prompt.
   */
  static async generateCompletion(prompt: string): Promise<string> {
    const response = await axios.post(`${this.baseUrl}/api/generate`, {
      model: env.OLLAMA.spellModel,
      prompt,
      stream: false,
    });

    return response.data.response;
  }
}
