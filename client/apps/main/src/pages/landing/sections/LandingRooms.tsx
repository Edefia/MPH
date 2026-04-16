import './LandingRooms.css';

interface RoomType {
  title: string;
  badge: string;
  image: string;
  features: string[];
}

const rooms: RoomType[] = [
  {
    title: 'Single Occupancy',
    badge: '1 PERSON',
    image: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299370/mph_assets/room-single.jpg',
    features: [
      'En-suite bathroom',
      'Fully furnished with study desk',
      'Built-in wardrobe & kitchen cabinet',
      'Private kitchenette',
    ],
  },
  {
    title: 'Double Occupancy',
    badge: '2 PERSONS',
    image: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299367/mph_assets/room-double.jpg',
    features: [
      'En-suite facilities',
      'Two study desks & chairs',
      'Spacious shared layout',
      'Individual wardrobe space',
    ],
  },
  {
    title: 'Triple Occupancy',
    badge: '3 PERSONS',
    image: 'https://res.cloudinary.com/do1cb5bg0/image/upload/v1776299374/mph_assets/room-triple.jpg',
    features: [
      'En-suite kitchen & bath',
      'Three beds with personal space',
      'Shared study area',
      'Most affordable option',
    ],
  },
];

export default function LandingRooms() {
  return (
    <section className="landing-rooms" id="rooms" aria-label="Room Types">
      <div className="landing-rooms__inner">
        <p className="landing-rooms__label">ACCOMMODATION</p>
        <h2 className="landing-rooms__heading">Choose Your Ideal Space</h2>
        <p className="landing-rooms__desc">
          Every room is fully furnished with premium en-suite facilities, designed for both comfort and productivity.
        </p>

        <div className="landing-rooms__grid">
          {rooms.map((room) => (
            <div key={room.title} className="room-card">
              <div className="room-card__image-wrap">
                <img src={room.image} alt={room.title} className="room-card__image" />
                <span className="room-card__badge">{room.badge}</span>
              </div>
              <div className="room-card__body">
                <h3 className="room-card__title">{room.title}</h3>
                <ul className="room-card__features">
                  {room.features.map((f) => (
                    <li key={f} className="room-card__feature">{f}</li>
                  ))}
                </ul>
                <a href="#contact" className="room-card__cta">INQUIRE NOW</a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
