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
      {model || hosted ? <CareerForm localEnabled={Boolean(model)} hostedEnabled={Boolean(hosted)} /> : <p>The assistant is not available on this site. It runs only when EuroCareer is started on your own computer with a local Ollama model, or with Gemini from a local development server, so your text is not sent through the hosted site.</p>}
      <p><Link href="/application-tracker">Open your application and interview notes</Link></p>
      {(model || hosted) && <p>Requests go to the local Ollama model on this computer, or to Gemini only when you choose it and confirm sending the text.</p>}
    </main>
  );
}
