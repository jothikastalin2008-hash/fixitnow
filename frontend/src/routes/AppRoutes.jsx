import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout.jsx';
import RoleLayout from '../layouts/RoleLayout.jsx';
import Landing from '../pages/shared/Landing.jsx';
import NotFound from '../pages/shared/NotFound.jsx';
import Workspace from '../pages/shared/Workspace.jsx';
import WorkspaceGuide from '../pages/shared/WorkspaceGuide.jsx';
import PlatformStatus from '../pages/shared/PlatformStatus.jsx';
import { workspaces } from './workspaces.js';

export default function AppRoutes() {
  // Module 02 can wrap workspace routes in its session and role boundary.
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="status" element={<PlatformStatus />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      {workspaces.map((workspace) => (
        <Route
          key={workspace.id}
          path={workspace.id}
          element={<RoleLayout workspace={workspace} />}
        >
          <Route index element={<Workspace workspace={workspace} />} />
          <Route
            path="guide"
            element={<WorkspaceGuide workspace={workspace} />}
          />
        </Route>
      ))}
    </Routes>
  );
}
