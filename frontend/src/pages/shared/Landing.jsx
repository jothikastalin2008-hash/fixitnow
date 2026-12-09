import { ArrowDown, ArrowUpRight, Building2 } from 'lucide-react';
import building from '../../assets/residential-courtyard.webp';
import Card from '../../components/Card.jsx';
import Button from '../../components/Button.jsx';
import { workspaces } from '../../routes/workspaces.js';

export default function Landing() {
  return (
    <>
      <section className="hero" aria-labelledby="landing-title">
        <div className="hero-copy">
          <div className="hero-label">
            <Building2 aria-hidden="true" size={18} /> Building maintenance
          </div>
          <h1 id="landing-title">
            Maintenance, <span>made clear.</span>
          </h1>
          <p>
            One place for residents to report issues, technicians to manage
            repairs, and administrators to keep work moving.
          </p>
          <div className="landing-actions">
            <Button to="/login" variant="hero">
              Sign in <ArrowUpRight size={18} aria-hidden="true" />
            </Button>
            <a className="button button--secondary" href="#workspaces">
              Explore workspaces <ArrowDown size={18} aria-hidden="true" />
            </a>
          </div>
        </div>
        <img
          src={building}
          width="1200"
          height="800"
          alt=""
          fetchPriority="high"
          className="hero-image"
        />
      </section>
      <section
        id="workspaces"
        className="landing-workspaces"
        aria-labelledby="workspace-heading"
      >
        <h2 id="workspace-heading">Choose a workspace</h2>
        <p className="muted">
          Preview the layout for each role or sign in to access your account.
        </p>
        <div className="workspace-grid">
          {workspaces.map(({ id, name, summary, icon: Icon }) => (
            <Card key={id} as="article" className="workspace-card">
              <div className="icon-tile">
                <Icon aria-hidden="true" size={23} />
              </div>
              <h3>{name}</h3>
              <p className="muted">{summary}</p>
              <Button
                to={`/preview/${id}`}
                variant="plain"
                className="workspace-link"
              >
                Open {name.toLowerCase()} preview{' '}
                <ArrowUpRight size={17} aria-hidden="true" />
              </Button>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
