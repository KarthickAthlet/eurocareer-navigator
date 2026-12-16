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
      {model || hosted ? <CareerForm localEnabled={Boolean(model)} hostedEnabled={Boolean(hosted)} /> : (
        <section className="state-panel" data-tone="info" aria-labelledby="assistant-off">
          <h2 id="assistant-off">The assistant runs on your own computer</h2>
          <p>To keep your notes private, the career assistant is not offered on this public site. It works when EuroCareer runs on your computer with a local AI model, so your text stays on your machine.</p>
          <details>
            <summary>Set-up for developers</summary>
            <p>Run the app locally with an Ollama model, or with Gemini from a local development server. Gemini is used only when you choose it and confirm sending the text.</p>
          </details>
          <div className="state-actions">
            <Link className="home-primary" href="/interview-prep">Practise interview answers instead</Link>
          </div>
        </section>
      )}
      <p><Link href="/application-tracker">Open your application and interview notes</Link></p>
      {(model || hosted) && <p>Requests go to the local Ollama model on this computer, or to Gemini only when you choose it and confirm sending the text.</p>}
    </main>
  );
}
