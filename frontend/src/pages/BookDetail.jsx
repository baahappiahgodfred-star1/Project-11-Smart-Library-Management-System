import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import BookCover from '../components/BookCover';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';

export default function BookDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isStaff } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/books/${id}`);
      setBook(data.book);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const borrow = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await api.post('/loans', { bookId: id });
      setNotice('Borrowed. It is due back in 14 days, see "My loans".');
      await load(); // refresh so the availability count reflects the new loan
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm(`Remove "${book.title}" from the catalogue?`)) return;
    setError('');
    try {
      await api.delete(`/books/${id}`);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Spinner label="Loading this title" />;

  if (!book) {
    return (
      <div className="empty">
        <h2>Book not found</h2>
        <Alert tone="error">{error}</Alert>
        <Link to="/" className="btn">
          Back to the catalogue
        </Link>
      </div>
    );
  }

  const onShelf = book.availableCopies > 0;

  return (
    <article className="detail">
      <p className="crumbs">
        <Link to="/">Catalogue</Link> <span aria-hidden="true">›</span> {book.title}
      </p>

      <Alert tone="error" onDismiss={() => setError('')}>
        {error}
      </Alert>
      <Alert tone="success" onDismiss={() => setNotice('')}>
        {notice}
      </Alert>

      <div className="detail__grid">
        <div className="detail__cover">
          <BookCover book={book} size="lg" />
        </div>

        <div className="detail__body">
          <span className="tag">{book.genre}</span>
          <h1>{book.title}</h1>
          <p className="detail__author">{book.author}</p>

          {book.description && <p className="detail__desc">{book.description}</p>}

          <dl className="detail__meta">
            <div>
              <dt>ISBN</dt>
              <dd>{book.isbn}</dd>
            </div>
            <div>
              <dt>Published</dt>
              <dd>{book.publishedYear || ', '}</dd>
            </div>
            <div>
              <dt>Publisher</dt>
              <dd>{book.publisher || ', '}</dd>
            </div>
            <div>
              <dt>Shelf</dt>
              <dd>{book.shelf || ', '}</dd>
            </div>
            <div>
              <dt>Copies</dt>
              <dd>
                {book.availableCopies} available of {book.totalCopies}
              </dd>
            </div>
            <div>
              <dt>Borrowed</dt>
              <dd>
                {book.timesBorrowed} time{book.timesBorrowed === 1 ? '' : 's'}
              </dd>
            </div>
          </dl>

          <p className={`availability ${onShelf ? 'is-in' : 'is-out'}`}>
            {onShelf ? 'Available now' : 'Every copy is currently on loan'}
          </p>

          <div className="detail__actions">
            {user ? (
              <button type="button" className="btn" onClick={borrow} disabled={!onShelf || busy}>
                {busy ? 'Borrowing…' : onShelf ? 'Borrow this book' : 'Unavailable'}
              </button>
            ) : (
              <Link to="/login" className="btn">
                Sign in to borrow
              </Link>
            )}

            {isStaff && (
              <button type="button" className="btn btn--danger btn--ghost" onClick={remove}>
                Remove from catalogue
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
