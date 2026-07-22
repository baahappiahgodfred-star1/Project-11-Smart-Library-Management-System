import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { cedis, dueLabel, formatDate } from '../utils/format';

export default function MemberDetail() {
  const { id } = useParams();
  const { isAdmin, user: me } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const { data: d } = await api.get(`/members/${id}`);
      setData(d);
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

  const patch = async (body, successMessage) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/members/${id}`, body);
      setNotice(successMessage);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const returnLoan = async (loanId) => {
    setError('');
    setNotice('');
    try {
      const { data: d } = await api.patch(`/loans/${loanId}/return`);
      setNotice(d.message);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Spinner label="Loading member" />;
  if (!data) return <Alert tone="error">{error || 'Member not found'}</Alert>;

  const { member, loans, summary } = data;
  const isSelf = member.id === me.id;

  return (
    <section>
      <p className="crumbs">
        <Link to="/members">Members</Link> <span aria-hidden="true">›</span> {member.name}
      </p>

      <Alert tone="error" onDismiss={() => setError('')}>
        {error}
      </Alert>
      <Alert tone="success" onDismiss={() => setNotice('')}>
        {notice}
      </Alert>

      <header className="section-head">
        <div>
          <h1>{member.name}</h1>
          <p className="muted">
            <code>{member.membershipId}</code> · {member.email}
            {member.phone && <> · {member.phone}</>}
          </p>
          <p className="muted">Joined {formatDate(member.joinedAt)}</p>
        </div>

        <div className="member__actions">
          <span className={`pill pill--${member.active ? 'ok' : 'danger'}`}>
            {member.active ? 'Active' : 'Suspended'}
          </span>

          {!isSelf && (
            <button
              type="button"
              className={`btn btn--sm ${member.active ? 'btn--danger btn--ghost' : ''}`}
              onClick={() =>
                patch(
                  { active: !member.active },
                  member.active ? 'Membership suspended' : 'Membership reinstated'
                )
              }
            >
              {member.active ? 'Suspend' : 'Reinstate'}
            </button>
          )}

          {isAdmin && !isSelf && (
            <div className="field">
              <label htmlFor="role-select" className="sr-only">
                Role
              </label>
              <select
                id="role-select"
                value={member.role}
                onChange={(e) => patch({ role: e.target.value }, `Role changed to ${e.target.value}`)}
              >
                <option value="member">member</option>
                <option value="librarian">librarian</option>
                <option value="admin">admin</option>
              </select>
            </div>
          )}
        </div>
      </header>

      <div className="grid grid--stats">
        <div className="card stat">
          <p className="stat__value">{summary.totalBorrowed}</p>
          <p className="stat__label">Borrowed all time</p>
        </div>
        <div className="card stat">
          <p className="stat__value">{summary.currentlyOut}</p>
          <p className="stat__label">Currently out</p>
        </div>
        <div className={`card stat ${summary.overdue > 0 ? 'stat--danger' : ''}`}>
          <p className="stat__value">{summary.overdue}</p>
          <p className="stat__label">Overdue</p>
        </div>
        <div className="card stat">
          <p className="stat__value">{cedis(summary.finesOwed)}</p>
          <p className="stat__label">Fines accrued</p>
        </div>
      </div>

      <h2>Borrowing history</h2>

      {loans.length === 0 ? (
        <p className="muted">This member has not borrowed anything yet.</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">Borrowing history for {member.name}</caption>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">Borrowed</th>
                <th scope="col">Due</th>
                <th scope="col">Returned</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan) => {
                const due = dueLabel(loan.dueAt);
                const active = loan.status === 'active';

                return (
                  <tr key={loan._id}>
                    <td>
                      <Link to={`/books/${loan.book?._id}`}>{loan.book?.title}</Link>
                      <br />
                      <small className="muted">{loan.book?.author}</small>
                    </td>
                    <td>{formatDate(loan.borrowedAt)}</td>
                    <td>{formatDate(loan.dueAt)}</td>
                    <td>{formatDate(loan.returnedAt)}</td>
                    <td>
                      {active ? (
                        <span className={`pill pill--${due.tone}`}>{due.text}</span>
                      ) : (
                        <span className="pill pill--muted">
                          Returned{loan.finePesewas > 0 && ` · fine ${cedis(loan.finePesewas / 100)}`}
                        </span>
                      )}
                    </td>
                    <td>
                      {active && (
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => returnLoan(loan._id)}
                        >
                          Check in
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
