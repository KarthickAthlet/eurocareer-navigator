import { SaxesParser } from 'saxes';

export function personioJobs(xml: string, host: string) {
  if (xml.length > 5_000_000) throw new Error('Personio feed is too large');
  const parser = new SaxesParser();
  const path: string[] = [];
  const jobs: Record<string, string>[] = [];
  let position: Record<string, string> | null = null;
  let root = '';
  parser.on('doctype', () => { throw new Error('Personio feeds cannot contain a document type'); });
  parser.on('opentag', ({ name }) => {
    path.push(name);
    if (path.length === 1) root = name;
    if (path.length === 2 && name === 'position') position = {};
  });
  const collect = (text: string) => {
    const field = path[2];
    if (position && path.length === 3 && ['id', 'name', 'office'].includes(field)) {
      position[field] = (position[field] ?? '') + text;
    }
  };
  parser.on('text', collect);
  parser.on('cdata', collect);
  parser.on('closetag', () => {
    if (position && path.length === 2 && path[1] === 'position') {
      const id = position.id?.trim();
      jobs.push({ id, title: position.name ?? '', location: position.office ?? '', url: `https://${host}/job/${encodeURIComponent(id ?? '')}` });
      position = null;
    }
    path.pop();
  });
  parser.write(xml).close();
  if (root !== 'workzag-jobs') throw new Error('Unrecognized Personio feed');
  return { jobs };
}
