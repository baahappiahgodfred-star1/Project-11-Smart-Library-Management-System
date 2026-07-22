import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import BookCover from '../components/BookCover';
import Spinner from '../components/Spinner';
import { dueLabel, formatDate } from '../utils/format';

export default function MyLoans() {
  const [loans, setLoans] = useState([]);
  const [filter, setFilter] = useState('active');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async (status = filter) => {
    setLoading(true);
    try {
      const { data } = await api.get('/loans', { params: { status } });
      setLoans(data.loans);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const act = async (loanId, action) => {
    setError('');
    setNotice('');
    try {
      const { data } = await api.patch(`/loans/${loanId}/${action}`);
      setNotice(data.message);
      await load(filter);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <section>
      <header className="section-head">
        <div>
          <h1>My loans</h1>
          <p className="muted">Up to three titles at a time, fourteen days each, renewable twice.</p>
        </div>

        <div className="field">
          <label htmlFor="loan-filter">Show</label>
          <select id="loan-filter" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="active">Currently borrowed</option>
            <option value="overdue">Overdue only</option>
            <option value="returned">Returned</option>
            <option value="">Everything</option>
          </select>
        </div>
      </header>

      <Alert tone="error" onDismiss={() => setError('')}>
        {error}
      </Alert>
      <Alert tone="success" onDismiss={() => setNotice('')}>
        {notice}
      </Alert>

      {loading ? (
        <Spinner label="Loading your loans" />
      ) : loans.length === 0 ? (
        <div className="empty">
          <h2>Nothing here</h2>
          <p>You have no loans matching that filter.</p>
          <Link to="/" className="btn">
            Browse the catalogue
          </Link>
        </div>
      ) : (
        <ul className="loan-list">
          {loans.map((loan) => {
            const due = dueLabel(loan.dueAt);
            const isActive = loan.status === 'active';

            return (
              <li key={loan._id} className="card loan">
                <BookCover book={loan.book} size="sm" />

                <div className="loan__body">
                  <h2>
                    <Link to={`/books/${loan.book?._id}`}>{loan.book?.title}</Link>
                  </h2>
                  <p className="muted">{loan.book?.author}</p>

                  <p className="loan__dates">
                    Borrowed {formatDate(loan.borrowedAt)}
                    {loan.returnedAt && <> · Returned {formatDate(loan.returnedAt)}</>}
                    {loan.renewals > 0 && <> · Renewed {loan.renewals}×</>}
                  </p>
                </div>

                <div className="loan__side">
                  {isActive ? (
                    <span className={`pill pill--${due.tone}`}>{due.text}</span>
                  ) : (
                    <span className="pill pill--muted">Returned</span>
                  )}

                  {isActive && (
                    <div className="loan__actions">
                      <button type="button" className="btn btn--sm" onClick={() => act(loan._id, 'return')}>
                        Return
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => act(loan._id, 'renew')}
                        disabled={loan.renewals >= 2 || due.tone === 'danger'}
                        title={
                          loan.renewals >= 2
                            ? 'Already renewed twice'
                            : due.tone === 'danger'
                              ? 'Overdue loans cannot be renewed'
                              : undefined
                        }
                      >
                        Renew
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
