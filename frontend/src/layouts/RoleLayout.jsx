import {
  ArrowUpRight,
  BookOpen,
  House,
  LayoutDashboard,
  Menu,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import Button from '../components/Button.jsx';
import Dialog from '../components/Dialog.jsx';
import RouteMotion from '../components/RouteMotion.jsx';

function WorkspaceNav({ workspace, onNavigate }) {
  const base = `/${workspace.id}`;
  return (
    <nav className="workspace-nav" aria-label={`${workspace.name} navigation`}>
      <NavLink to={base} end onClick={onNavigate}>
        <LayoutDashboard size={19} aria-hidden="true" /> Dashboard
      </NavLink>
      <NavLink to={`${base}/guide`} onClick={onNavigate}>
        <BookOpen size={19} aria-hidden="true" /> Workspace guide
      </NavLink>
      <NavLink to="/" onClick={onNavigate}>
        <House size={19} aria-hidden="true" /> FixItNow home
      </NavLink>
    </nav>
  );
}

export default function RoleLayout({ workspace }) {
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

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
        <WorkspaceNav workspace={workspace} />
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
