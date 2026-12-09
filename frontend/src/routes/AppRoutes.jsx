import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout.jsx';
import RoleLayout from '../layouts/RoleLayout.jsx';
import Landing from '../pages/shared/Landing.jsx';
import NotFound from '../pages/shared/NotFound.jsx';
import RoleGate from './RoleGate.jsx';
import { workspaces } from './workspaces.js';

const Profile = lazy(() => import('../pages/shared/Profile.jsx'));
const Settings = lazy(() => import('../pages/shared/Settings.jsx'));
const AuthLayout = lazy(() => import('../pages/auth/AuthLayout.jsx'));
const AccountForm = lazy(() => import('../pages/auth/AccountForm.jsx'));
const RequestEmail = lazy(() => import('../pages/auth/RequestEmail.jsx'));
const TokenAction = lazy(() => import('../pages/auth/TokenAction.jsx'));
const Users = lazy(() => import('../pages/admin/Users.jsx'));
const Workspace = lazy(() => import('../pages/shared/Workspace.jsx'));
const WorkspaceGuide = lazy(() => import('../pages/shared/WorkspaceGuide.jsx'));
const PlatformStatus = lazy(() => import('../pages/shared/PlatformStatus.jsx'));

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="status" element={<PlatformStatus />} />
        <Route element={<AuthLayout />}>
          <Route path="login" element={<AccountForm />} />
          <Route
            path="register"
            element={<AccountForm key="registration" registration />}
          />
          <Route
            path="resend-verification"
            element={<RequestEmail key="resend" resend />}
          />
          <Route
            path="forgot-password"
            element={<RequestEmail key="forgot" />}
          />
          <Route
            path="verify-email"
            element={<TokenAction key="verification" action="verify" />}
          />
          <Route
            path="reset-password"
            element={<TokenAction key="reset" action="reset" />}
          />
          <Route
            path="confirm-email-change"
            element={<TokenAction key="change" action="change" />}
          />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
      {workspaces.map((workspace) => (
        <Route
          key={workspace.id}
          path={`preview/${workspace.id}`}
          element={<RoleLayout workspace={workspace} preview />}
        >
          <Route index element={<Workspace workspace={workspace} preview />} />
          <Route
            path="guide"
            element={<WorkspaceGuide workspace={workspace} />}
          />
        </Route>
      ))}
      {workspaces.map((workspace) => (
        <Route
          key={workspace.id}
          path={workspace.id}
          element={
            <RoleGate role={workspace.name}>
              <RoleLayout workspace={workspace} />
            </RoleGate>
          }
        >
          <Route index element={<Workspace workspace={workspace} />} />
          <Route
            path="guide"
            element={<WorkspaceGuide workspace={workspace} />}
          />
          <Route path="profile" element={<Profile />} />
          <Route path="settings" element={<Settings />} />
          {workspace.id === 'admin' && (
            <Route path="users" element={<Users />} />
          )}
        </Route>
      ))}
    </Routes>
  );
}
