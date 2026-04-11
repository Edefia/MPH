import { ArrowLeft } from 'lucide-react';
import './BackNav.css';

export default function BackNav() {
  return (
    <section className="backnav section-padding" aria-label="Navigation">
      <div className="container-luxury">
        <a href="#" className="backnav__link">
          <ArrowLeft size={20} strokeWidth={1.5} />
          <span className="backnav__text">Restaurants & Bars</span>
        </a>
      </div>
    </section>
  );
}
