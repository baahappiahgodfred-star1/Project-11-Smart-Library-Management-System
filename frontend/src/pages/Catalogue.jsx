import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import BookCover from '../components/BookCover';
import Spinner from '../components/Spinner';

export default function Catalogue() {
  const [books, setBooks] = useState([]);
  const [genres, setGenres] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });

  const [q, setQ] = useState('');
  const [genre, setGenre] = useState('all');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [sort, setSort] = useState('title');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/books/genres')
      .then(({ data }) => setGenres(data.genres))
      .catch(() => setGenres([]));
  }, []);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/books', {
        params: { q, genre, available: availableOnly ? 'true' : undefined, sort, page, limit: 12 },
        signal,
      });
      setBooks(data.books);
      setMeta({ total: data.total, page: data.page, pages: data.pages });
    } catch (err) {
      if (err.name !== 'CanceledError') setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [q, genre, availableOnly, sort, page]);

  // Debounced so typing in the search box does not fire a request per keystroke.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => load(controller.signal), 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [load]);

  // Any filter change puts us back on page one, otherwise you can end up on
  // page 4 of a result set that now only has one page.
  const onFilterChange = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <section className="hero">
        <div className="hero__text">
          <p className="eyebrow">Smart Library Management System</p>
          <h1>Find something worth borrowing</h1>
          <p>
            {meta.total} title{meta.total === 1 ? '' : 's'} in the catalogue, search by title,
            author or ISBN, and see at a glance what is actually on the shelf.
          </p>
        </div>
      </section>

      <section className="filters" aria-label="Catalogue filters">
        <div className="field field--grow">
          <label htmlFor="search">Search</label>
          <input
            id="search"
            type="search"
            placeholder="Title, author or ISBN"
            value={q}
            onChange={(e) => onFilterChange(setQ)(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="genre">Genre</label>
          <select id="genre" value={genre} onChange={(e) => onFilterChange(setGenre)(e.target.value)}>
            <option value="all">All genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="sort">Sort by</label>
          <select id="sort" value={sort} onChange={(e) => onFilterChange(setSort)(e.target.value)}>
            <option value="title">Title</option>
            <option value="author">Author</option>
            <option value="newest">Recently added</option>
            <option value="popular">Most borrowed</option>
          </select>
        </div>

        <div className="field field--check">
          <input
            id="available"
            type="checkbox"
            checked={availableOnly}
            onChange={(e) => onFilterChange(setAvailableOnly)(e.target.checked)}
          />
          <label htmlFor="available">On the shelf only</label>
        </div>
      </section>

      <Alert tone="error" onDismiss={() => setError('')}>
        {error}
      </Alert>

      {loading ? (
        <Spinner label="Loading the catalogue" />
      ) : books.length === 0 ? (
        <div className="empty">
          <h2>Nothing matches that</h2>
          <p>Try a different search term, or clear the filters.</p>
        </div>
      ) : (
        <ul className="grid grid--books">
          {books.map((book) => (
            <li key={book._id} className="card book">
              <Link to={`/books/${book._id}`} className="book__link">
                <BookCover book={book} />
                <div className="book__body">
                  <span className="tag">{book.genre}</span>
                  <h2>{book.title}</h2>
                  <p className="muted">{book.author}</p>
                  <p
                    className={`availability ${book.availableCopies > 0 ? 'is-in' : 'is-out'}`}
                  >
                    {book.availableCopies > 0
                      ? `${book.availableCopies} of ${book.totalCopies} on the shelf`
                      : 'All copies on loan'}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {meta.pages > 1 && (
        <nav className="pager" aria-label="Catalogue pages">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={meta.page <= 1}
          >
            Previous
          </button>
          <span>
            Page {meta.page} of {meta.pages}
          </span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => setPage((p) => Math.min(meta.pages, p + 1))}
            disabled={meta.page >= meta.pages}
          >
            Next
          </button>
        </nav>
      )}
    </>
  );
}
