import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  Monitor, Laptop, Printer, Network, Camera, Wrench, ShieldCheck,
  MapPin, Phone, Clock, MessageCircle, ArrowUpRight, CheckCircle2,
  Bot, Send, X, Menu, Mail, Navigation, Sparkles, ChevronLeft, ChevronRight
} from 'lucide-react';
import './styles.css';
import './gallery.css';
import './chatbot.css';
import chatbotMascot from './assets/chatbot-mascot.png';
import brandLogo from './assets/sai-sri-computers-brand.jpg';
import AnalyticsExperience from './analytics/AnalyticsExperience.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import './theme.css';
import './carousel.css';

const PHONE = '094418 66777';
const TEL = '+919441866777';
const WHATSAPP = 'https://wa.me/919441866777';
const ADDRESS = 'NH 16 Road, Near SBH Bank, Ravulapalem, Andhra Pradesh 533238';
const DIRECTIONS_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS)}`;
const services = [
  { icon: Laptop, title: 'Laptops & Desktops', desc: 'Computer sales, upgrades, troubleshooting and dependable repair support.' },
  { icon: Printer, title: 'Printers & Toners', desc: 'Printer sales and service, toner supplies and printing solutions.' },
  { icon: Network, title: 'Networking', desc: 'Network setup, connectivity support and office networking solutions.' },
  { icon: Camera, title: 'CCTV Cameras', desc: 'Security camera supply, installation and service for homes and businesses.' },
  { icon: Monitor, title: 'Computer Accessories', desc: 'Useful accessories and essentials for your computer setup.' },
  { icon: Wrench, title: 'Software & Service', desc: 'Software support, maintenance and computer service assistance.' },
];

const galleryItems = [
  {
    title: 'Laptops & computers',
    alt: 'Laptop computer on a desk',
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'Computer hardware',
    alt: 'Close-up of computer components',
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'Technology workspace',
    alt: 'Laptop and workspace setup',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'PC components',
    alt: 'Desktop computer hardware',
    image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'Networking equipment',
    alt: 'Server and networking equipment',
    image: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'Computer setup',
    alt: 'Computer workstation with laptop',
    image: 'https://images.unsplash.com/photo-1593642632823-8f785ba67e45?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'CCTV security cameras',
    alt: 'Outdoor security cameras mounted on a pole',
    image: 'https://images.unsplash.com/photo-1589935447067-5531094415d1?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'CCTV camera system',
    alt: 'Multiple surveillance cameras mounted high on a pole',
    image: 'https://images.unsplash.com/photo-1618482914248-29272d021005?auto=format&fit=crop&w=960&q=80',
  },
  {
    title: 'Dome security camera',
    alt: 'Outdoor dome CCTV camera mounted on a building',
    image: 'https://images.unsplash.com/photo-1528312635006-8ea0bc49ec63?auto=format&fit=crop&w=960&q=80',
  },
];

const hours = [
  ['Monday', '9:30 AM – 9:00 PM'],
  ['Tuesday', '9:30 AM – 9:00 PM'],
  ['Wednesday', '9:30 AM – 9:00 PM'],
  ['Thursday', '9:30 AM – 9:00 PM'],
  ['Friday', '9:30 AM – 9:00 PM'],
  ['Saturday', '9:30 AM – 9:00 PM'],
  ['Sunday', '9:00 AM – 5:00 PM'],
];

function CardCarousel({ children, className, label }) {
  const trackRef = React.useRef(null);
  const [canScrollPrevious, setCanScrollPrevious] = React.useState(false);
  const [canScrollNext, setCanScrollNext] = React.useState(false);

  const updateControls = React.useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const hasPrevious = track.scrollLeft > 1;
    const hasNext = track.scrollLeft + track.clientWidth < track.scrollWidth - 1;
    setCanScrollPrevious((current) => current === hasPrevious ? current : hasPrevious);
    setCanScrollNext((current) => current === hasNext ? current : hasNext);
  }, []);

  React.useEffect(() => {
    const track = trackRef.current;
    if (!track) return undefined;

    updateControls();
    track.addEventListener('scroll', updateControls, { passive: true });
    window.addEventListener('resize', updateControls);
    return () => {
      track.removeEventListener('scroll', updateControls);
      window.removeEventListener('resize', updateControls);
    };
  }, [updateControls, children]);

  function slide(direction) {
    const track = trackRef.current;
    const firstCard = track?.firstElementChild;
    if (!track || !firstCard) return;

    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 0;
    track.scrollBy({
      left: direction * (firstCard.getBoundingClientRect().width + gap),
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }

  function handleTrackKeyDown(event) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      slide(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      slide(1);
    }
  }

  return (
    <div className="card-carousel">
      <div className="card-carousel-controls">
        <button
          type="button"
          aria-label={`Previous ${label} cards`}
          onClick={() => slide(-1)}
          disabled={!canScrollPrevious}
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          aria-label={`Next ${label} cards`}
          onClick={() => slide(1)}
          disabled={!canScrollNext}
        >
          <ChevronRight size={20} />
        </button>
      </div>
      <div
        className={`card-carousel-track ${className}`}
        ref={trackRef}
        role="region"
        aria-label={`${label} cards`}
        aria-roledescription="carousel"
        tabIndex={0}
        onKeyDown={handleTrackKeyDown}
      >
        {children}
      </div>
    </div>
  );
}

function App({ onOpenPrivacySettings }) {
  const [chatOpen, setChatOpen] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [chatInput, setChatInput] = React.useState('');
  const [chatMessages, setChatMessages] = React.useState([
    {
      sender: 'bot',
      text: 'Hi! I can help with our services, shop address, opening hours, and contact details.',
    },
  ]);
  const headerRef = React.useRef(null);
  const chatEndRef = React.useRef(null);

  React.useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 801px)');
    const closeMenuOnDesktop = (event) => {
      if (event.matches) setMobileMenuOpen(false);
    };

    desktopQuery.addEventListener('change', closeMenuOnDesktop);
    return () => desktopQuery.removeEventListener('change', closeMenuOnDesktop);
  }, []);

  React.useEffect(() => {
    if (!mobileMenuOpen) return undefined;

    function closeMenuOnEscape(event) {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    }

    function closeMenuOnOutsideClick(event) {
      if (!headerRef.current?.contains(event.target)) setMobileMenuOpen(false);
    }

    window.addEventListener('keydown', closeMenuOnEscape);
    document.addEventListener('pointerdown', closeMenuOnOutsideClick);
    return () => {
      window.removeEventListener('keydown', closeMenuOnEscape);
      document.removeEventListener('pointerdown', closeMenuOnOutsideClick);
    };
  }, [mobileMenuOpen]);

  React.useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatOpen, chatMessages]);

  function addChatMessage(message) {
    const question = message.trim();
    if (!question) return;

    const normalized = question.toLowerCase();
    let reply;

    if (/address|location|direction|where/.test(normalized)) {
      reply = {
        text: `We’re at ${ADDRESS}.`,
        link: DIRECTIONS_URL,
        linkText: 'Open directions in Google Maps',
      };
    } else if (/hour|open|close|time|when/.test(normalized)) {
      reply = {
        text: hours.map(([day, time]) => `${day}: ${time}`).join('\n'),
      };
    } else if (/service|work|repair|product|computer|laptop|printer|toner|network|cctv|camera|software/.test(normalized)) {
      reply = {
        text: `We offer ${services.map(({ title }) => title).join(', ')}. Call or message us to check product availability.`,
        link: WHATSAPP,
        linkText: 'Ask us on WhatsApp',
      };
    } else if (/contact|phone|call|whatsapp|number/.test(normalized)) {
      reply = {
        text: `Call us at ${PHONE}, or send us a WhatsApp message.`,
        link: WHATSAPP,
        linkText: 'Chat on WhatsApp',
      };
    } else if (/^(hi|hello|hey)\b/.test(normalized)) {
      reply = {
        text: 'Hello! Choose a topic below, or ask me about our services, address, hours, or contact details.',
      };
    } else {
      reply = {
        text: 'I can help with our services, address and directions, opening hours, or contact details. Choose a topic below.',
      };
    }

    setChatMessages((current) => [
      ...current,
      { sender: 'user', text: question },
      { sender: 'bot', ...reply },
    ]);
    setChatInput('');
  }

  function handleChatSubmit(event) {
    event.preventDefault();
    addChatMessage(chatInput);
  }

  return (
    <div className={chatOpen ? 'site-shell chat-open' : 'site-shell'}>
      <header className="topbar" ref={headerRef}>
        <a className="brand" href="#home" aria-label="Sai Sri Computers home">
          <img className="brand-logo" src={brandLogo} alt="" />
        </a>
        <nav
          id="primary-navigation"
          aria-label="Main navigation"
          className={mobileMenuOpen ? 'mobile-nav-open' : ''}
        >
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
          <a href="#services" onClick={() => setMobileMenuOpen(false)}>Services</a>
          <a href="#gallery" onClick={() => setMobileMenuOpen(false)}>Gallery</a>
          <a href="#hours" onClick={() => setMobileMenuOpen(false)}>Hours</a>
          <a href="#contact" onClick={() => setMobileMenuOpen(false)}>Contact</a>
        </nav>
        <div className="topbar-actions">
          <ThemeToggle />
          <button
            className="mobile-menu-toggle"
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <a className="nav-call" href={`tel:${TEL}`}><Phone size={16}/> Call now</a>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-glow glow-one"></div><div className="hero-glow glow-two"></div>
          <div className="hero-content">
            <div className="eyebrow"><span className="live-dot"></span> YOUR LOCAL COMPUTER & SECURITY SOLUTIONS</div>
            <h1>Technology made<br/><span>simple & reliable.</span></h1>
            <p className="hero-copy">From computers and printers to networking and CCTV cameras, get sales and service support you can count on in Ravulapalem.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href={WHATSAPP} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Chat on WhatsApp</a>
              <a className="btn btn-outline" href={`tel:${TEL}`}><Phone size={18}/> {PHONE}</a>
            </div>
            <div className="hero-note"><ShieldCheck size={17}/> Serving customers since 17 September 2010</div>
          </div>
          <div className="hero-art" aria-label="Computer and technology illustration">
            <div className="orbit orbit-a"></div><div className="orbit orbit-b"></div>
            <div className="device-card main-device"><div className="screen-top"><i></i><i></i><i></i></div><div className="screen-content"><div className="screen-logo"><Monitor size={54}/></div><strong>SAI SRI</strong><span>COMPUTERS</span><div className="screen-line"></div></div><div className="monitor-stand"></div></div>
            <div className="float-icon float-laptop"><Laptop size={27}/></div>
            <div className="float-icon float-camera"><Camera size={27}/></div>
            <div className="float-icon float-printer"><Printer size={27}/></div>
            <div className="art-caption">SALES <b>•</b> SERVICE <b>•</b> SUPPORT</div>
          </div>
        </section>

        <section className="trust-strip">
          <div><strong>Since 2010</strong><span>Local experience</span></div>
          <div><strong>Sales & Service</strong><span>Complete support</span></div>
          <div><strong>Multiple Solutions</strong><span>One trusted destination</span></div>
        </section>

        <section className="section about-section" id="about">
          <div className="section-kicker">ABOUT OUR BUSINESS</div>
          <div className="about-grid">
            <div><h2>Your neighbourhood<br/><span>technology partner.</span></h2></div>
            <div className="about-text"><p>SAI SRI COMPUTERS is a computer accessories and service business located on NH 16 Road, near SBH Bank, Ravulapalem. Since opening on 17 September 2010, we have been helping customers with computer products, repairs and technology solutions.</p><p>Whether you need a laptop, desktop, printer, toner, networking support, CCTV camera installation or software assistance, we're here to help.</p></div>
          </div>
        </section>

        <section className="section services-section" id="services">
          <div className="section-kicker">WHAT WE DO</div>
          <div className="section-heading"><h2>Solutions for work,<br/><span>home & business.</span></h2><p>Sales and service available across a range of computer and security needs.</p></div>
          <CardCarousel className="service-grid" label="Services">
            {services.map(({icon: Icon, title, desc}) => (
              <article className="service-card" key={title}>
                <div className="service-icon"><Icon size={25}/></div>
                <h3>{title}</h3>
                <p>{desc}</p>
                <a href={WHATSAPP} target="_blank" rel="noreferrer">Enquire now <ArrowUpRight size={15}/></a>
              </article>
            ))}
          </CardCarousel>
        </section>

        <section className="section gallery-section" id="gallery" aria-labelledby="gallery-title">
          <div className="section-kicker">OUR GALLERY</div>
          <div className="section-heading">
            <h2 id="gallery-title">Technology for every need.</h2>
            <p>Explore computers, hardware and networking solutions. Images are illustrative.</p>
          </div>
          <CardCarousel className="gallery-grid" label="Gallery">
            {galleryItems.map(({ title, alt, image }) => (
              <figure className="gallery-card" key={title}>
                <img src={image} alt={alt} loading="lazy" decoding="async" />
                <figcaption>{title}</figcaption>
              </figure>
            ))}
          </CardCarousel>
        </section>

        <section className="section hours-section" id="hours">
          <div className="hours-card">
            <div className="hours-intro"><div className="section-kicker">VISIT OUR SHOP</div><h2>We're here<br/><span>to help.</span></h2><p>Drop in during our business hours. For assistance, call or message us before your visit.</p><div className="address-line"><MapPin size={19}/><span>{ADDRESS}</span></div><a className="text-link" href={DIRECTIONS_URL} target="_blank" rel="noreferrer">Get directions <ArrowUpRight size={16}/></a></div>
            <div className="hours-list"><div className="hours-title"><Clock size={20}/> <strong>Opening hours</strong></div>{hours.map(([day, time], i) => <div className="hour-row" key={day}><span>{day}</span><strong>{time}</strong></div>)}<div className="hours-foot"><CheckCircle2 size={16}/> Hours may vary on public holidays.</div></div>
          </div>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-inner"><div><div className="section-kicker">LET'S CONNECT</div><h2>Need help with<br/>your technology?</h2><p>Talk to SAI SRI COMPUTERS for product enquiries, repairs and installation support.</p></div><div className="contact-actions"><a className="btn btn-white" href={`tel:${TEL}`}><Phone size={18}/> Call {PHONE}</a><a className="btn btn-whatsapp" href={WHATSAPP} target="_blank" rel="noreferrer"><MessageCircle size={18}/> WhatsApp us</a></div></div>
        </section>
      </main>

      <footer id="more"><div className="footer-main"><a className="brand footer-brand" href="#home" aria-label="SAI SRI COMPUTERS home"><img className="brand-logo" src={brandLogo} alt="" /></a><p>Computers • Printers • Networking • CCTV<br/>Sales & Service Available</p><div className="footer-contact"><span><MapPin size={15}/> Ravulapalem, Andhra Pradesh</span><a href={`tel:${TEL}`}><Phone size={15}/> {PHONE}</a></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} SAI SRI COMPUTERS. All rights reserved.</span><span>Serving Ravulapalem since 2010</span><div className="footer-privacy-links"><a href="#/admin/analytics">Admin analytics</a><button type="button" onClick={onOpenPrivacySettings}>Privacy settings</button></div></div></footer>
      {chatOpen && (
        <section className="chatbot-panel" id="chatbot-panel" aria-label="SAI SRI customer help">
          <header className="chatbot-header">
            <div className="chatbot-title">
              <span className="chatbot-avatar"><img src={chatbotMascot} alt="" /></span>
              <div><strong>SAI SRI Helper</strong><span>Ask about our shop</span></div>
            </div>
            <button className="chatbot-close" type="button" onClick={() => setChatOpen(false)} aria-label="Close chat">
              <X size={20} />
            </button>
          </header>
          <div className="chatbot-messages" role="log" aria-live="polite" aria-relevant="additions">
            {chatMessages.map((message, index) => (
              <div className={`chatbot-message chatbot-message-${message.sender}`} key={`${message.sender}-${index}`}>
                <p>{message.text}</p>
                {message.link && <a href={message.link} target="_blank" rel="noreferrer">{message.linkText}</a>}
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>
          <div className="chatbot-quick-replies" aria-label="Suggested questions">
            {['Services', 'Address', 'Opening hours', 'Contact'].map((topic) => (
              <button type="button" key={topic} onClick={() => addChatMessage(topic)}>{topic}</button>
            ))}
          </div>
          <form className="chatbot-form" onSubmit={handleChatSubmit}>
            <input
              aria-label="Type your question"
              placeholder="Type a question..."
              value={chatInput}
              onChange={(event) => setChatInput(event.target.value)}
            />
            <button type="submit" aria-label="Send message" disabled={!chatInput.trim()}>
              <Send size={17} />
            </button>
          </form>
        </section>
      )}
      {!chatOpen && (
        <button
          className="chatbot-toggle"
          type="button"
          aria-label="Open customer chat"
          aria-expanded={false}
          aria-controls="chatbot-panel"
          onClick={() => setChatOpen(true)}
        >
          <span className="chatbot-toggle-icon" aria-hidden="true">
            <Bot size={21} strokeWidth={2.2} />
            <Sparkles className="chatbot-toggle-sparkle" size={13} />
          </span>
          <span>Ask us</span>
        </button>
      )}
      <a className="whatsapp-float" href={WHATSAPP} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><MessageCircle size={25}/></a>
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AnalyticsExperience>
      {({ onOpenPrivacySettings }) => <App onOpenPrivacySettings={onOpenPrivacySettings} />}
    </AnalyticsExperience>
  </React.StrictMode>,
);
