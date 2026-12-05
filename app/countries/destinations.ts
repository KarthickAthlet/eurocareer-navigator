export const countries = [
  { name: 'Germany', cities: [
    { id: 'berlin', name: 'Berlin', official: 'https://www.berlin.de/en/' },
    { id: 'hamburg', name: 'Hamburg', official: 'https://www.hamburg.de/' },
  ] },
  { name: 'Netherlands', cities: [
    { id: 'amsterdam', name: 'Amsterdam', official: 'https://www.amsterdam.nl/en/' },
    { id: 'rotterdam', name: 'Rotterdam', official: 'https://www.rotterdam.nl/en' },
  ] },
  { name: 'Ireland', cities: [
    { id: 'dublin', name: 'Dublin', official: 'https://www.dublincity.ie/' },
    { id: 'cork', name: 'Cork', official: 'https://www.corkcity.ie/en/' },
  ] },
] as const;

const validIds = new Set<string>(countries.flatMap(({ cities }) => cities.map(({ id }) => id)));

export function readCityShortlist(raw: string | null) {
  const value: unknown = JSON.parse(raw ?? '[]');
  return Array.isArray(value) ? [...new Set(value.filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id)))] : [];
}
