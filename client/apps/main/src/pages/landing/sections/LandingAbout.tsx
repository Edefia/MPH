import './LandingAbout.css';

export default function LandingAbout() {
  return (
    <section className="landing-about" id="about" aria-label="About Metro Plus Hostel">
      <div className="landing-about__inner">
        <div className="landing-about__grid">
          <div>
            <h2 className="landing-about__heading">
              Where Comfort Meets Academic Excellence
            </h2>
          </div>
          <div className="landing-about__text-col">
            <p className="landing-about__paragraph">
              Metro Plus Hostel is more than just accommodation — it is a carefully
              curated living experience designed for students who demand more. Every
              detail, from our fully furnished rooms to our 24-hour security systems,
              has been thoughtfully designed to support your academic journey.
            </p>
            <p className="landing-about__paragraph">
              Nestled in a prime location with easy access to campus, our hostel offers
              high-speed Wi-Fi, premium entertainment facilities, on-site dining through
              our Metro Plus Kitchen, and a vibrant community of like-minded individuals
              committed to success.
            </p>
            <p className="landing-about__slogan">
              "Inspiring Minds, Building Futures: Your Path to Success Starts Here"
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
