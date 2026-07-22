import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isStaff, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const close = () => setOpen(false);

  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  return (
    <header className="nav">
      <div className="nav__inner">
        <Link to="/" className="nav__brand" onClick={close}>
          <span className="nav__mark" aria-hidden="true">
            SL
          </span>
          <span>
            Smart Library
            <small>Management System</small>
          </span>
        </Link>

        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <span className="sr-only">Toggle navigation</span>
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
        </button>

        <nav id="primary-nav" className={`nav__links ${open ? 'is-open' : ''}`}>
          <NavLink to="/" onClick={close} end>
            Catalogue
          </NavLink>

          {user && (
            <>
              <NavLink to="/dashboard" onClick={close}>
                Dashboard
              </NavLink>
              <NavLink to="/my-loans" onClick={close}>
                My loans
              </NavLink>
            </>
          )}

          {isStaff && (
            <NavLink to="/members" onClick={close}>
              Members
            </NavLink>
          )}

          {user ? (
            <div className="nav__account">
              <span className="nav__who">
                {user.name}
                <small>{user.membershipId}</small>
              </span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                Sign out
              </button>
            </div>
          ) : (
            <div className="nav__account">
              <NavLink to="/login" onClick={close}>
                Sign in
              </NavLink>
              <Link to="/register" className="btn btn--sm" onClick={close}>
                Join the library
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
