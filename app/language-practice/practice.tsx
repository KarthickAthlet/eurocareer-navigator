'use client';

import { useEffect, useState } from 'react';

const decks = {
  de: {
    label: 'German',
    cards: [
      { id: 'intro', prompt: 'Thank you for inviting me.', answer: 'Vielen Dank für die Einladung.' },
      { id: 'repeat', prompt: 'Could you repeat the question?', answer: 'Könnten Sie die Frage wiederholen?' },
      { id: 'team', prompt: 'How does the team work together?', answer: 'Wie arbeitet das Team zusammen?' },
      { id: 'next', prompt: 'What are the next steps?', answer: 'Was sind die nächsten Schritte?' },
    ],
  },
  nl: {
    label: 'Dutch',
    cards: [
      { id: 'intro', prompt: 'Thank you for inviting me.', answer: 'Bedankt voor de uitnodiging.' },
      { id: 'repeat', prompt: 'Could you repeat the question?', answer: 'Kunt u de vraag herhalen?' },
      { id: 'team', prompt: 'How does the team work together?', answer: 'Hoe werkt het team samen?' },
      { id: 'next', prompt: 'What are the next steps?', answer: 'Wat zijn de volgende stappen?' },
    ],
  },
} as const;

type Language = keyof typeof decks;
const storageKey = 'eurocareer.language-practice';
const validKeys = new Set(Object.entries(decks).flatMap(([code, { cards }]) => cards.map(({ id }) => `${code}:${id}`)));

export default function LanguagePractice() {
  const [language, setLanguage] = useState<Language>('de');
  const [completed, setCompleted] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const { cards } = decks[language];

  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
      setCompleted(Array.isArray(value) ? [...new Set(value.filter((key) => validKeys.has(key)))] : []);
    } catch {
      setCompleted([]);
      setError(true);
    }
  }, []);

  function toggle(key: string, checked: boolean) {
    if (!completed) return;
    const next = checked ? [...new Set([...completed, key])] : completed.filter((item) => item !== key);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setCompleted(next);
      setError(false);
    } catch {
      setError(true);
    }
  }

  const count = cards.filter(({ id }) => completed?.includes(`${language}:${id}`)).length;

  return (
    <>
      <p><label htmlFor="practice-language">Language</label>{' '}
        <select id="practice-language" value={language} onChange={(event) => {
          setLanguage(event.currentTarget.value === 'nl' ? 'nl' : 'de');
        }}>
          <option value="de">German</option>
          <option value="nl">Dutch</option>
        </select>
      </p>
      {error && <p role="alert">Browser progress could not be read or saved.</p>}
      {completed === null ? <p>Loading progress…</p> : <p role="status">{count} of {cards.length} phrases practised</p>}
      <ul>
        {cards.map(({ id, prompt, answer }) => {
          const key = `${language}:${id}`;
          return (
            <li key={key}>
              <details>
                <summary>{prompt}</summary>
                <p lang={language}>{answer}</p>
              </details>
              <label>
                <input type="checkbox" disabled={completed === null} checked={completed?.includes(key) ?? false}
                  onChange={(event) => toggle(key, event.currentTarget.checked)} />{' '}
                Practised · {prompt}
              </label>
            </li>
          );
        })}
      </ul>
    </>
  );
}
