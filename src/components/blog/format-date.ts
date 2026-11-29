export function formatBlogDate(date: string): string {
  const value = new Date(/^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T12:00:00` : date)
  if (Number.isNaN(value.valueOf())) return date
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric' }).format(value)
}
