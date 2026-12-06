import Link from 'next/link';
import { connection } from 'next/server';
import { configuredLocalModel } from '../../lib/ai/local-provider';

export default async function CareerAssistant() {
  await connection();
  const model = configuredLocalModel(process.env);
  return (
    <main>
      <p><Link href="/search-planning">Back to job search planning</Link></p>
      <h1>Career assistant</h1>
      <p>{model ? `Local model configured: ${model}` : 'The local assistant is turned off.'}</p>
      <p>Enable a local Ollama model to use AI from this computer. The assistant has no paid provider integration.</p>
    </main>
  );
}
