import { Navigate, Outlet } from 'react-router-dom';
import Button from '../components/Button.jsx';
import Skeleton from '../components/Skeleton.jsx';
import { roleHome } from '../context/session.js';
import { useSession } from '../hooks/useSession.js';

export default function RoleGate({ role, children }) {
  const session = useSession();
  if (session.status === 'loading' || session.status === 'unavailable') {
    return (
      <main
        id="main-content"
        tabIndex={-1}
        className="page-container status-page auth-wait"
      >
        <h1>Checking account access</h1>
        {session.status === 'loading' ? (
          <Skeleton label="Checking session" />
        ) : (
          <>
            <p role="alert">Account access could not be checked.</p>
            <Button onClick={session.retry}>Try again</Button>
          </>
        )}
      </main>
    );
  }
  if (session.status !== 'ready') return <Navigate to="/login" replace />;
  if (role && session.account.role !== role)
    return <Navigate to={roleHome(session.account)} replace />;
  return children || <Outlet />;
}
