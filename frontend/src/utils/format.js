/** Shared formatting helpers, so dates and money look the same on every page. */

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : ', ';

export const cedis = (amount) => `GH₵ ${Number(amount || 0).toFixed(2)}`;

/**
 * Human-readable distance to a due date. Returns the label plus a tone so the
 * caller can colour it without re-deriving the same comparison.
 */
export function dueLabel(dueAt) {
  const days = Math.ceil((new Date(dueAt) - new Date()) / 86_400_000);

  if (days < 0) {
    const late = Math.abs(days);
    return { text: `${late} day${late === 1 ? '' : 's'} overdue`, tone: 'danger' };
  }
  if (days === 0) return { text: 'Due today', tone: 'warn' };
  if (days <= 3) return { text: `Due in ${days} day${days === 1 ? '' : 's'}`, tone: 'warn' };

  return { text: `Due ${formatDate(dueAt)}`, tone: 'ok' };
}
