import LazyImage from '@/components/ui/LazyImage';
import './GhanaianDishes.css';

const GALLERY_IMAGES = [
  {
    id: 1,
    name: 'Jollof and Chicken',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776788774/ghanaian_jollof_chicken_1776784870828_eevy9b.jpg',
    span: 'large'
  },
  {
    id: 2,
    name: 'Banku and Tilapia',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776788788/banku_grilled_tilapia_1776784902670_kqozld.jpg',
    span: 'normal'
  },
  {
    id: 3,
    name: 'Fufu',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776788787/ghanaian_fufu_light_soup_1776784608298_swa0fg.jpg',
    span: 'tall'
  },
  {
    id: 4,
    name: 'Special Waakye',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776788782/ghanaian_waakye_vibrant_1776784643233_ot8idi.jpg',
    span: 'normal'
  },
  {
    id: 5,
    name: 'Yam Chips & Chicken',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790014/yam_chips_cin6qy.jpg',
    span: 'normal'
  },
  {
    id: 6,
    name: 'Ampesi',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790012/ampesi_nzhgxw.jpg',
    span: 'large'
  },
  {
    id: 7,
    name: 'Noodles',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790013/noodles_wzken1.jpg',
    span: 'normal'
  },
  { 
    id: 8,
    name: 'Fried Rice',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790012/assorted_fried_rice_omdqnl.jpg',
    span:'normal'
  },
  {
    id: 9,
    name: 'Banku and Okro',
    img: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776790013/banku_and_okro_grwhoq.jpg',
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
