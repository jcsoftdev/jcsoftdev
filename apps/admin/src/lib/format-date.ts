const DAY = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const MONTH_OF_CALENDAR_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatDay(instant: string): string {
  return DAY.format(new Date(instant));
}

export function formatMonth(calendarDate: string): string {
  return MONTH_OF_CALENDAR_DATE.format(new Date(calendarDate));
}

export function formatPeriod(startedAt: string, endedAt?: string | null): string {
  return `${formatMonth(startedAt)} – ${endedAt ? formatMonth(endedAt) : 'Present'}`;
}
