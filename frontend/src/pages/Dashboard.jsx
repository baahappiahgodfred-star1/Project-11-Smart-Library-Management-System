import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { cedis, formatDate } from '../utils/format';

function Stat({ label, value, hint, tone = '' }) {
  return (
    <div className={`card stat ${tone && `stat--${tone}`}`}>
      <p className="stat__value">{value}</p>
      <p className="stat__label">{label}</p>
      {hint && <p className="stat__hint">{hint}</p>}
    </div>
  );
}

export default function Dashboard() {
  const { user, isStaff } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/stats/dashboard')
      .then(({ data: d }) => setData(d))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Building your dashboard" />;
  if (error) return <Alert tone="error">{error}</Alert>;
  if (!data) return null;

  const { stats } = data;

  // ---- Member view -----------------------------------------------------
  if (!isStaff) {
    return (
      <section>
        <header className="section-head">
          <div>
            <h1>Welcome back, {user.name.split(' ')[0]}</h1>
            <p className="muted">Membership {user.membershipId}</p>
          </div>
        </header>

        <div className="grid grid--stats">
          <Stat label="Books out" value={stats.booksOut} hint="Limit is 3 at a time" />
          <Stat
            label="Overdue"
            value={stats.overdue}
            tone={stats.overdue > 0 ? 'danger' : ''}
            hint={stats.overdue > 0 ? 'Return these to avoid further fines' : 'Nothing late'}
          />
          <Stat label="Borrowed all time" value={stats.totalBorrowed} />
          <Stat label="Fines" value={cedis(stats.finesOwed)} hint="50p per day late" />
        </div>

        <div className="cta-row">
          <Link to="/my-loans" className="btn">
            See my loans
          </Link>
          <Link to="/" className="btn btn--ghost">
            Browse the catalogue
          </Link>
        </div>
      </section>
    );
  }

  // ---- Staff view ------------------------------------------------------
  const { popular = [], byGenre = [], recent = [] } = data;
  const busiestGenre = byGenre[0];

  return (
    <section>
      <header className="section-head">
        <div>
          <h1>Librarian desk</h1>
          <p className="muted">Live picture of the collection, the shelf and the chase list.</p>
        </div>
      </header>

      <div className="grid grid--stats">
        <Stat label="Titles" value={stats.titles} hint={`${stats.totalCopies} physical copies`} />
        <Stat label="On loan" value={stats.onLoan} hint={`${stats.availableCopies} on the shelf`} />
        <Stat
          label="Overdue"
          value={stats.overdue}
          tone={stats.overdue > 0 ? 'danger' : ''}
          hint={stats.overdue > 0 ? 'Needs chasing' : 'All clear'}
        />
        <Stat label="Active members" value={stats.activeMembers} />
        <Stat label="Shelf utilisation" value={`${stats.utilisation}%`} hint="Copies out vs stocked" />
        <Stat
          label="Busiest genre"
          value={busiestGenre?._id || ', '}
          hint={busiestGenre ? `${busiestGenre.borrowed} loans` : ''}
        />
      </div>

      <div className="panels">
        <div className="card panel">
          <h2>Most borrowed</h2>
          {popular.length === 0 ? (
            <p className="muted">Nothing borrowed yet.</p>
          ) : (
            <ol className="ranked">
              {popular.map((b) => (
                <li key={b._id}>
                  <Link to={`/books/${b._id}`}>{b.title}</Link>
                  <span className="muted">{b.author}</span>
                  <span className="pill pill--muted">{b.timesBorrowed}</span>
                </li>
              ))}
            </ol>
          )}
        </div>

        <div className="card panel">
          <h2>Recent activity</h2>
          {recent.length === 0 ? (
            <p className="muted">No loans recorded yet.</p>
          ) : (
            <ul className="activity">
              {recent.map((l) => (
                <li key={l._id}>
                  <span>
                    <strong>{l.user?.name}</strong> borrowed <em>{l.book?.title}</em>
                  </span>
                  <span className="muted">{formatDate(l.borrowedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="cta-row">
        <Link to="/members" className="btn">
          Member directory
        </Link>
        <Link to="/" className="btn btn--ghost">
          Catalogue
        </Link>
      </div>
    </section>
  );
}
