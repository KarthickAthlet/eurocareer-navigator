import { configuredHostedModel, hostedCareerReply } from '../../../lib/ai/hosted-provider';
import { configuredLocalModel, localCareerReply, privateLocalOrigin } from '../../../lib/ai/local-provider';
import { careerTasks, exactExcerpt, isCareerTask } from '../../../lib/ai/career-tasks';

let running = false;

export async function POST(request: Request) {
  const model = configuredLocalModel(process.env);
  const hosted = configuredHostedModel(process.env);
  if ((!model && !hosted) || !privateLocalOrigin(request)) {
    return Response.json({ error: 'The local assistant is unavailable.' }, { status: 403 });
  }

  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return Response.json({ error: 'The input is too long.' }, { status: 413 });
    input = JSON.parse(raw);
  } catch {
    return Response.json({ error: 'Enter the text to review.' }, { status: 400 });
  }
  if (!input || typeof input !== 'object') return Response.json({ error: 'Invalid request.' }, { status: 400 });
  const { task, posting, context, provider = 'ollama', allowHosted } = input as Record<string, unknown>;
  if (!isCareerTask(task) || typeof posting !== 'string' || !posting.trim() || posting.length > 8000
      || typeof context !== 'string' || context.length > 5000
      || (careerTasks[task].requiresContext && !context.trim())) {
    return Response.json({ error: 'Check the text fields and try again.' }, { status: 400 });
  }
  if (provider !== 'ollama' && provider !== 'gemini') return Response.json({ error: 'Unknown AI provider.' }, { status: 400 });
  if (provider === 'gemini' && (!hosted || allowHosted !== true)) {
    return Response.json({ error: 'Gemini is disabled or this request has no consent to send text.' }, { status: 403 });
  }
  if (provider === 'ollama' && !model) return Response.json({ error: 'Ollama is unavailable.' }, { status: 403 });
  if (running) return Response.json({ error: 'The local model is already working on a request.' }, { status: 429 });

  running = true;
  try {
    const instruction = careerTasks[task].instruction;
    const rows = provider === 'gemini' && hosted
      ? await hostedCareerReply(hosted, instruction, { posting, context })
      : model ? await localCareerReply(model, instruction, { posting, context }) : [];
    return Response.json({ rows: rows.map((row) => ({
      heading: row.heading,
      detail: row.detail,
      postingExcerpt: exactExcerpt(row.postingExcerpt, posting),
      contextExcerpt: exactExcerpt(row.contextExcerpt, context),
    })) });
  } catch {
    return Response.json({ error: provider === 'gemini' ? 'Gemini did not return a usable response. Check your local provider settings.' : 'The local model did not return a usable response. Check that Ollama is running and try again.' }, { status: 502 });
  } finally {
    running = false;
  }
}
