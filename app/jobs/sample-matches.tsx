'use client';

import { useState, type KeyboardEvent } from 'react';
import { matchVacancy, type CandidateMatchInput, type VacancyMatchInput } from '../../lib/jobs/matching';
import './jobs-ui.css';

const examples: Array<VacancyMatchInput & { title: string; place: string }> = [
  {
    title: 'Senior Frontend Engineer',
    place: 'Berlin, Germany',
    locations: ['Germany', 'Berlin'],
    requiredSkills: ['React', 'TypeScript'],
    preferredSkills: ['GraphQL'],
    seniority: 'Senior',
    eligibility: 'unknown',
  },
  {
    title: 'Lead UI Platform Engineer',
    place: 'Amsterdam, Netherlands',
    locations: ['Netherlands', 'Amsterdam'],
    requiredSkills: ['TypeScript', 'Design systems'],
    preferredSkills: ['Accessibility'],
    seniority: 'Lead',
    eligibility: 'confirmed',
  },
  {
    title: 'Senior Web Performance Engineer',
    place: 'Dublin, Ireland',
    locations: ['Ireland', 'Dublin'],
    requiredSkills: ['JavaScript', 'Web performance'],
    preferredSkills: ['React'],
    seniority: 'Senior',
    eligibility: 'ineligible',
  },
];

const labels = {
  skills: 'Required skills',
  seniority: 'Seniority',
  language: 'Language',
  salary: 'Salary',
  location: 'Location',
  domain: 'Industry',
};

const eligibilityLabels = {
  confirmed: 'Eligible in this example',
  ineligible: 'Not eligible in this example',
  unknown: 'Needs evidence',
};

const suggestedSkills = ['React', 'TypeScript', 'JavaScript', 'GraphQL', 'Design systems', 'Accessibility', 'Web performance'];

export default function SampleMatches() {
  const [candidate, setCandidate] = useState<CandidateMatchInput>({
    skills: ['React', 'TypeScript', 'JavaScript'],
    seniority: 'Senior',
    locations: ['Germany'],
  });
  const [confirmedOnly, setConfirmedOnly] = useState(false);
  const matches = examples.map((vacancy) => ({
    vacancy,
    result: matchVacancy(candidate, vacancy, { requireConfirmedEligibility: confirmedOnly }),
  })).filter(({ result }) => result.passesEligibilityFilter)
    .sort((a, b) => (b.result.fitPercent ?? -1) - (a.result.fitPercent ?? -1));

  const [skillDraft, setSkillDraft] = useState('');
  const [locationText, setLocationText] = useState(candidate.locations?.join(', ') ?? '');

  function addSkill(raw: string) {
    const skill = raw.trim().slice(0, 60);
    setSkillDraft('');
    if (!skill || candidate.skills.some((item) => item.toLowerCase() === skill.toLowerCase()) || candidate.skills.length >= 30) return;
    setCandidate((current) => ({ ...current, skills: [...current.skills, skill] }));
  }

  function removeSkill(skill: string) {
    setCandidate((current) => ({ ...current, skills: current.skills.filter((item) => item !== skill) }));
  }

  function skillKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      addSkill(skillDraft);
    } else if (event.key === 'Backspace' && !skillDraft && candidate.skills.length) {
      removeSkill(candidate.skills[candidate.skills.length - 1]);
    }
  }

  return (
    <section aria-labelledby="sample-matches">
      <h2 id="sample-matches">Try job matching</h2>
      <p className="sample-banner">These are fictional sample roles. They show how fit and eligibility are worked out; they are not real vacancies.</p>
      <form onSubmit={(event) => event.preventDefault()}>
        <fieldset className="match-form">
          <legend>Match preferences</legend>
          <div className="match-skills">
            <label htmlFor="match-skills">Your skills</label>
            <div className="skill-input">
              <ul aria-label="Selected skills">
                {candidate.skills.map((skill) => (
                  <li key={skill}>{skill}
                    <button type="button" onClick={() => removeSkill(skill)} aria-label={`Remove ${skill}`}>×</button>
                  </li>
                ))}
              </ul>
              <input id="match-skills" value={skillDraft} maxLength={60} aria-describedby="match-skills-help"
                onChange={(event) => setSkillDraft(event.target.value)} onKeyDown={skillKey}
                onBlur={() => skillDraft.trim() && addSkill(skillDraft)} />
            </div>
            <p id="match-skills-help" className="field-help">Type a skill and press Enter.</p>
            <p className="skill-suggestions">
              {suggestedSkills.filter((skill) => !candidate.skills.some((item) => item.toLowerCase() === skill.toLowerCase())).map((skill) => (
                <button key={skill} type="button" onClick={() => addSkill(skill)}>+ {skill}</button>
              ))}
            </p>
          </div>
          <p><label htmlFor="match-seniority">Target seniority</label>{' '}
            <select id="match-seniority" value={candidate.seniority}
              onChange={(event) => { const seniority = event.target.value; setCandidate((current) => ({ ...current, seniority })); }}>
              <option value="">Any seniority</option>
              <option>Senior</option>
              <option>Lead</option>
              <option>Staff</option>
              <option>Principal</option>
            </select>
          </p>
          <p><label htmlFor="match-location">Preferred cities or countries, separated by commas</label><br />
            <input id="match-location" value={locationText} maxLength={300} onChange={(event) => {
              const text = event.target.value;
              setLocationText(text);
              setCandidate((current) => ({ ...current, locations: text.split(',').map((location) => location.trim()).filter(Boolean) }));
            }} />
          </p>
          <div className="match-form-actions">
            <label><input type="checkbox" checked={confirmedOnly} onChange={(event) => setConfirmedOnly(event.target.checked)} /> Show only roles where eligibility is confirmed</label>
          </div>
        </fieldset>
      </form>
      <p role="status">{matches.length} of {examples.length} sample roles shown</p>
      <div className="match-results">
      {matches.map(({ vacancy, result }) => {
        // Matching compares lower-case names; show each skill as the role spells it.
        const named = (skill: string) => [...(vacancy.requiredSkills ?? []), ...(vacancy.preferredSkills ?? [])]
          .find((item) => item.toLowerCase() === skill.toLowerCase()) ?? skill;
        return (
        <article key={vacancy.title} className="match-card">
          <header>
            <h3>{vacancy.title}</h3>
            <p>{vacancy.place}</p>
          </header>
          <div className="match-bar" aria-hidden="true"><span style={{ width: `${result.fitPercent ?? 0}%` }} /></div>
          <ul className="skill-evidence" aria-label="Required and preferred skills">
            {result.matchedRequired.map((skill) => <li key={skill} data-match="yes">✓ {named(skill)}<span className="visually-hidden"> (you have this)</span></li>)}
            {result.missingRequired.map((skill) => <li key={skill} data-match="no">{named(skill)}<span className="visually-hidden"> (required, missing)</span></li>)}
            {result.missingPreferred.map((skill) => <li key={skill} data-match="preferred">{named(skill)} · preferred</li>)}
          </ul>
          <dl>
            <div><dt>Fit score</dt><dd>{result.fitPercent === null ? 'Insufficient evidence' : `${result.fitPercent}%`}
              {result.fitPercent !== null && (result.evidenceCoveragePercent ?? 0) < 100 && <span className="fit-caveat">based on the evidence available</span>}</dd></div>
            <div><dt>Evidence coverage</dt><dd>{result.evidenceCoveragePercent ?? 0}%</dd></div>
            <div><dt>Eligibility</dt><dd><span className="eligibility-tag" data-status={result.eligibility.status}>{eligibilityLabels[result.eligibility.status]}</span></dd></div>
          </dl>
          <details>
            <summary>How this match was calculated</summary>
            <ul>
              {result.breakdown.map(({ criterion, fraction, weight }) => (
                <li key={criterion}>{labels[criterion]} · {fraction === null ? 'Unknown' : `${Math.round(fraction * 100)}%`} · weight {weight}</li>
              ))}
            </ul>
            <p>Matched required skills: {result.matchedRequired.join(', ') || 'None'}</p>
            <p>Missing required skills: {result.missingRequired.join(', ') || 'None'}</p>
            <p>Missing preferred skills: {result.missingPreferred.join(', ') || 'None'}</p>
          </details>
        </article>
        );
      })}
      </div>
    </section>
  );
}
