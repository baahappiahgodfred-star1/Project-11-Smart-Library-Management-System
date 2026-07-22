/**
 * Book covers are generated from the title rather than fetched.
 *
 * A library seed of twenty titles has no legally reusable cover art, and
 * hotlinking to an image host means the catalogue breaks the first time that
 * host changes a URL. Deriving a stable colour from the title gives every book
 * a distinct, recognisable tile that works offline and never 404s.
 */

const PALETTE = [
  ['#0f172a', '#334155'],
  ['#134e4a', '#0f766e'],
  ['#1e3a8a', '#3b82f6'],
  ['#7c2d12', '#c2410c'],
  ['#4c1d95', '#7c3aed'],
  ['#831843', '#be185d'],
  ['#164e63', '#0891b2'],
  ['#3f6212', '#65a30d'],
];

function hashOf(text) {
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0; // keep it a 32-bit int
  }
  return Math.abs(hash);
}

export default function BookCover({ book, size = 'md' }) {
  if (book?.coverUrl) {
    return (
      <img
        className={`cover cover--${size}`}
        src={book.coverUrl}
        alt={`Cover of ${book.title}`}
        loading="lazy"
      />
    );
  }

  const [from, to] = PALETTE[hashOf(book?.title || '') % PALETTE.length];
  const initials = (book?.title || '?')
    .split(/\s+/)
    .filter((w) => /[a-z]/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

  return (
    <div
      className={`cover cover--${size} cover--generated`}
      style={{ backgroundImage: `linear-gradient(150deg, ${from}, ${to})` }}
      role="img"
      aria-label={`Cover of ${book?.title}`}
    >
      <span className="cover__initials" aria-hidden="true">
        {initials}
      </span>
      <span className="cover__title" aria-hidden="true">
        {book?.title}
      </span>
    </div>
  );
}
