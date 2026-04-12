import './LandingGallery.css';

interface GalleryImage {
  src: string;
  caption: string;
  tall?: boolean;
}

const images: GalleryImage[] = [
  { src: '/images/gallery-1.jpg', caption: 'Modern Rooms', tall: true },
  { src: '/images/gallery-2.jpg', caption: 'Study Spaces' },
  { src: '/images/gallery-3.jpg', caption: 'Entertainment Lounge' },
  { src: '/images/gallery-4.jpg', caption: 'Campus Grounds' },
  { src: '/images/gallery-5.jpg', caption: 'Dining Experience', tall: true },
  { src: '/images/gallery-6.jpg', caption: 'Community Living' },
];

export default function LandingGallery() {
  return (
    <section className="landing-gallery" id="gallery" aria-label="Gallery">
      <div className="landing-gallery__inner">
        <p className="landing-gallery__label">GALLERY</p>
        <h2 className="landing-gallery__heading">Life at Metro Plus</h2>

        <div className="landing-gallery__grid">
          {images.map((img) => (
            <div key={img.caption} className={`gallery-item ${img.tall ? 'gallery-item--tall' : ''}`}>
              <img src={img.src} alt={img.caption} className="gallery-item__image" />
              <div className="gallery-item__overlay">
                <span className="gallery-item__caption">{img.caption}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
