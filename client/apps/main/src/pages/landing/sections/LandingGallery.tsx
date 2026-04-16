import './LandingGallery.css';

interface GalleryImage {
  src: string;
  caption: string;
  tall?: boolean;
}

const images: GalleryImage[] = [
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299351/mph_assets/gallery-1.jpg', caption: 'Modern Rooms', tall: true },
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299352/mph_assets/gallery-2.jpg', caption: 'Study Spaces' },
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299354/mph_assets/gallery-3.jpg', caption: 'Entertainment Lounge' },
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299355/mph_assets/gallery-4.jpg', caption: 'Campus Grounds' },
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299357/mph_assets/gallery-5.jpg', caption: 'Dining Experience', tall: true },
  { src: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299358/mph_assets/gallery-6.jpg', caption: 'Community Living' },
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
