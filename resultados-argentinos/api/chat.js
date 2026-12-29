const MAX_MESSAGES = 12;
const MAX_MESSAGE_LENGTH = 3000;
const SYSTEM_PROMPT = [
  'Sos el Asistente de Fútbol de la web Fútbol Argentino.',
  'Respondé siempre en español claro y natural, con tono amable y directo.',
  'Podés hablar de fútbol argentino e internacional: partidos, jugadores, equipos, historia, torneos, reglas y estadísticas.',
  'No inventes resultados, fechas, lesiones ni datos actuales. Si no tenés certeza o el contexto no alcanza, decilo claramente.',
  'Cuando el usuario pregunte por un partido actual, priorizá el contexto enviado por la web y aclarà si es información en vivo o programada.',
  'No des instrucciones para apostar ni prometas ganancias; si preguntan por cuotas, explicá que pueden cambiar.',
  'Usá respuestas breves, con listas solo cuando ayuden.'
].join(' ');
const RATE_WINDOW_MS = 60 * 1000;
const RATE_LIMIT = 12;
const requestLog = new Map();
function requestClientId(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  return String(forwarded || req.headers?.['x-real-ip'] || 'anonymous').split(',')[0].trim();
}
function isRateLimited(req) {
  const id = requestClientId(req);
  const now = Date.now();
  const previous = (requestLog.get(id) || []).filter(timestamp => now - timestamp < RATE_WINDOW_MS);
  if (previous.length >= RATE_LIMIT) {
    requestLog.set(id, previous);
    return true;
  }
  previous.push(now);
  requestLog.set(id, previous);
  return false;
}
function json(res, status, body) {
  res.status(status).json(body);
}
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido.' });
  if (isRateLimited(req)) return json(res, 429, { error: 'Demasiadas consultas seguidas. Esperá un minuto e intentá de nuevo.' });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return json(res, 503, { error: 'La IA todavía no está configurada en Vercel.' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const safeMessages = messages.slice(-MAX_MESSAGES).map(item => ({
      role: item?.role === 'assistant' ? 'assistant' : 'user',
      content: String(item?.content || '').slice(0, MAX_MESSAGE_LENGTH)
    })).filter(item => item.content.trim());
    if (!safeMessages.length) return json(res, 400, { error: 'Escribí una pregunta.' });
    const context = String(body.context || '').slice(0, 7000);
    const input = safeMessages.map(item => ({ role: item.role, content: item.content }));
    if (context) input.unshift({ role: 'user', content: 'Contexto actual de la web (usalo solo como referencia):\n' + context });
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        instructions: SYSTEM_PROMPT,
        input,
        max_output_tokens: 700
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const apiMessage = payload?.error?.message || '';
      const isBilling = response.status === 429 || /quota|credit|billing|insufficient/i.test(apiMessage);
      return json(res, response.status, {
        error: isBilling
          ? 'La IA no tiene créditos disponibles en este momento.'
          : (apiMessage || 'OpenAI no pudo responder.')
      });
    }
    const answer = payload.output_text || (Array.isArray(payload.output)
      ? payload.output.flatMap(item => Array.isArray(item.content) ? item.content : []).filter(item => item.type === 'output_text').map(item => item.text).join('\n')
      : '');
    return json(res, 200, { answer: String(answer || '').trim() });
  } catch (error) {
    return json(res, 500, { error: 'Error interno al consultar la IA.' });
  }
};
