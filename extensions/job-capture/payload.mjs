export const descriptionLimit = 60000;

export function draftUrl(origin, job) {
  const target = new URL(origin);
  if (target.protocol !== 'http:' || !['localhost', '127.0.0.1'].includes(target.hostname) ||
      target.username || target.password || target.pathname !== '/' || target.search || target.hash) {
    throw new Error('Enter a local EuroCareer URL, such as http://localhost:3001.');
  }
  const source = new URL(job.url);
  if (!['http:', 'https:'].includes(source.protocol) || source.username || source.password || source.href.length > 2048) {
    throw new Error('This page cannot be captured.');
  }
  const limit = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';
  target.pathname = '/application-tracker';
  target.hash = new URLSearchParams({
    'job-url': source.href,
    'job-title': limit(job.title, 120),
    'job-employer': limit(job.employer, 120),
    'job-location': limit(job.location, 120),
    'job-description': limit(job.description, descriptionLimit),
  }).toString();
  return target.href;
}
