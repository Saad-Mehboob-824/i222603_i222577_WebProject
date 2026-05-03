import { Counter } from '../models/Counter.js';

export async function nextOrderNumber(session = null) {
  const year = new Date().getFullYear();
  const id = `orderSeq-${year}`;
  let q = Counter.findByIdAndUpdate(id, { $inc: { seq: 1 } }, { new: true, upsert: true });
  if (session) q = q.session(session);
  const doc = await q;
  return `ORD-${year}${String(doc.seq).padStart(5, '0')}`;
}
