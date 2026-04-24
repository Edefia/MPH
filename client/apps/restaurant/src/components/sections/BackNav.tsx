import { ArrowLeft } from 'lucide-react';
import './BackNav.css';

export default function BackNav() {
  return (
    <section className="backnav section-padding" aria-label="Navigation">
      <div className="container-luxury">
        <a href="https://metro-hostel.vercel.app" className="backnav__link">
          <ArrowLeft size={20} strokeWidth={1.5} />
          <span className="backnav__text">Back to Hostel</span>
        </a>
      </div>
    </section>
  );
}
