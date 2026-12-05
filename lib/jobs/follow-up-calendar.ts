type FollowUp = {
  id: string;
  role: string;
  employer: string;
  status: string;
  nextAction?: string;
  followUpDate?: string;
  interviewDate?: string | null;
};

function escapeText(value: string) {
  return value.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '');
}

function foldLine(line: string) {
  const encoder = new TextEncoder();
  let result = '';
  let size = 0;
  for (const character of line) {
    const length = encoder.encode(character).length;
    if (size + length > 75) {
      result += '\r\n ';
      size = 1;
    }
    result += character;
    size += length;
  }
  return result;
}

export function calendarDate(value?: string) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value
    ? value.replace(/-/g, '')
    : null;
}

export function followUpCalendar(applications: FollowUp[], generatedAt: Date, includeInterviews = false, addReminder = false) {
  const stamp = generatedAt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const events = applications.flatMap((application) => {
    if (application.status === 'Closed') return [];
    const action = typeof application.nextAction === 'string' ? application.nextAction : '';
    const dates = [
      { date: calendarDate(application.followUpDate), kind: 'Follow up', id: application.id, description: action },
      ...(includeInterviews ? [{ date: calendarDate(application.interviewDate ?? undefined), kind: 'Interview', id: application.id + '-interview', description: '' }] : []),
    ];
    return dates.flatMap(({ date, kind, id, description }) => date ? [
      'BEGIN:VEVENT',
      `UID:${escapeText(id)}@eurocareer-navigator`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date}`,
      `SUMMARY:${escapeText(`${kind}: ${application.role} at ${application.employer}`)}`,
      ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
      ...(addReminder ? ['BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', 'DESCRIPTION:EuroCareer reminder', 'END:VALARM'] : []),
      'END:VEVENT',
    ] : []);
  });
  if (!events.length) return null;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EuroCareer Navigator//Application Follow-ups//EN',
    ...events,
    'END:VCALENDAR',
  ].map(foldLine).join('\r\n') + '\r\n';
}
