import { AppError } from '../middleware/error.js';
import { chatRequestSchema } from '../validation/schemas.js';
import { generateChatReply } from '../services/geminiChatService.js';

export async function chat(req, res, next) {
  try {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError(parsed.error.errors.map((e) => e.message).join(', ')));
    }

    let { messages } = parsed.data;

    /** Last must be user; trim older tail if alternating rule was broken clientside */
    messages = [...messages];

    const reply = await generateChatReply(messages);
    res.json({ reply });
  } catch (e) {
    if (e.code === 'MISSING_API_KEY') return next(new AppError(e.message, 503));
    if (String(e.message || '').includes('API_KEY')) return next(new AppError('AI assistant is not configured.', 503));
    console.error('[chat]', e.message || e);
    next(new AppError('Assistant is temporarily unavailable. Try again shortly.', 502));
  }
}
