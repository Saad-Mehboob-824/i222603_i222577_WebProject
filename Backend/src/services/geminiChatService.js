import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';

const svcDir = path.dirname(fileURLToPath(import.meta.url));

/** Google AI Studio: gemini-1.5-* is shut down (404). Prefer 2.5 Flash. */
const DEFAULT_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'];

function shopName() {
  return (process.env.MAIL_BRAND_NAME || process.env.CHAT_BOT_SHOP_NAME || 'ProGet').trim();
}

function normalizeGeminiApiKey(raw) {
  let k = typeof raw === 'string' ? raw.trim() : '';
  k = k.replace(/^\uFEFF/, '');
  if ((k.startsWith('"') && k.endsWith('"')) || (k.startsWith("'") && k.endsWith("'"))) {
    k = k.slice(1, -1).trim();
  }
  return k;
}

function resolveGeminiApiKey() {
  const fromEnv = normalizeGeminiApiKey(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
  );
  if (fromEnv) return fromEnv;

  const backendEnv = path.resolve(svcDir, '../../.env');
  dotenv.config({ path: backendEnv, override: true });

  return normalizeGeminiApiKey(
    process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || ''
  );
}

function defaultSystemPrompt() {
  return `You are a friendly, knowledgeable shopping assistant for "${shopName()}", an online grocery and retail store focused on Pakistani customers where relevant.

Help customers with:
• Finding products and categories, meal ideas, and general grocery tips
• Explaining how to use the store: search, cart, wishlist, checkout steps, coupons, addresses, viewing orders

Rules (strict):
• Never ask for passwords, OTPs, bank or card numbers, CNIC, or wallet PINs. Never pretend you can access their account.
• Do not invent real-time stock levels, exact prices, or delivery dates—tell users to check the product pages and checkout for current details.
• Keep answers concise unless the shopper asks for more detail.
• If unsure, say you are not certain and suggest they contact support via the site's contact/help options.`;
}

async function buildCatalogAppendix() {
  const [categories, products] = await Promise.all([
    Category.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .select('name slug')
      .lean()
      .limit(40),
    Product.find({ isActive: true })
      .sort({ createdAt: -1 })
      .select('name slug basePrice unit brand categoryId')
      .populate({ path: 'categoryId', select: 'name', options: { lean: true } })
      .lean()
      .limit(80),
  ]);

  const categoryLines = categories.map((c) => `- ${c.name} (${c.slug})`);
  const productLines = products.map((p) => {
    const categoryName = p.categoryId?.name || 'Uncategorized';
    const price = Number.isFinite(Number(p.basePrice)) ? Number(p.basePrice) : null;
    const unit = p.unit?.trim() ? ` / ${p.unit.trim()}` : '';
    const brand = p.brand?.trim() ? ` | Brand: ${p.brand.trim()}` : '';
    const priceInfo = price != null ? `PKR ${price}${unit}` : `price unavailable${unit}`;
    return `- ${p.name} (${p.slug}) | Category: ${categoryName} | ${priceInfo}${brand}`;
  });

  return `Current active catalog snapshot (for factual grounding; if any mismatch, tell shopper to verify on product page):

Categories:
${categoryLines.length ? categoryLines.join('\n') : '- No active categories found'}

Products:
${productLines.length ? productLines.join('\n') : '- No active products found'}`;
}

async function buildSystemInstruction() {
  const basePrompt = process.env.GEMINI_SYSTEM_PROMPT?.trim() || defaultSystemPrompt();
  const custom = process.env.GEMINI_SYSTEM_PROMPT_APPEND?.trim();
  const catalog = await buildCatalogAppendix();

  return [basePrompt, custom ? `Additional guidance from merchant:\n${custom}` : '', catalog].filter(Boolean).join('\n\n');
}

/** Deduped ordered list: env model first, then defaults (Google shut down gemini-1.5-*). */
function modelCandidates() {
  const requested = process.env.GEMINI_MODEL?.trim();
  const fromEnvCsv = process.env.GEMINI_FALLBACK_MODELS?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const chain = [...(requested ? [requested] : []), ...(fromEnvCsv || []), ...DEFAULT_FALLBACK_MODELS];

  const seen = new Set();
  return chain.filter((id) => {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

function isLikelyStaleModel404(err) {
  const msg = String(err?.message || err || '');
  return /404|\bNOT_FOUND\b|not found|is not supported for generateContent/i.test(msg);
}

async function chatOnce(genAI, modelId, normalized, lastUserContent, maxOutputTokens, temperature) {
  const systemInstruction = await buildSystemInstruction();
  const model = genAI.getGenerativeModel({
    model: modelId,
    systemInstruction,
    generationConfig: {
      maxOutputTokens,
      temperature,
    },
  });

  const chat = model.startChat({ history: normalized });
  const result = await chat.sendMessage(lastUserContent);
  const text = result.response?.text()?.trim?.() ?? '';
  if (!text) throw new Error('Empty reply from assistant');
  return text;
}

/**
 * @param {{ role: string, content: string }[]} messages
 * @returns {Promise<string>}
 */
export async function generateChatReply(messages) {
  const apiKey = resolveGeminiApiKey();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const maxTokens = Number(process.env.GEMINI_MAX_OUTPUT_TOKENS);
  const maxOutputTokens =
    Number.isFinite(maxTokens) && maxTokens > 64 && maxTokens <= 2048 ? maxTokens : 768;
  const temperature = Number(process.env.GEMINI_TEMPERATURE) || 0.65;

  const genAI = new GoogleGenerativeAI(apiKey);

  if (!messages.length) throw new Error('No messages');

  const last = messages[messages.length - 1];
  if (last.role !== 'user') throw new Error('Last message must be from the user');

  const history = messages.slice(0, -1).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  let expectUser = true;
  const normalized = [];
  for (const h of history) {
    if (expectUser && h.role === 'user') {
      normalized.push(h);
      expectUser = false;
    } else if (!expectUser && h.role === 'model') {
      normalized.push(h);
      expectUser = true;
    }
  }

  const candidates = modelCandidates();
  let lastErr;

  for (const modelId of candidates) {
    try {
      const text = await chatOnce(genAI, modelId, normalized, last.content, maxOutputTokens, temperature);
      return text;
    } catch (e) {
      lastErr = e;
      if (isLikelyStaleModel404(e)) {
        console.warn(`[gemini] model "${modelId}" failed (${String(e.message).slice(0, 160)}…) — retrying fallback`);
        continue;
      }
      throw e;
    }
  }

  throw lastErr || new Error('No Gemini model responded');
}
