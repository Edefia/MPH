import './Highlights.css';

interface Highlight {
  title: string;
  description: string;
  image: string;
}

interface HighlightsProps {
  highlights: Highlight[];
}

export default function Highlights({ highlights }: HighlightsProps) {
  if (!highlights || highlights.length < 2) return null;

  return (
    <section className="highlights section-padding" aria-label="Featured highlights">
      <div className="container-luxury">
        <div className="highlights__grid">
          {/* Left text block */}
          <div className="highlights__text">
            <h2 className="highlights__heading">
              <em>{highlights[0].title}</em>
            </h2>
            <p className="highlights__description">{highlights[0].description}</p>
          </div>

          {/* Right card with image */}
          <div className="highlights__card">
            <div className="highlights__card-image-wrap">
              <img
                src={highlights[1].image}
                alt={highlights[1].title}
                className="highlights__card-image"
                loading="lazy"
              />
              <div className="highlights__card-overlay">
                <h3 className="highlights__card-title">{highlights[1].title}</h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
