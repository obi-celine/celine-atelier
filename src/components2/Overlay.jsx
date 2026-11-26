import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { toggleSound } from "../sound";

// Fill this in from the `license` file inside each model's folder
// (the title and author are in the first lines). Example:
// { model: "Noir Chain Bag", by: "Author name", source: "Sketchfab", license: "CC BY 4.0" },
const CREDITS = [];

const goTo = (e, target) => {
  e.preventDefault();
  window.__goTo?.(target);
};

const pad = (n) => String(n).padStart(2, "0");

function SoundButton() {
  const [on, setOn] = useState(false);
  return (
    <button
      type="button"
      className={`sound-btn${on ? " on" : ""}`}
      onClick={() => setOn(toggleSound())}
      aria-pressed={on}
    >
      Sound · {on ? "on" : "off"}
    </button>
  );
}

function Navbar() {
  const sections = window.__sections ?? [];

  return (
    <header className="nav">
      <nav className="nav-left">
        {sections.map((s) => (
          <a key={s.to} href="#" onClick={(e) => goTo(e, s.to)}>
            {s.label}
          </a>
        ))}
      </nav>

      <a href="#" className="nav-mark" onClick={(e) => goTo(e, 0)}>
        CELINE <em>Atelier</em>
      </a>

      <div className="nav-right">
        <SoundButton />
        <a href="#" className="btn-outline" onClick={(e) => goTo(e, 1)}>
          Collection <ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}

function Hero() {
  const count = (window.__products ?? []).length;

  return (
    <div id="overlay-hero">
      <div className="hero">
        <p className="eyebrow rise" style={{ "--d": "0.2s" }}>
          Collection 2026
        </p>
        <h1 className="hero-title">
          <span className="rise" style={{ "--d": "0.35s" }}>CELINE</span>
          <span className="rise it" style={{ "--d": "0.55s" }}>Atelier</span>
        </h1>
        <p className="hero-tag rise" style={{ "--d": "0.8s" }}>
          Step into elegance
        </p>
        <p className="hero-sub rise" style={{ "--d": "0.95s" }}>
          An exercise in quiet luxury
        </p>
      </div>

      <div className="scroll-cue rise" style={{ "--d": "1.2s" }}>
        <i />
        <span>Scroll to explore</span>
        <span>· {pad(count)} pieces</span>
      </div>
    </div>
  );
}

function Closing() {
  const products = window.__products ?? [];

  return (
    <div id="overlay-collection" className="closing" style={{ opacity: 0 }}>
      <div>
        <p className="eyebrow">The season, considered</p>
        <h2 className="closing-title">
          The <em>Collection</em>
        </h2>
      </div>

      <ul className="closing-list">
        {products.map((name, i) => (
          <li key={name}>
            <a href="#" onClick={(e) => goTo(e, `p${i}`)}>
              <span>{pad(i + 1)}</span>
              {name}
            </a>
          </li>
        ))}
      </ul>

      <a href="#" className="btn-gold" onClick={(e) => goTo(e, 0)}>
        Begin again <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

function CreditsModal({ onClose }) {
  return (
    <div className="credits" onClick={onClose}>
      <div className="credits-box" onClick={(e) => e.stopPropagation()}>
        <h3>Model credits</h3>
        <ul>
          {CREDITS.map((c) => (
            <li key={c.model}>
              <strong>{c.model}</strong>
              <br />
              By {c.by} · {c.source} · {c.license}
            </li>
          ))}
        </ul>
        <button type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

export default function Overlay() {
  const [creditsOpen, setCreditsOpen] = useState(false);

  return (
    <div className="ov">
      <Navbar />
      <Hero />
      <Closing />
      <div className="foot">
        <span>© 2026 Celine Atelier</span>
        {CREDITS.length > 0 ? (
          <button type="button" onClick={() => setCreditsOpen(true)}>
            Model credits
          </button>
        ) : (
          <span>Designed with intention</span>
        )}
      </div>
      {creditsOpen && <CreditsModal onClose={() => setCreditsOpen(false)} />}
    </div>
  );
}