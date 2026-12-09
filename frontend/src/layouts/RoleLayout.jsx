import {
  ArrowUpRight,
  BookOpen,
  CircleUserRound,
  House,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import Dialog from '../components/Dialog.jsx';
import RouteMotion from '../components/RouteMotion.jsx';
import { useSession } from '../hooks/useSession.js';
import { useSubmission } from '../hooks/useSubmission.js';

function WorkspaceNav({ workspace, preview, onNavigate }) {
  const base = `${preview ? '/preview' : ''}/${workspace.id}`;
  const session = useSession();
  const navigate = useNavigate();
  const logout = useSubmission();
  return (
    <nav className="workspace-nav" aria-label={`${workspace.name} navigation`}>
      <NavLink to={base} end onClick={onNavigate}>
        <LayoutDashboard size={19} aria-hidden="true" /> Dashboard
      </NavLink>
      <NavLink to={`${base}/guide`} onClick={onNavigate}>
        <BookOpen size={19} aria-hidden="true" /> Workspace guide
      </NavLink>
      {!preview && (
        <>
          {workspace.id === 'admin' && (
            <NavLink to={`${base}/users`} onClick={onNavigate}>
              <Users size={19} aria-hidden="true" /> Users
            </NavLink>
          )}
          <NavLink to={`${base}/profile`} onClick={onNavigate}>
            <CircleUserRound size={19} aria-hidden="true" /> My profile
          </NavLink>
          <NavLink to={`${base}/settings`} onClick={onNavigate}>
            <Settings size={19} aria-hidden="true" /> Settings
          </NavLink>
        </>
      )}
      <NavLink to="/" onClick={onNavigate}>
        <House size={19} aria-hidden="true" /> FixItNow home
      </NavLink>
      {!preview && (
        <>
          <Button
            variant="plain"
            className="sign-out"
            disabled={logout.pending}
            onClick={() =>
              logout.submit(async () => {
                await session.signOut();
                navigate('/login', { replace: true });
              })
            }
          >
            <LogOut size={19} aria-hidden="true" />{' '}
            {logout.pending ? 'Signing out…' : 'Sign out'}
          </Button>
          {logout.error && (
            <p role="alert" className="identity-nav-error">
              {logout.error.message}
            </p>
          )}
        </>
      )}
    </nav>
  );
}

export default function RoleLayout({ workspace, preview = false }) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const session = useSession();

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 992px)');
    const closeDrawerOnDesktop = ({ matches }) => {
      if (matches) setDrawerOpen(false);
    };
    desktop.addEventListener('change', closeDrawerOnDesktop);
    return () => desktop.removeEventListener('change', closeDrawerOnDesktop);
  }, []);

  return (
    <div className="role-layout">
      <aside className="sidebar">
        <Brand />
        <div className="sidebar-label">{workspace.name} workspace</div>
        <WorkspaceNav workspace={workspace} preview={preview} />
      </aside>
      <div className="role-body">
        <header className="role-header">
          <Button
            variant="secondary"
            className="menu-toggle"
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu size={19} aria-hidden="true" /> Menu
          </Button>
          <span className="role-header-title">{workspace.name} workspace</span>
          {!preview && (
            <span className="account-name">{session.account.name}</span>
          )}
          <Button variant="plain" to="/status">
            Platform status <ArrowUpRight size={16} aria-hidden="true" />
          </Button>
        </header>
        <Dialog
          className="drawer"
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          title={`${workspace.name} navigation`}
        >
          <WorkspaceNav
            workspace={workspace}
            preview={preview}
            onNavigate={() => setDrawerOpen(false)}
          />
        </Dialog>
        <main id="main-content" className="role-main" tabIndex={-1}>
          <RouteMotion key={pathname}>
            <Outlet />
          </RouteMotion>
        </main>
      </div>
    </div>
  );
}
