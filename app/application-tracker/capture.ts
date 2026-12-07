export function readCapture(hash: string) {
  const params = new URLSearchParams(hash.slice(1));
  const description = params.get('job-description');
  const incoming = params.get('job-url');
  if (!incoming || incoming.length > 2048) return null;
  try {
    const url = new URL(incoming);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return null;
    return {
      listingUrl: url.href,
      role: (params.get('job-title') ?? '').trim().slice(0, 120),
      employer: (params.get('job-employer') ?? '').trim().slice(0, 120),
      location: (params.get('job-location') ?? '').trim().slice(0, 120),
      ...(description === null ? {} : { description: description.trim().slice(0, 60000) }),
    };
  } catch {
    return null;
  }
}

export function captureBookmarklet(origin: string) {
  const target = JSON.stringify(new URL('/application-tracker', origin).href);
  return 'javascript:(()=>{if(!/^https?:$/.test(location.protocol))return;const u=new URL('
    + target + ');u.hash=new URLSearchParams({"job-url":location.href,"job-title":document.title});location.assign(u.href);})()';
}
