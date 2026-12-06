import { configuredLocalModel, localCareerReply, privateLocalOrigin } from '../../../lib/ai/local-provider';
import { careerTasks, exactExcerpt, isCareerTask } from '../../../lib/ai/career-tasks';

let running = false;

export async function POST(request: Request) {
  const model = configuredLocalModel(process.env);
  if (!model || !privateLocalOrigin(request)) {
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
  const { task, posting, context } = input as Record<string, unknown>;
  if (!isCareerTask(task) || typeof posting !== 'string' || !posting.trim() || posting.length > 8000
      || typeof context !== 'string' || context.length > 5000
      || (careerTasks[task].requiresContext && !context.trim())) {
    return Response.json({ error: 'Check the text fields and try again.' }, { status: 400 });
  }
  if (running) return Response.json({ error: 'The local model is already working on a request.' }, { status: 429 });

  running = true;
  try {
    const rows = await localCareerReply(model, careerTasks[task].instruction, { posting, context });
    return Response.json({ rows: rows.map((row) => ({
      heading: row.heading,
      detail: row.detail,
      postingExcerpt: exactExcerpt(row.postingExcerpt, posting),
      contextExcerpt: exactExcerpt(row.contextExcerpt, context),
    })) });
  } catch {
    return Response.json({ error: 'The local model did not return a usable response. Check that Ollama is running and try again.' }, { status: 502 });
  } finally {
    running = false;
  }
}
