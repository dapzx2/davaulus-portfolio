const { useState, useEffect, useRef, useCallback } = React;

// ─── DATA ───────────────────────────────────────────────
const SKILLS = [
  "JavaScript", "HTML", "CSS", "React.js", "Next.js", "Laravel",
  "Bootstrap", "MySQL", "SQLite", "Responsive Web Design",
  "DOM Manipulation", "Web Storage", "Git", "GitHub",
  "Artificial Intelligence", "OOP"
];

const SKILL_CATS = [
  { num: "01", title: "LANGUAGES", tags: ["JavaScript", "HTML", "CSS"] },
  { num: "02", title: "FRAMEWORKS", tags: ["React.js", "Next.js", "Laravel", "Bootstrap"] },
  { num: "03", title: "DATABASE & TOOLS", tags: ["MySQL", "SQLite", "Git", "GitHub", "Web Storage"] },
  { num: "04", title: "OTHER SKILLS", tags: ["Responsive Web Design", "DOM Manipulation", "Object-Oriented Programming", "Artificial Intelligence"] },
];

const PROJECTS = [
  {
    num: "01", title: "DNP Website",
    desc: "A personal microsite with a digital scrapbook concept. It includes a live counter, a gallery section, and a hidden message feature. I built this project to practice HTML, CSS, and JavaScript while exploring a more personal and interactive design style.",
    stack: ["HTML", "CSS", "JavaScript"],
    github: "https://github.com/dapzx2/dnp",
    live: "https://www.dnp2026.my.id/",
    thumb: "images/preview-dnp.png"
  },
  {
    num: "02", title: "100 Alasan Suka Matcha",
    desc: "A creative landing page built around a fun matcha-themed idea. This project helped me practice page layout, content structure, and simple front-end interactions using HTML, CSS, and JavaScript.",
    stack: ["HTML", "CSS", "JavaScript"],
    github: "https://github.com/dapzx2/100-ALASAN-KENAPA-KAMU-HARUS-SUKA-MATCHA",
    live: "https://sl.unsrat.ac.id/100-ALASAN-KENAPA-KAMU-HARUS-SUKA-MATCHA",
    thumb: "images/preview-matcha.png"
  }
];

const CERTS = [
  { org: "Dicoding", alt: false, title: "Belajar Membuat Front-End Web untuk Pemula", mats: ["BOM & DOM", "DOM Manipulation", "Event Handling", "Web Storage", "Interactive Web"], date: "Oct 2025" },
  { org: "Dicoding", alt: false, title: "Belajar Dasar Pemrograman JavaScript", mats: ["JavaScript Syntax", "Data Structures", "OOP & Functional", "Async/Await", "Modular Programming"], date: "Oct 2025" },
  { org: "Dicoding", alt: false, title: "Belajar Dasar Pemrograman Web", mats: ["HTML Fundamentals", "CSS Fundamentals", "Flexbox", "Responsive Design"], date: "Oct 2025" },
  { org: "Dicoding", alt: false, title: "Belajar Dasar AI", mats: ["AI Basics", "Data for AI", "Machine Learning", "Deep Learning"], date: "Sep 2025" },
  { org: "Komdigi · DTS", alt: true, title: "Junior Web Developer", mats: ["UI Implementation", "Structured Programming", "Coding Best Practices", "Libraries & Components"], date: "Nov 2025" },
  { org: "Komdigi · DTS", alt: true, title: "Fundamental Cybersecurity", mats: ["Cybersecurity Fundamentals", "Security Threats", "Cybersecurity Tools"], date: "Aug 2025" },
  { org: "RevoU", alt: true, title: "Intro to Software Engineering", mats: ["Software Engineering Basics", "Role of Software Engineers"], date: "Oct 2025" },
  { org: "Komdigi · DEA", alt: true, title: "Pemasaran Digital Dasar", mats: ["Digital Business Model", "Digital Marketing", "Business Planning", "Promo Content"], date: "Feb 2025" },
];

const BLOG_POSTS = [
  { title: "Getting Started with React.js", excerpt: "A beginner-friendly guide on how I started learning React.js and building my first components. From understanding JSX to managing state with hooks.", tags: ["React", "JavaScript", "Tutorial"], date: "Mar 2026", readTime: "5 min read" },
  { title: "Building My First Portfolio Website", excerpt: "The journey of creating this portfolio from scratch. Lessons learned about design, responsive layouts, and the importance of clean code.", tags: ["Web Dev", "Portfolio", "CSS"], date: "Feb 2026", readTime: "4 min read" },
  { title: "Introduction to Artificial Intelligence", excerpt: "Exploring the basics of AI, machine learning concepts, and how they can be integrated with web development to create smarter applications.", tags: ["AI", "Machine Learning", "Tech"], date: "Jan 2026", readTime: "6 min read" },
];

const SOCIALS = [
  {
    name: "Instagram", handle: "@dava.ulus", url: "https://www.instagram.com/dava.ulus/", cls: "si-ig",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#e4405f" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" /><line x1="17.5" y1="6.5" x2="17.51" y2="6.5" /></svg>
  },
  {
    name: "Gmail", handle: "davaulus52@gmail.com", url: "mailto:davaulus52@gmail.com", cls: "si-gm",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 6.5v11A1.5 1.5 0 0 0 4.5 19H6V9.82L3 6.5Z" fill="currentColor" /><path d="M18 19h1.5a1.5 1.5 0 0 0 1.5-1.5v-11l-3 3.32Z" fill="currentColor" /><path d="M18 9.82V19H6V9.82l6 4.5 6-4.5Z" fill="currentColor" opacity=".78" /><path d="M18 5H6l6 4.5L18 5Z" fill="currentColor" opacity=".58" /><path d="M21 6.5V6a1 1 0 0 0-1-1h-2l-6 4.5L6 5H4a1 1 0 0 0-1 1v.5l9 6.75 9-6.75Z" fill="currentColor" /></svg>
  },
  {
    name: "TikTok", handle: "@davaulus", url: "https://www.tiktok.com/@davaulus", cls: "si-tt",
    icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="#00f2ea"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.79 1.53V6.79a4.85 4.85 0 01-1.02-.1z" /></svg>
  },
  {
    name: "GitHub", handle: "github.com/dapzx2", url: "https://github.com/dapzx2", cls: "si-gh",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--cream)"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>
  },
  {
    name: "LinkedIn", handle: "linkedin.com/in/davaulus", url: "https://www.linkedin.com/in/davaulus", cls: "si-li",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="#0a66c2"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" /></svg>
  },
  {
    name: "Facebook", handle: "facebook.com/davaulus404", url: "https://web.facebook.com/davaulus404", cls: "si-fb",
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="#1877f2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
  },
];

const STATS = [
  { val: "3+", lbl: "Years" },
  { val: "2", lbl: "Projects" },
  { val: "8", lbl: "Certificates" },
  { val: "15+", lbl: "Skills" },
];

const NAV_LINKS = [
  { href: "#about", text: "About" },
  { href: "#skills", text: "Skills" },
  { href: "#projects", text: "Projects" },
  { href: "#certificates", text: "Certificates" },
  { href: "#blog", text: "Blog" },
];

const MOBILE_NAV_LINKS = [...NAV_LINKS, { href: "#contact", text: "Contact" }];

const TYPED_ROLES = ["Web Developer", "Informatics Student", "AI Enthusiast", "Open Source Learner"];

const GITHUB_ICON = <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61-.546-1.385-1.335-1.755-1.335-1.755-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" /></svg>;

const EXTERNAL_ICON = <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></svg>;

const ARROW_ICON = <svg style={{ marginLeft: "auto", color: "var(--dim)" }} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="7 7 17 7 17 17" /></svg>;

const SUN_ICON = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>;

const MOON_ICON = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>;

const UP_ICON = <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="18 15 12 9 6 15" /></svg>;

// ─── HOOKS ──────────────────────────────────────────────
function useFadeUp() {
  useEffect(() => {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); obs.unobserve(e.target); } });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    document.querySelectorAll('.fu').forEach(el => obs.observe(el));
    return () => obs.disconnect();
  }, []);
}

function useCursor() {
  useEffect(() => {
    document.documentElement.classList.add('cursor-ready');
    const cur = document.getElementById('cursor');
    const ring = document.getElementById('cursor-ring');
    if (!cur || !ring) return;
    let mx = -20, my = -20, rx = -20, ry = -20;
    const move = e => { mx = e.clientX; my = e.clientY; cur.style.left = mx + 'px'; cur.style.top = my + 'px'; };
    document.addEventListener('mousemove', move);
    let raf;
    (function anim() { rx += (mx - rx) * .12; ry += (my - ry) * .12; ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; raf = requestAnimationFrame(anim); })();
    return () => { document.removeEventListener('mousemove', move); cancelAnimationFrame(raf); };
  }, []);
}

function getSectionAnchor(section) {
  if (!section) return null;
  if (section.id === 'home') return section;
  return section.querySelector('[data-scroll-anchor]') || section;
}

function getPageTop(element) {
  let top = 0;
  let current = element;

  while (current) {
    top += current.offsetTop || 0;
    current = current.offsetParent;
  }

  return top;
}

function getScrollMetrics() {
  const nav = document.querySelector('nav');
  const navHeight = nav ? nav.getBoundingClientRect().height : 0;
  const gap = window.innerWidth <= 640 ? 12 : 18;
  return { navHeight, gap };
}

function scrollToSectionHash(hash, behavior = 'smooth', updateHistory = false) {
  if (!hash || hash === '#') return;

  const section = document.querySelector(hash);
  if (!section) return;

  const { navHeight, gap } = getScrollMetrics();
  const anchor = getSectionAnchor(section);
  const top = hash === '#home'
    ? 0
    : Math.max(getPageTop(anchor) - navHeight - gap, 0);

  window.scrollTo({ top, behavior });

  if (updateHistory && window.location.hash !== hash) {
    history.pushState(null, '', hash);
  }
}

function useAnchorScroll() {
  useEffect(() => {
    const onClick = (e) => {
      if (e.defaultPrevented) return;

      const link = e.target.closest('a[href^="#"]');
      if (!link) return;

      const href = link.getAttribute('href');
      if (!href || href === '#') return;

      const section = document.querySelector(href);
      if (!section) return;

      e.preventDefault();
      scrollToSectionHash(href, 'smooth', true);
    };

    const onHashChange = () => scrollToSectionHash(window.location.hash, 'smooth', false);

    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', onHashChange);

    requestAnimationFrame(() => {
      if (window.location.hash) scrollToSectionHash(window.location.hash, 'auto', false);
    });

    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);
}

function useScrollHighlight() {
  useEffect(() => {
    const handler = () => {
      const secs = Array.from(document.querySelectorAll('section[id]')).map(section => ({
        id: section.id,
        top: getPageTop(getSectionAnchor(section))
      }));
      const lks = document.querySelectorAll('.nav-links a');
      const { navHeight, gap } = getScrollMetrics();
      const marker = window.scrollY + navHeight + gap + 1;
      let cur = secs[0]?.id || '';
      secs.forEach(s => { if (marker >= s.top) cur = s.id; });
      lks.forEach(a => {
        const active = a.getAttribute('href') === '#' + cur;
        a.style.color = active ? 'var(--cream)' : '';
        a.classList.toggle('nav-active', active);
      });
    };
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);
}

function useTyped(words, typingSpeed = 80, deletingSpeed = 40, pauseTime = 2000) {
  const [text, setText] = useState('');
  const [wordIdx, setWordIdx] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  useEffect(() => {
    const word = words[wordIdx];
    const timer = setTimeout(() => {
      if (!isDeleting) {
        setText(word.substring(0, text.length + 1));
        if (text.length + 1 === word.length) {
          setTimeout(() => setIsDeleting(true), pauseTime);
        }
      } else {
        setText(word.substring(0, text.length - 1));
        if (text.length === 0) {
          setIsDeleting(false);
          setWordIdx((wordIdx + 1) % words.length);
        }
      }
    }, isDeleting ? deletingSpeed : typingSpeed);
    return () => clearTimeout(timer);
  }, [text, wordIdx, isDeleting, words, typingSpeed, deletingSpeed, pauseTime]);
  return text;
}

function useSkeleton() {
  useEffect(() => {
    const skel = document.getElementById('skeleton');
    if (skel) {
      const t = setTimeout(() => skel.classList.add('hidden'), 800);
      return () => clearTimeout(t);
    }
  }, []);
}

function useParallax() {
  useEffect(() => {
    const hero = document.getElementById('home');
    if (!hero) return;
    const isMobile = () => window.innerWidth <= 960;
    const handler = () => {
      if (isMobile()) { hero.style.transform = ''; hero.style.opacity = ''; return; }
      const y = window.scrollY;
      if (y < window.innerHeight) {
        hero.style.transform = `translateY(${y * 0.15}px)`;
        hero.style.opacity = 1 - y / (window.innerHeight * 1.2);
      } else {
        hero.style.transform = '';
        hero.style.opacity = '';
      }
    };
    window.addEventListener('scroll', handler, { passive: true });
    window.addEventListener('resize', handler, { passive: true });
    return () => { window.removeEventListener('scroll', handler); window.removeEventListener('resize', handler); };
  }, []);
}

// ─── COMPONENTS ─────────────────────────────────────────
function SectionHeader({ index, title, sub }) {
  return (
    <div className="fu">
      <div className="s-index">{index}</div>
      <h2 className="s-title">{title}</h2>
      {sub && <p className="s-sub" style={{ marginTop: 12 }}>{sub}</p>}
    </div>
  );
}

function ThemeToggle() {
  const [dark, setDark] = useState(true);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
    localStorage.setItem('theme', next ? 'dark' : 'light');
  };
  useEffect(() => {
    const saved = localStorage.getItem('theme');
    if (saved) {
      setDark(saved === 'dark');
      document.documentElement.setAttribute('data-theme', saved);
    } else if (window.matchMedia('(prefers-color-scheme:light)').matches) {
      setDark(false);
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, []);
  return (
    <button className="theme-toggle" onClick={toggle} aria-label="Toggle theme">
      {dark ? SUN_ICON : MOON_ICON}
    </button>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const h = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);
  return (
    <button className={`back-to-top${visible ? ' visible' : ''}`} onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to top">
      {UP_ICON}
    </button>
  );
}

function Navbar() {
  const [open, setOpen] = useState(false);
  const handleNavClick = (href) => (e) => {
    e.preventDefault();
    setOpen(false);
    requestAnimationFrame(() => scrollToSectionHash(href, 'smooth', true));
  };
  return (
    <nav>
      <div className="nav-inner">
        <a href="#home" className="nav-logo" onClick={handleNavClick('#home')}>DAVA<em>.</em></a>
        <ul className={`nav-links${open ? ' open' : ''}`} id="navLinks">
          {NAV_LINKS.map(l => (
            <li key={l.href}><a href={l.href} onClick={handleNavClick(l.href)}>{l.text}</a></li>
          ))}
        </ul>
        <div className="nav-right">
          <ThemeToggle />
          <a href="#contact" className="nav-hire" onClick={handleNavClick('#contact')}>Get In Touch</a>
          <button className="hamburger" aria-label="menu" onClick={() => setOpen(!open)}>
            <span /><span /><span />
          </button>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  const typedText = useTyped(TYPED_ROLES);
  return (
    <section id="home">
      <div className="container">
        <div className="hero-inner">
          <div className="fu">
            <div className="hero-eyebrow"><span className="hero-dot" />Available for collaboration</div>
            <h1 className="hero-name">DAVA<br /><span className="line2">ULUS</span></h1>
            <div className="hero-role">{typedText}<span className="typed-cursor" /></div>
            <p className="hero-desc">I am an Informatics student at Sam Ratulangi University with a focus on web development and a growing interest in Artificial Intelligence.</p>
            <div className="hero-actions">
              <a href="#projects" className="btn-gold">View Work</a>
              <a href="#contact" className="btn-outline">Contact Me</a>
            </div>
            <div className="hero-numbers">
              {STATS.map(s => (
                <div className="hn" key={s.lbl}><span className="hn-val">{s.val}</span><span className="hn-lbl">{s.lbl}</span></div>
              ))}
            </div>
          </div>
          <div className="fu" style={{ transitionDelay: ".2s" }}>
            <div className="hero-card gc">
              <div className="hc-photo"><img src="images/profile.jpg" alt="Dava Ulus" loading="lazy" /></div>
              <div className="hc-name">DAVA ULUS</div>
              <div className="hc-tag">Informatics Student</div>
              <div className="hc-divider" />
              <div className="hc-list">
                {[["University", "Sam Ratulangi University"], ["Location", "Manado, Indonesia"], ["Focus", "Web Development"]].map(([k, v]) => (
                  <div className="hc-row" key={k}><span className="hc-row-k">{k}</span><span className="hc-row-v">{v}</span></div>
                ))}
                <div className="hc-row"><span className="hc-row-k">Status</span><span className="hc-row-v" style={{ color: "var(--gold)" }}>Open to work</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function About() {
  const cards = [
    {
      title: "EDUCATION", desc: "Informatics Engineering · Sam Ratulangi University (2022 – Present)",
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z" /><path d="M6 12v5c3 3 9 3 12 0v-5" /></svg>
    },
    {
      title: "FOCUS AREA", desc: "Web Development · JavaScript, React, Next.js, Laravel, MySQL",
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>
    },
    {
      title: "INTERESTS", desc: "Artificial Intelligence · Machine Learning · Open Source · Developer Communities",
      icon: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
    },
  ];
  return (
    <section id="about">
      <div className="container">
        <SectionHeader index="01 — About" title="Who I Am" />
        <div className="about-grid fu">
          <div>
            <p style={{ color: "var(--dim)", lineHeight: 1.85, marginBottom: 20 }}>I am an Informatics student at Sam Ratulangi University who enjoys building websites and learning new technology.</p>
            <p style={{ color: "var(--dim)", lineHeight: 1.85, marginBottom: 20 }}>My main focus is web development. I like creating websites that are responsive, interactive, and easy to use.</p>
            <p style={{ color: "var(--dim)", lineHeight: 1.85, marginBottom: 20 }}>I have worked with HTML, CSS, JavaScript, React, Next.js, and Laravel. I also have experience using MySQL and SQLite for database needs.</p>
            <p style={{ color: "var(--dim)", lineHeight: 1.85 }}>Besides learning through courses and certifications, I keep improving my skills by building personal projects and trying new tools. Recently, I have also been exploring Artificial Intelligence and how it can connect with web development.</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {cards.map(c => (
              <div className="hi-card gc" key={c.title}>
                <div className="hi-icon">{c.icon}</div>
                <div><div className="hi-title">{c.title}</div><div className="hi-desc">{c.desc}</div></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Skills() {
  const doubled = [...SKILLS, ...SKILLS];
  return (
    <section id="skills">
      <div className="container">
        <SectionHeader index="02 — Skills" title="What I Know" />
      </div>
      <div className="marquee-wrap fu">
        <div className="marquee-track">
          {doubled.map((s, i) => (
            <div className="skill-item" key={i}><span className="skill-dot-s" /><span className="skill-name-t">{s}</span></div>
          ))}
        </div>
      </div>
      <div className="container" style={{ marginTop: 40 }}>
        <div className="skills-cats fu">
          {SKILL_CATS.map(c => (
            <div className="skill-cat" key={c.num}>
              <div className="sc-num">{c.num}</div>
              <div className="sc-title">{c.title}</div>
              <div className="sc-tags">{c.tags.map(t => <span className="sc-tag" key={t}>{t}</span>)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Projects() {
  const allStacks = [...new Set(PROJECTS.flatMap(p => p.stack))];
  const [filter, setFilter] = useState("All");
  const filtered = filter === "All" ? PROJECTS : PROJECTS.filter(p => p.stack.includes(filter));
  return (
    <section id="projects">
      <div className="container">
        <SectionHeader index="03 — Projects" title="What I've Built" sub="A few projects I built to practice front-end development and turn ideas into simple, working websites." />
        <div className="project-filters fu">
          <button className={`filter-btn${filter === "All" ? " active" : ""}`} onClick={() => setFilter("All")}>All</button>
          {allStacks.map(s => <button className={`filter-btn${filter === s ? " active" : ""}`} key={s} onClick={() => setFilter(s)}>{s}</button>)}
        </div>
        <div className="projects-layout" style={{ marginTop: 16 }}>
          {filtered.map((p, i) => (
            <div className="proj-card gc fu" key={p.num} style={i > 0 ? { transitionDelay: `${i * 0.1}s` } : {}}>
              <div className="proj-thumb"><img src={p.thumb} alt={p.title} loading="lazy" /></div>
              <div className="proj-num">{p.num}</div>
              <div className="proj-links">
                <a href={p.github} target="_blank" rel="noopener noreferrer" className="plink">{GITHUB_ICON} GitHub</a>
                <a href={p.live} target="_blank" rel="noopener noreferrer" className="plink">{EXTERNAL_ICON} Live Demo</a>
              </div>
              <h3 className="proj-title">{p.title}</h3>
              <p className="proj-desc">{p.desc}</p>
              <div className="proj-stack">{p.stack.map(t => <span className="st" key={t}>{t}</span>)}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Certificates() {
  return (
    <section id="certificates">
      <div className="container">
        <SectionHeader index="04 — Certificates" title={<>Training &amp;<br />Achievements</>} sub="Certificates from Dicoding, Komdigi, Digital Talent Scholarship, and RevoU as part of my learning journey in technology and software development." />
        <div className="certs-layout fu" style={{ marginTop: 48 }}>
          {CERTS.map((c, i) => (
            <div className="cert-row" key={i}>
              <span className={`cert-org-badge${c.alt ? ' alt' : ''}`}>{c.org}</span>
              <div>
                <div className="cert-t">{c.title}</div>
                <div className="cert-mats">{c.mats.map(m => <span className="cert-mat" key={m}>{m}</span>)}</div>
              </div>
              <div className="cert-date">{c.date}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Blog() {
  return (
    <section id="blog">
      <div className="container">
        <SectionHeader index="05 — Blog" title="Latest Posts" sub="Thoughts, tutorials, and insights from my journey in technology and web development." />
        <div className="blog-grid fu">
          {BLOG_POSTS.map((post, i) => (
            <div className="blog-card gc" key={i}>
              <div className="blog-date">{post.date} <span>·</span> {post.readTime}</div>
              <div className="blog-title">{post.title}</div>
              <div className="blog-excerpt">{post.excerpt}</div>
              <div className="blog-tags">{post.tags.map(t => <span className="blog-tag" key={t}>{t}</span>)}</div>
              <div className="blog-read">Read More <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact">
      <div className="container">
        <div className="fu">
          <div className="s-index">06 — Contact</div>
          <h2 className="contact-big">LET'S<br /><span className="hollow">WORK</span><br /><span className="cgold">TOGETHER</span></h2>
          <p className="s-sub" style={{ marginTop: -30, marginBottom: 48 }}>I am open to collaboration, internship opportunities, and web development projects.</p>
        </div>
        <div className="contact-grid fu">
          {SOCIALS.map(s => (
            <a href={s.url} {...(s.url.startsWith('http') ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="social-card gc" key={s.name}>
              <div className={`soc-icon ${s.cls}`}>{s.icon}</div>
              <div><div className="soc-n">{s.name}</div><div className="soc-h">{s.handle}</div></div>
              {ARROW_ICON}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer>
      <p className="fc">© 2026 <span>Dava Ulus</span>. All rights reserved.</p>
      <div className="fl">
        <a href="#home">Home</a><a href="#about">About</a><a href="#projects">Projects</a><a href="#blog">Blog</a><a href="#contact">Contact</a>
      </div>
    </footer>
  );
}

function Divider() {
  return <div className="section-divider" />;
}

// ─── APP ────────────────────────────────────────────────
function App() {
  useCursor();
  useFadeUp();
  useAnchorScroll();
  useScrollHighlight();
  useSkeleton();
  useParallax();

  return (
    <div className="wrapper">
      <Navbar />
      <Hero />
      <Divider />
      <About />
      <Divider />
      <Skills />
      <Divider />
      <Projects />
      <Divider />
      <Certificates />
      <Divider />
      <Blog />
      <Divider />
      <Contact />
      <Footer />
      <BackToTop />
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
