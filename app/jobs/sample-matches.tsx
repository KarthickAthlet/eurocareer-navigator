'use client';

import { useState, type FormEvent } from 'react';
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
  confirmed: 'Confirmed in this example',
  ineligible: 'Ineligible in this example',
  unknown: 'Unknown',
};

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

  function update(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setCandidate({
      skills: String(fields.get('match-skills') ?? '').split(',').map((skill) => skill.trim()).filter(Boolean),
      seniority: String(fields.get('match-seniority') ?? ''),
      locations: String(fields.get('match-location') ?? '').split(',').map((location) => location.trim()).filter(Boolean),
    });
    setConfirmedOnly(fields.has('match-confirmed'));
  }

  return (
    <section aria-labelledby="sample-matches">
      <h2 id="sample-matches">Try job matching</h2>
      <p>These fictional roles show how matching works. Fit uses available evidence. A separate eligibility result shows what the example confirms.</p>
      <form onSubmit={update}>
        <fieldset className="match-form">
          <legend>Match preferences</legend>
          <p><label htmlFor="match-skills">Skills, separated by commas</label><br />
            <input id="match-skills" name="match-skills" defaultValue={candidate.skills.join(', ')} maxLength={500} />
          </p>
          <p><label htmlFor="match-seniority">Target seniority</label>{' '}
            <select id="match-seniority" name="match-seniority" defaultValue={candidate.seniority}>
              <option value="">Any seniority</option>
              <option>Senior</option>
              <option>Lead</option>
              <option>Staff</option>
              <option>Principal</option>
            </select>
          </p>
          <p><label htmlFor="match-location">Preferred cities or countries, separated by commas</label><br />
            <input id="match-location" name="match-location" defaultValue={candidate.locations?.join(', ')} maxLength={300} />
          </p>
          <div className="match-form-actions">
            <label><input type="checkbox" name="match-confirmed" /> Confirmed eligibility only</label>
            <button type="submit">Update matches</button>
          </div>
        </fieldset>
      </form>
      <p role="status">{matches.length} of {examples.length} sample roles shown</p>
      <div className="match-results">
      {matches.map(({ vacancy, result }) => (
        <article key={vacancy.title} className="match-card">
          <header>
            <h3>{vacancy.title}</h3>
            <p>{vacancy.place}</p>
          </header>
          <div className="match-bar" aria-hidden="true"><span style={{ width: `${result.fitPercent ?? 0}%` }} /></div>
          <dl>
            <div><dt>Fit score</dt><dd>{result.fitPercent === null ? 'Insufficient evidence' : `${result.fitPercent}%`}</dd></div>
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
      ))}
      </div>
    </section>
  );
}
