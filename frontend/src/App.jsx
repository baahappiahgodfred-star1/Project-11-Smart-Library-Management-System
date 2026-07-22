import { Navigate, Route, Routes } from 'react-router-dom';

import Navbar from './components/Navbar';
import Spinner from './components/Spinner';
import { useAuth } from './context/AuthContext';

import Catalogue from './pages/Catalogue';
import BookDetail from './pages/BookDetail';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import MemberDetail from './pages/MemberDetail';
import Members from './pages/Members';
import MyLoans from './pages/MyLoans';
import Register from './pages/Register';

/** Route guard: signed-in users only, optionally staff only. */
function Protected({ children, staffOnly = false }) {
  const { user, loading, isStaff } = useAuth();

  if (loading) return <Spinner label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace />;
  if (staffOnly && !isStaff) return <Navigate to="/" replace />;

  return children;
}

export default function App() {
  return (
    <>
      <Navbar />

      <main className="page">
        <Routes>
          <Route path="/" element={<Catalogue />} />
          <Route path="/books/:id" element={<BookDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/dashboard"
            element={
              <Protected>
                <Dashboard />
              </Protected>
            }
          />
          <Route
            path="/my-loans"
            element={
              <Protected>
                <MyLoans />
              </Protected>
            }
          />
          <Route
            path="/members"
            element={
              <Protected staffOnly>
                <Members />
              </Protected>
            }
          />
          <Route
            path="/members/:id"
            element={
              <Protected staffOnly>
                <MemberDetail />
              </Protected>
            }
          />

          <Route
            path="*"
            element={
              <div className="empty">
                <h2>Page not found</h2>
                <p>That link does not lead anywhere.</p>
              </div>
            }
          />
        </Routes>
      </main>

      <footer className="site-footer">
        <p>
          Smart Library Management System, Project 11 &middot; built by Godfred Appiah Baah
        </p>
      </footer>
    </>
  );
}
