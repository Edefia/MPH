import './Atmosphere.css';

interface AtmosphereProps {
  image: string;
  alt?: string;
}

export default function Atmosphere({ image, alt = 'Restaurant atmosphere' }: AtmosphereProps) {
  return (
    <section className="atmosphere" id="gallery" aria-label="Restaurant atmosphere">
      <div className="atmosphere__image-wrap">
        <img
          src={image}
          alt={alt}
          className="atmosphere__image"
          loading="lazy"
        />
      </div>
    </section>
  );
}
