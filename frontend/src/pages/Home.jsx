
import landingPagePic from '../assets/LandingpagePic.png';

const roles = [
  {
    icon: '🎁',
    title: 'Donate essentials',
    description:
      'Have extra blankets or warm jackets? Your unused essentials can bring warmth to someone who needs them.',
    action: 'Become a Donor',
    link: '/login',
  },
  {
    icon: '🏠',
    title: 'Request support',
    description:
      'Shelters can share their winter needs and receive donations based on their actual requirements.',
    action: 'Register a Shelter',
    link: '/login',
  },
  {
    icon: '🤝',
    title: 'Volunteer your time',
    description:
      'Help collect, transport and deliver winter essentials to shelters and communities.',
    action: 'Join as Volunteer',
    link: '/login',
  },
];

const steps = [
  {
    number: '01',
    icon: '📦',
    title: 'Collect',
    description:
      'Donors register blankets and jackets that are ready to help someone stay warm.',
  },
  {
    number: '02',
    icon: '🎯',
    title: 'Match',
    description:
      'Our smart matching system identifies shelters with the greatest unmet needs.',
  },
  {
    number: '03',
    icon: '🚚',
    title: 'Deliver',
    description:
      'Volunteers collect and deliver donations to the shelters that need them.',
  },
];

function Home() {
  return (
    <div className="app">
      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">❄</span>
          <span>blanket<span className="brand-highlight">run</span></span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About us</a>
          <a href="#how-it-works">How it works</a>
          <a href="#join">Get involved</a>
        </nav>

        <div className="nav-actions">
          <a href="/register" className="nav-button">
            Get started <span>↗</span>
          </a>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <span className="eyebrow">
              <span className="eyebrow-dot"></span>
              WARMTH BEGINS WITH YOU
            </span>

            <h1>
              A little warmth.
              <br />
              <span>A big difference.</span>
            </h1>

            <p className="hero-description">
              Every winter, someone needs a little extra warmth.
              Blanket Run brings donors, shelters and volunteers
              together to make sure no blanket goes where it
              isn't needed — and no one is left out in the cold.
            </p>

            <div className="hero-actions">
              <a href="/register" className="primary-button">
                Be someone's warmth <span>→</span>
              </a>
              <a href="#how-it-works" className="secondary-button">
                Discover how it works <span>↗</span>
              </a>
            </div>

            <div className="hero-note">
              <span>📍</span>
              Starting in Asansol, West Bengal
            </div>
          </div>

          <div className="hero-visual">
            <img
              src={landingPagePic}
              alt="Blanket Run winter donation campaign"
              className="hero-photo"
            />
          </div>
        </section>

        <section className="impact-strip" aria-label="Our mission">
          <div>
            <span className="impact-icon">💚</span>
            <p>Every donation matters</p>
          </div>
          <span className="impact-divider"></span>
          <div>
            <span className="impact-icon">🤲</span>
            <p>Powered by community</p>
          </div>
          <span className="impact-divider"></span>
          <div>
            <span className="impact-icon">📍</span>
            <p>Focused on local needs</p>
          </div>
        </section>

        <section className="join-section" id="join">
          <div className="section-heading">
            <span className="eyebrow">THERE'S A PLACE FOR EVERYONE</span>
            <h2>
              How would you like to <span>make a difference?</span>
            </h2>
            <p>
              Whether you have something to give, a need to share,
              or time to spare — you can be part of the change.
            </p>
          </div>

          <div className="role-grid">
            {roles.map((role) => (
              <article className="role-card" key={role.title}>
                <div className="role-icon">{role.icon}</div>
                <h3>{role.title}</h3>
                <p>{role.description}</p>
                <a href={role.link} className="role-link">
                  {role.action} <span>→</span>
                </a>
              </article>
            ))}
          </div>
        </section>

        <section className="how-section" id="how-it-works">
          <div className="how-intro" id="about">
            <span className="eyebrow">SIMPLE STEPS. REAL IMPACT.</span>
            <h2>
              From your hands to <span>someone's heart.</span>
            </h2>
            <p>
              We make it easier to get the right winter essentials
              to the right people, at the right time.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <div className="step-top">
                  <span className="step-number">{step.number}</span>
                  <span className="step-icon">{step.icon}</span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="closing-section">
          <div>
            <span className="eyebrow">THIS WINTER, LET'S DO MORE</span>
            <h2>
              Warm hearts. Warm homes. <span>One community.</span>
            </h2>
            <p>Be the reason someone's winter feels a little warmer.</p>
          </div>
          <a href="/register" className="closing-button">
            Join Blanket Run <span>→</span>
          </a>
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="brand footer-brand">
          <span className="brand-icon">❄</span>
          <span>blanket<span className="brand-highlight">run</span></span>
        </a>
        <p>Made with warmth in Asansol, West Bengal. ♥</p>
        <span className="copyright">© 2026 Blanket Run</span>
      </footer>
    </div>
  );
}

export default Home;
