import { PHOTOS } from "./config";
import { CALENDAR_DOWNLOAD } from "./calendar";
import { Intro, Countdown, Contacts } from "./components";
import Rsvp from "./Rsvp";
export default function App() {
  return (
    <>
      <div className="wash" aria-hidden="true">
        {"\n  "}
        <img className="tl" src="img/tl.webp" alt="" />
        {"\n  "}
        <img className="tr" src="img/tr.webp" alt="" />
        {"\n  "}
        <img className="bl" src="img/bl.webp" alt="" />
        {"\n  "}
        <img className="br" src="img/br.webp" alt="" />
        {"\n"}
      </div>
      {"\n\n"}
      <Intro />
      <main className="page" id="page">
        {"\n  "}
        <header className="hero">
          {"\n    "}
          <h1 className="names script">
            {"\n      "}
            <span>{"Loredana Mihu"}</span>
            {"\n      "}
            <span className="amp">{"&"}</span>
            {"\n      "}
            <span>{"Valentin Negoiescu"}</span>
            {"\n    "}
          </h1>
          {"\n    "}
          <p className="light caps">{"Împreună cu familiile"}</p>
          {"\n    "}
          <div className="families caps">
            {"\n      "}
            <p className="bold">
              {"Codruța & Gabriel"}
              <br />
              {"Mihu"}
            </p>
            {"\n      "}
            <p className="bold">
              {"Veronica & Romică"}
              <br />
              {"Negoiescu"}
            </p>
            {"\n    "}
          </div>
          {"\n    "}
          <p className="light caps">{"Și nașii"}</p>
          {"\n    "}
          <p className="bold caps">{"Mădălina & Ervin Cîmpeanu"}</p>
          {"\n    "}
          <p className="light caps">
            {"Vă invităm să ne fiți alături duminică."}
          </p>
          {"\n    "}
          <p className="date caps">{"20 iunie 2027"}</p>
          {"\n    "}
          <p className="light caps venue">
            {"\n      La celebrarea căsătoriei noastre,"}
            <br />
            {"care va avea loc la "}
            <b>{"„Domeniile Săftica”"}</b>
            {".\n      "}
            <em>{"(Calea București, nr. 51, 077015 Săftica)"}</em>
            {"\n    "}
          </p>
          {"\n    "}
          <p className="bold caps">
            {"Ceremonia religioasă: ora 17:00"}
            <br />
            {"Petrecerea: ora 19:00"}
          </p>
          {"\n    "}
          <p className="welcome script">{"Vă așteptăm cu drag!"}</p>
          {"\n  "}
        </header>
        {"\n\n  "}
        <section aria-labelledby="t-couple" className="couple-section">
          {"\n    "}
          <h2 id="t-couple" className="section-title script">
            {"Mirii"}
          </h2>
          {"\n    "}
          <div className="couple">
            {"\n      "}
            <figure className="person person-bride">
              {"\n        "}
              <div className="photo">
                <div className="in" id="photo-mireasa">
                  {PHOTOS.mireasa ? (
                    <img src={PHOTOS.mireasa} alt="Loredana" loading="lazy" />
                  ) : (
                    <span className="ph" aria-hidden="true">
                      L
                    </span>
                  )}
                </div>
              </div>
              {"\n        "}
              <figcaption>
                <p className="pname script">{"Loredana"}</p>
              </figcaption>
              {"\n      "}
            </figure>
            {"\n      "}
            <figure className="person person-groom">
              {"\n        "}
              <div className="photo">
                <div className="in" id="photo-mirele">
                  {PHOTOS.mirele ? (
                    <img src={PHOTOS.mirele} alt="Valentin" loading="lazy" />
                  ) : (
                    <span className="ph" aria-hidden="true">
                      V
                    </span>
                  )}
                </div>
              </div>
              {"\n        "}
              <figcaption>
                <p className="pname script">{"Valentin"}</p>
              </figcaption>
              {"\n      "}
            </figure>
            {"\n    "}
          </div>
          {"\n  "}
        </section>
        {"\n\n  "}
        <Countdown />
        {"\n\n  "}
        <section aria-labelledby="t-prog">
          {"\n    "}
          <h2 id="t-prog" className="section-title script">
            {"Programul zilei"}
          </h2>
          {"\n    "}
          <div className="program">
            {"\n      "}
            <article className="moment veil">
              {"\n        "}
              <span className="hour">{"17:00"}</span>
              {"\n        "}
              <h3 className="caps">{"Ceremonia religioasă"}</h3>
              {"\n        "}
              <p className="place">{"Biserica „Sfinții Mihail și Gavril”"}</p>
              {"\n        "}
              <p className="addr">{"Petrești"}</p>
              {"\n        "}
              <div className="actions go-btns">
                {"\n          "}
                <a
                  className="btn mini"
                  href="https://waze.com/ul?q=Biserica%20Sfin%C8%9Bii%20Mihail%20%C8%99i%20Gavril%20Petre%C8%99ti&navigate=yes"
                  target="_blank"
                  rel="noopener"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M12 3a8 8 0 0 1 8 8c0 3.5-2.4 5.8-5.5 6.6M12 3a8 8 0 0 0-8 8c0 1.4-.6 2.4-1.5 3 1 1.4 2.6 2.4 4.5 2.8"></path>
                    <circle cx="8" cy="19.5" r="1.6"></circle>
                    <circle cx="15.5" cy="19.5" r="1.6"></circle>
                    <circle
                      cx="9.5"
                      cy="10"
                      r=".6"
                      fill="currentColor"
                    ></circle>
                    <circle
                      cx="14.5"
                      cy="10"
                      r=".6"
                      fill="currentColor"
                    ></circle>
                    <path d="M9.5 13.2c1.4 1.2 3.6 1.2 5 0"></path>
                  </svg>
                  {"Waze"}
                </a>
                {"\n          "}
                <a
                  className="btn mini"
                  href="https://maps.app.goo.gl/b4V6bvAbeEPYcU5r9?g_st=ic"
                  target="_blank"
                  rel="noopener"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"></path>
                    <circle cx="12" cy="10" r="2.3"></circle>
                  </svg>
                  {"Google Maps"}
                </a>
                {"\n        "}
              </div>
              {"\n      "}
            </article>
            {"\n      "}
            <article className="moment veil">
              {"\n        "}
              <span className="hour">{"19:00"}</span>
              {"\n        "}
              <h3 className="caps">{"Petrecerea"}</h3>
              {"\n        "}
              <p className="place">{"Domeniile Săftica"}</p>
              {"\n        "}
              <p className="addr">{"Calea București nr. 51, 077015 Săftica"}</p>
              {"\n        "}
              <div className="actions go-btns">
                {"\n          "}
                <a
                  className="btn mini"
                  href="https://waze.com/ul?q=Domeniile%20S%C4%83ftica%2C%20Calea%20Bucure%C8%99ti%2051%2C%20S%C4%83ftica&navigate=yes"
                  target="_blank"
                  rel="noopener"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M12 3a8 8 0 0 1 8 8c0 3.5-2.4 5.8-5.5 6.6M12 3a8 8 0 0 0-8 8c0 1.4-.6 2.4-1.5 3 1 1.4 2.6 2.4 4.5 2.8"></path>
                    <circle cx="8" cy="19.5" r="1.6"></circle>
                    <circle cx="15.5" cy="19.5" r="1.6"></circle>
                    <circle
                      cx="9.5"
                      cy="10"
                      r=".6"
                      fill="currentColor"
                    ></circle>
                    <circle
                      cx="14.5"
                      cy="10"
                      r=".6"
                      fill="currentColor"
                    ></circle>
                    <path d="M9.5 13.2c1.4 1.2 3.6 1.2 5 0"></path>
                  </svg>
                  {"Waze"}
                </a>
                {"\n          "}
                <a
                  className="btn mini"
                  href="https://www.google.com/maps/dir/?api=1&destination=Domeniile%20S%C4%83ftica%2C%20Calea%20Bucure%C8%99ti%2051%2C%20S%C4%83ftica"
                  target="_blank"
                  rel="noopener"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    aria-hidden="true"
                  >
                    <path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"></path>
                    <circle cx="12" cy="10" r="2.3"></circle>
                  </svg>
                  {"Google Maps"}
                </a>
                {"\n        "}
              </div>
              {"\n      "}
            </article>
            {"\n    "}
          </div>
          {"\n\n    "}
          <p className="group-label caps">{"Salvează data în calendar"}</p>
          {"\n    "}
          <div className="actions">
            {"\n      "}
            <a
              className="btn"
              id="cal-ics"
              href={CALENDAR_DOWNLOAD}
              download="nunta-loredana-valentin.ics"
              target="_blank"
              rel="noopener"
            >
              {"\n        "}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <rect x="3.5" y="5" width="17" height="15.5" rx="2"></rect>
                <path d="M3.5 9.5h17M8 3v4M16 3v4"></path>
              </svg>
              {"\n        iPhone / Apple"}
            </a>
            {"\n      "}
            <a
              className="btn"
              href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=Nunta%20Loredana%20%26%20Valentin&dates=20270620T140000Z/20270621T030000Z&location=Domeniile%20S%C4%83ftica%2C%20Calea%20Bucure%C8%99ti%2051%2C%20S%C4%83ftica&details=Ceremonia%20religioas%C4%83%20la%2017%3A00%2C%20petrecerea%20la%2019%3A00."
              target="_blank"
              rel="noopener"
            >
              {"Google Calendar"}
            </a>
            {"\n      "}
            <a
              className="btn"
              href="https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=Nunta%20Loredana%20%26%20Valentin&startdt=2027-06-20T14%3A00%3A00Z&enddt=2027-06-21T03%3A00%3A00Z&location=Domeniile%20S%C4%83ftica%2C%20Calea%20Bucure%C8%99ti%2051%2C%20S%C4%83ftica&body=Ceremonia%20religioas%C4%83%20la%2017%3A00%2C%20petrecerea%20la%2019%3A00."
              target="_blank"
              rel="noopener"
            >
              {"Outlook"}
            </a>
            {"\n    "}
          </div>
          {"\n    "}
          <p className="hint" style={{ marginTop: "12px" }}>
            {
              "Pe Android, Google Calendar apare și în calendarul Samsung. Fișierul iPhone / Apple include mementouri cu 7 zile și 3 ore înainte."
            }
          </p>
          {"\n  "}
        </section>
        {"\n\n  "}
        <Rsvp />
        <Contacts />
        {"\n\n  "}
        <footer className="script">{"Loredana & Valentin"}</footer>
        {"\n"}
      </main>
      {"\n\n"}
    </>
  );
}
