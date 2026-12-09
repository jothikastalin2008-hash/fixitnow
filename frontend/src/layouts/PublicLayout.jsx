import { Activity } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import RouteMotion from '../components/RouteMotion.jsx';

export default function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="public-layout">
      <header className="public-header">
        <div className="page-container public-header-inner">
          <Brand />
          <nav aria-label="Main navigation">
            <NavLink to="/status" className="nav-status">
              <Activity size={17} aria-hidden="true" /> Platform status
            </NavLink>
          </nav>
        </div>
      </header>
      <main
        className="page-container public-main"
        id="main-content"
        tabIndex={-1}
      >
        <RouteMotion key={pathname}>
          <Outlet />
        </RouteMotion>
      </main>
      <footer className="public-footer">
        <div className="page-container">
          FixItNow <span>Maintenance management</span>
        </div>
      </footer>
    </div>
  );
}
