import { useEffect, useState } from "react";
import { CONTACTS } from "./config";

const dots = (() => {
  const cols = ["242,162,143", "163,186,120", "245,207,115", "240,160,204"];
  let seed = 11;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const anchors = [
    [0, 0],
    [100, 4],
    [0, 100],
    [100, 96],
    [8, 52],
    [94, 46],
    [50, 100],
    [46, 0],
  ];
  return Array.from({ length: 90 }, (_, i) => {
    const [ax, ay] = anchors[i % anchors.length],
      c = cols[(i + (i >> 3)) % 4];
    const ang = r() * 6.283,
      dist = Math.pow(r(), 1.5) * 34;
    const x = Math.min(100, Math.max(0, ax + Math.cos(ang) * dist));
    const y = Math.min(100, Math.max(0, ay + Math.sin(ang) * dist * 1.3));
    const size = 3 + Math.pow(r(), 2.4) * 15;
    return {
      left: x + "%",
      top: y + "%",
      width: size + "px",
      height: size + "px",
      background: `rgba(${c},.9)`,
      "--o": (0.35 + r() * 0.5).toFixed(2),
      "--d": (0.5 + r() * 2.6).toFixed(2) + "s",
    };
  });
})();

export function Intro() {
  const [fontReady, setFontReady] = useState(false);
  useEffect(() => {
    let active = true;
    document.fonts.load('32px "EyesomeScript"').then(
      () => { if (active) setFontReady(true); },
      () => { if (active) setFontReady(true); },
    );
    return () => { active = false; };
  }, []);
  return (
    <>
      <section className={`intro${fontReady ? " font-ready" : ""}`} id="intro" aria-label="Loredana & Valentin">
        {"\n  "}
        <div className="blobs" aria-hidden="true">
          {"\n      "}
          <span
            className="blob peach"
            style={{
              left: "-18%",
              top: "-10%",
              width: "62vmax",
              height: "62vmax",
              "--d": "0s",
              "--dx": "-14px",
              "--dy": "-12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob sage"
            style={{
              left: "58%",
              top: "-12%",
              width: "56vmax",
              height: "56vmax",
              "--d": ".25s",
              "--dx": "0px",
              "--dy": "12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob butter"
            style={{
              left: "-20%",
              top: "62%",
              width: "60vmax",
              height: "60vmax",
              "--d": ".5s",
              "--dx": "14px",
              "--dy": "-12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob rose"
            style={{
              left: "56%",
              top: "60%",
              width: "62vmax",
              height: "62vmax",
              "--d": ".75s",
              "--dx": "-14px",
              "--dy": "12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob peach"
            style={{
              left: "62%",
              top: "30%",
              width: "26vmax",
              height: "26vmax",
              "--d": "1.1s",
              "--dx": "0px",
              "--dy": "-12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob butter"
            style={{
              left: "-12%",
              top: "30%",
              width: "24vmax",
              height: "24vmax",
              "--d": "1.3s",
              "--dx": "14px",
              "--dy": "12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob sage"
            style={{
              left: "20%",
              top: "82%",
              width: "28vmax",
              height: "28vmax",
              "--d": "1.5s",
              "--dx": "-14px",
              "--dy": "-12px",
            }}
          ></span>
          {"\n      "}
          <span
            className="blob rose"
            style={{
              left: "24%",
              top: "-14%",
              width: "26vmax",
              height: "26vmax",
              "--d": "1.7s",
              "--dx": "0px",
              "--dy": "12px",
            }}
          ></span>
          {"\n  "}
        </div>
        {"\n  "}
        <div className="dots" id="dots" aria-hidden="true">
          {dots.map((style, i) => (
            <span key={i} className="dot" style={style} />
          ))}
        </div>
        {"\n  "}
        <div className="wash" aria-hidden="true">
          {"\n    "}
          <img className="tl" src="img/tl.webp" alt="" />
          <img className="tr" src="img/tr.webp" alt="" />
          {"\n    "}
          <img className="bl" src="img/bl.webp" alt="" />
          <img className="br" src="img/br.webp" alt="" />
          {"\n  "}
        </div>
        {"\n  "}
        <p className="mono" aria-label="L și V">
          <span className="mono-letter mono-l" aria-hidden="true">
            L
          </span>
          <span className="amp mono-letter" aria-hidden="true">
            &amp;
          </span>
          <span className="mono-letter mono-v" aria-hidden="true">
            V
          </span>
        </p>
        <p className="line1 script">O zi despre noi, alaturi de voi.</p>
        <p className="line2 caps">Vă invităm să fiți parte din acest moment.</p>
        <div className="scroll-cue" aria-hidden="true">
          <svg
            viewBox="0 0 24 48"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v33M5 31l7 7 7-7" />
          </svg>
        </div>
        {"\n"}
      </section>
      {"\n\n"}
    </>
  );
}

export function Countdown() {
  const target = new Date("2027-06-20T17:00:00+03:00").getTime();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (Date.now() >= target) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= target) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [target]);
  const d = Math.max(0, target - now),
    expired = d <= 0;
  const values = expired
    ? ["0", "0", "0", "0"]
    : [
        Math.floor(d / 864e5),
        String(Math.floor(d / 36e5) % 24).padStart(2, "0"),
        String(Math.floor(d / 6e4) % 60).padStart(2, "0"),
        String(Math.floor(d / 1e3) % 60).padStart(2, "0"),
      ];
  return (
    <>
      <section aria-labelledby="t-count">
        {"\n    "}
        <h2 id="t-count" className="section-title script">
          {"Mai sunt"}
        </h2>
        {"\n    "}
        <div className="countdown">
          {"\n      "}
          <div className="unit">
            <b id="cd-d">{values[0]}</b>
            <small className="caps">{"zile"}</small>
          </div>
          {"\n      "}
          <div className="unit">
            <b id="cd-h">{values[1]}</b>
            <small className="caps">{"ore"}</small>
          </div>
          {"\n      "}
          <div className="unit">
            <b id="cd-m">{values[2]}</b>
            <small className="caps">{"minute"}</small>
          </div>
          {"\n      "}
          <div className="unit">
            <b id="cd-s">{values[3]}</b>
            <small className="caps">{"secunde"}</small>
          </div>
          {"\n    "}
        </div>
        {"\n    "}
        <p className="note" id="cd-note">
          {expired ? "Astăzi spunem „Da”!" : "până când spunem „Da”"}
        </p>
        {"\n  "}
      </section>
    </>
  );
}

export function Contacts() {
  const list = CONTACTS.filter((c) => c && c.phone);
  return (
    <section
      aria-labelledby="t-contact"
      id="contact-section"
      hidden={!list.length}
    >
      <h2 id="t-contact" className="section-title script">
        Contact
      </h2>
      <p className="intro-text">Pentru orice întrebare, ne găsiți aici.</p>
      <div className="contacts" id="contacts">
        {list.map((c) => {
          const intl = c.phone.replace(/\D/g, "").replace(/^0/, "40");
          return (
            <div className={`contact veil${c.centered ? " contact-centered" : ""}`} key={c.phone}>
              <span className="who">{c.name}</span>
              {c.role && <span className="contact-role">{c.role}</span>}
              <span className="num">{c.phone}</span>
              <div className="actions">
                <a className="btn" href={"tel:+" + intl}>
                  Sună
                </a>
                <a
                  className="btn"
                  href={"https://wa.me/" + intl}
                  target="_blank"
                  rel="noopener"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
