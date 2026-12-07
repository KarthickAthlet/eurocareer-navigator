import type { Metadata } from 'next';
import Link from 'next/link';
import { configuredHostedModel } from '../../lib/ai/hosted-provider';
import CareerForm from './form';
import { connection } from 'next/server';
import { configuredLocalModel } from '../../lib/ai/local-provider';

export const metadata: Metadata = { title: 'Career assistant | EuroCareer Navigator' };

export default async function CareerAssistant() {
  await connection();
  const model = configuredLocalModel(process.env);
  const hosted = configuredHostedModel(process.env);
  return (
    <main>
      <p><Link href="/search-planning">Back to job search planning</Link></p>
      <h1>Career assistant</h1>
      {model || hosted ? <CareerForm localEnabled={Boolean(model)} hostedEnabled={Boolean(hosted)} /> : <p>The assistant is turned off.</p>}
      <p><Link href="/application-tracker">Open your application and interview notes</Link></p>
      <p>Enable a local Ollama model to use AI from this computer. Gemini is optional and only available from a configured local development server.</p>
    </main>
  );
}
