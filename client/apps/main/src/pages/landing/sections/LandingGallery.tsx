import './LandingGallery.css';

interface GalleryImage {
  src: string;
  caption: string;
  tall?: boolean;
}

const images: GalleryImage[] = [
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129164/metro-plus/restaurant/migrated/beii8ogm86gsnvfonyxj.jpg', caption: 'Modern Rooms', tall: true },
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129165/metro-plus/restaurant/migrated/zwmjat2ascmcsnxmglal.jpg', caption: 'Study Spaces' },
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129166/metro-plus/restaurant/migrated/jj5tzhrhshvmpvrirfsp.jpg', caption: 'Entertainment Lounge' },
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129168/metro-plus/restaurant/migrated/rppwmtitvzzgbwklnlhu.jpg', caption: 'Campus Grounds' },
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129169/metro-plus/restaurant/migrated/dm6s15som18irfdp040a.jpg', caption: 'Dining Experience', tall: true },
  { src: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129170/metro-plus/restaurant/migrated/mky0axjehxqv7kn5evfr.jpg', caption: 'Community Living' },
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
