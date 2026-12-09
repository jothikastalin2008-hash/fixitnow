import { Outlet } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Card from '../../components/Card.jsx';
import courtyard from '../../assets/residential-courtyard.webp';

export default function AuthLayout() {
  return (
    <div className="auth-layout">
      <div className="auth-image" aria-hidden="true">
        <img src={courtyard} width="1200" height="800" alt="" />
        <div>
          <ShieldCheck size={23} /> FixItNow account access
        </div>
      </div>
      <Card className="auth-card">
        <Outlet />
      </Card>
    </div>
  );
}
