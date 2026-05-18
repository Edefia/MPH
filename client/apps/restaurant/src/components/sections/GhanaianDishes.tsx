import LazyImage from '@/components/ui/LazyImage';
import './GhanaianDishes.css';

const GALLERY_IMAGES = [
  {
    id: 1,
    name: 'Jollof and Chicken',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129153/metro-plus/restaurant/migrated/mrht6gz0napdysg4dena.jpg',
    span: 'large'
  },
  {
    id: 2,
    name: 'Banku and Tilapia',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129155/metro-plus/restaurant/migrated/hn2vft1xhs7fqvrkwsso.jpg',
    span: 'normal'
  },
  {
    id: 3,
    name: 'Fufu',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129156/metro-plus/restaurant/migrated/f36n0max9olbuweatzy0.jpg',
    span: 'tall'
  },
  {
    id: 4,
    name: 'Special Waakye',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129157/metro-plus/restaurant/migrated/mho2lf9qottmk36do4jd.jpg',
    span: 'normal'
  },
  {
    id: 5,
    name: 'Yam Chips & Chicken',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129152/metro-plus/restaurant/migrated/bcf1igu4oamuklarugo1.jpg',
    span: 'normal'
  },
  {
    id: 6,
    name: 'Ampesi',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129158/metro-plus/restaurant/migrated/pgkj7yesq0l9nfhofb75.jpg',
    span: 'large'
  },
  {
    id: 7,
    name: 'Noodles',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129159/metro-plus/restaurant/migrated/uolmknvz8auvshlw7dij.jpg',
    span: 'normal'
  },
  { 
    id: 8,
    name: 'Fried Rice',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129161/metro-plus/restaurant/migrated/q6hrdz8fdvbcpdhkr6yi.jpg',
    span:'normal'
  },
  {
    id: 9,
    name: 'Banku and Okro',
    img: 'https://res.cloudinary.com/dub6yg3rb/image/upload/v1779129162/metro-plus/restaurant/migrated/hnjehkzndzdol2pcvz1f.jpg',
    span:'normal'
  }


];

export default function GhanaianDishes() {
  return (
    <section className="section-padding gallery-section" id="gallery">
      <div className="container-wide">
        <div className="gallery-header">
          <p className="gallery-subtitle">A TASTE OF HOME</p>
          <h2 className="gallery-title">Local Favorites</h2>
        </div>

        <div className="gallery-grid">
          {GALLERY_IMAGES.map((item, index) => (
            <div 
              key={item.id} 
              className={`gallery-item gallery-item--${item.span} fade-in`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <LazyImage src={item.img} alt={item.name} wrapClassName="gallery-item__lazy" />
              <div className="gallery-item-overlay">
                <h3>{item.name}</h3>
                <a href="#call-to-order" className="gallery-order-btn">Order Now</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
