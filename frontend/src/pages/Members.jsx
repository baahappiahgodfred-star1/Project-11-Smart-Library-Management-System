import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import api from '../api';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import { formatDate } from '../utils/format';

export default function Members() {
  const [members, setMembers] = useState([]);
  const [q, setQ] = useState('');
  const [role, setRole] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/members', {
          params: { q, role },
          signal: controller.signal,
        });
        setMembers(data.members);
      } catch (err) {
        if (err.name !== 'CanceledError') setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q, role]);

  return (
    <section>
      <header className="section-head">
        <div>
          <h1>Members</h1>
          <p className="muted">{members.length} record{members.length === 1 ? '' : 's'}</p>
        </div>
      </header>

      <div className="filters">
        <div className="field field--grow">
          <label htmlFor="member-search">Search</label>
          <input
            id="member-search"
            type="search"
            placeholder="Name, email or membership number"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="member-role">Role</label>
          <select id="member-role" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="all">All roles</option>
            <option value="member">Members</option>
            <option value="librarian">Librarians</option>
            <option value="admin">Admins</option>
          </select>
        </div>
      </div>

      <Alert tone="error" onDismiss={() => setError('')}>
        {error}
      </Alert>

      {loading ? (
        <Spinner label="Loading members" />
      ) : members.length === 0 ? (
        <div className="empty">
          <h2>No members match that</h2>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="sr-only">Library members</caption>
            <thead>
              <tr>
                <th scope="col">Member</th>
                <th scope="col">Membership</th>
                <th scope="col">Role</th>
                <th scope="col">Joined</th>
                <th scope="col">On loan</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>
                    <Link to={`/members/${m.id}`}>{m.name}</Link>
                    <br />
                    <small className="muted">{m.email}</small>
                  </td>
                  <td>
                    <code>{m.membershipId}</code>
                  </td>
                  <td>
                    <span className={`pill pill--${m.role === 'member' ? 'muted' : 'ok'}`}>{m.role}</span>
                  </td>
                  <td>{formatDate(m.joinedAt)}</td>
                  <td>{m.activeLoans}</td>
                  <td>
                    <span className={`pill pill--${m.active ? 'ok' : 'danger'}`}>
                      {m.active ? 'Active' : 'Suspended'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
