import { Link, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { InboxIcon, LogoutIcon, PlusCircleIcon } from './Icons';

function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  const onNewPage = pathname === '/inquiries/new';
  const onInquiries = pathname.startsWith('/inquiries') && !onNewPage; // list + detail

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/inquiries" className="brand">
          <span className="brand-mark"><InboxIcon size={17} /></span>
          Inquiry Desk
        </Link>

        <nav className="nav" aria-label="Main">
          <Link
            to="/inquiries"
            className={`nav-link${onInquiries ? ' active' : ''}`}
            aria-current={onInquiries ? 'page' : undefined}
          >
            <InboxIcon />
            <span>Inquiries</span>
          </Link>
          <Link
            to="/inquiries/new"
            className={`nav-link${onNewPage ? ' active' : ''}`}
            aria-current={onNewPage ? 'page' : undefined}
          >
            <PlusCircleIcon />
            <span>New inquiry</span>
          </Link>
        </nav>

        <div className="user-card">
          <span className="avatar">{initialsOf(user.name)}</span>
          <div className="user-meta">
            <span className="user-name">{user.name}</span>
            <span className="user-role">{user.role}</span>
          </div>
          <button type="button" className="icon-btn" onClick={logout} aria-label="Sign out" title="Sign out">
            <LogoutIcon />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
