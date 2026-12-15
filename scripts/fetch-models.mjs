// Real model pricing from OpenRouter's public models API (no key needed).
import { writeFileSync } from 'node:fs';

const res = await fetch('https://openrouter.ai/api/v1/models', { headers: { 'User-Agent': 'NaukriQ-directory' } });
if (!res.ok) throw new Error('models fetch failed ' + res.status);
const { data } = await res.json();

const FAMILIES = [
  ['OpenAI', /^openai\//],
  ['Anthropic', /^anthropic\//],
  ['Google', /^google\//],
  ['DeepSeek', /^deepseek\//],
  ['xAI', /^x-ai\//],
  ['Qwen', /^qwen\//],
  ['Meta', /^meta-llama\//],
  ['Mistral', /^mistralai\//],
];

const rows = [];
for (const [vendor, re] of FAMILIES) {
  const list = data
    .filter((m) => re.test(m.id) && m.pricing && Number(m.pricing.completion) > 0)
    .filter((m) => !/guard|embed|moderation|tts|whisper|image|banana|dall|flux|stable-diffusion|audio|rerank/i.test(`${m.id} ${m.name}`))
    .filter((m) => (m.context_length || 0) >= 32000)
    .sort((a, b) => (b.created || 0) - (a.created || 0));
  const m = list[0];
  if (!m) continue;
  const inPer1M = Number(m.pricing.prompt) * 1e6;
  const outPer1M = Number(m.pricing.completion) * 1e6;
  rows.push({
    vendor,
    id: m.id,
    name: m.name,
    input: Number(inPer1M.toFixed(2)),
    output: Number(outPer1M.toFixed(2)),
    context: m.context_length || 0,
    released: new Date((m.created || 0) * 1000).toISOString().slice(0, 10),
    url: `https://openrouter.ai/${m.id}`,
  });
}

rows.sort((a, b) => a.output - b.output);
writeFileSync('data/models.json', JSON.stringify({
  source: 'openrouter.ai/api/v1/models',
  fetched_at: new Date().toISOString().slice(0, 10),
  note: 'Price per 1M tokens as listed by OpenRouter. OpenRouter publishes pricing and context length, not per-model usage share.',
  models: rows,
}, null, 1));
console.log(rows.map((r) => `${r.vendor} ${r.name} in $${r.input} out $${r.output}`).join('\n'));
