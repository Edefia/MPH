const Instagram = ({ size = 24 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);
import './Introduction.css';

interface IntroductionProps {
  heading: string;
  description: string;
  instagramUrl?: string;
}

export default function Introduction({ heading, description, instagramUrl }: IntroductionProps) {
  // Split description into paragraphs
  const paragraphs = description.split('\n\n').filter(Boolean);

  return (
    <section className="introduction section-padding" id="experience" aria-label="About the restaurant">
      <div className="container-luxury">
        <div className="introduction__grid">
          <div className="introduction__heading-col">
            <h2 className="introduction__heading">{heading}</h2>
          </div>
          <div className="introduction__text-col">
            {paragraphs.map((p, i) => (
              <p key={i} className="introduction__paragraph">{p}</p>
            ))}
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="introduction__instagram"
                aria-label="Follow us on Instagram"
              >
                <Instagram size={16} />
                <span>INSTAGRAM</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
