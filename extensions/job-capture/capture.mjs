import { draftUrl, descriptionLimit } from './payload.mjs';

function readPosting() {
  const posting = [];
  for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const json = JSON.parse(script.textContent);
      const roots = Array.isArray(json) ? json : [json];
      for (const root of roots) {
        if (root && Array.isArray(root['@graph'])) posting.push(...root['@graph']);
        posting.push(root);
      }
    } catch {}
  }
  const job = posting.find((item) => [item?.['@type']].flat().some((type) => type === 'JobPosting' || type === 'https://schema.org/JobPosting'));
  const textFromMarkup = (html) => typeof html === 'string'
    ? new DOMParser().parseFromString(html.replace(/<\/(?:p|li|div|h[1-6])>|<br\s*\/?\s*>/gi, '\n'), 'text/html').body.textContent.trim()
    : '';
  const address = [job?.jobLocation].flat()[0]?.address;
  const visibleDescription = document.querySelector('#job-details, .jobs-description__content, #content, .job__description');
  return {
    url: location.href,
    title: job?.title ?? document.querySelector('h1')?.innerText ?? document.title,
    employer: job?.hiringOrganization?.name ?? '',
    location: [address?.addressLocality, address?.addressRegion, address?.addressCountry].filter((part) => typeof part === 'string').join(', '),
    description: window.getSelection()?.toString().trim() || textFromMarkup(job?.description) || visibleDescription?.innerText || '',
  };
}

const button = document.querySelector('#capture');
const origin = document.querySelector('#origin');
try {
  origin.value = localStorage.getItem('eurocareer-origin') ?? origin.value;
} catch {}
const status = document.querySelector('#status');
button.addEventListener('click', async () => {
  button.disabled = true;
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https?:/.test(tab.url ?? '')) throw new Error('Open a job posting before capturing it.');
    const [{ result }] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: readPosting });
    if (!result?.description?.trim()) throw new Error('No description was found. Select it on the page, then try again.');
    if (result.description.length > descriptionLimit) throw new Error('The description is too long. Select the relevant text, then try again.');
    const url = draftUrl(origin.value, result);
    try { localStorage.setItem('eurocareer-origin', new URL(url).origin + '/'); } catch {}
    await chrome.tabs.create({ url });
    status.textContent = 'Draft opened. Review it before saving.';
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Could not capture this page.';
  } finally {
    button.disabled = false;
  }
});
