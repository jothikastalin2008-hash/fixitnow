import { HousePlug } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="FixItNow home">
      <span className="brand-mark">
        <HousePlug aria-hidden="true" size={22} strokeWidth={2} />
      </span>
      <span>
        FixIt<span className="brand-accent">Now</span>
      </span>
    </Link>
  );
}
