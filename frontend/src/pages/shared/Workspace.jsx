import { ArrowRight, Info } from 'lucide-react';
import Button from '../../components/Button.jsx';
import Card from '../../components/Card.jsx';

export default function Workspace({ workspace, preview = false }) {
  const Icon = workspace.icon;
  return (
    <>
      <section className="workspace-intro" aria-labelledby="workspace-title">
        <div className="icon-tile">
          <Icon size={24} aria-hidden="true" />
        </div>
        <h1 id="workspace-title">{workspace.name} dashboard</h1>
        <p>{workspace.summary}</p>
        <Button variant="secondary" to="guide">
          View workspace guide <ArrowRight size={17} aria-hidden="true" />
        </Button>
      </section>
      <div className="preview-note">
        <Info size={20} aria-hidden="true" />
        <p>
          {preview ? (
            <>
              <strong>Workspace preview.</strong>{' '}
              <Button variant="plain" to="/login">
                Sign in to manage your account
              </Button>
            </>
          ) : (
            'Your profile and settings are available in the workspace navigation.'
          )}
        </p>
      </div>
      <section aria-labelledby="workflow-heading">
        <h2 id="workflow-heading">Maintenance workflow</h2>
        <div className="workspace-grid workflow-grid">
          {workspace.areas.map(({ id, name, detail, icon: AreaIcon }) => (
            <Card as="article" key={id}>
              <div className="icon-tile">
                <AreaIcon size={22} aria-hidden="true" />
              </div>
              <h3>{name}</h3>
              <p className="muted">{detail}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
