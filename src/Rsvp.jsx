import { useEffect, useRef, useState } from "react";
import { CONTACTS, MAX_KIDS } from "./config";
import { callRsvp, isConfigured } from "./lib/supabase";
import { submissionRequest } from "./lib/submission";

function SaveError() {
  return (
    <>
      Eroare. Nu am putut confirma salvarea răspunsului. Vă rugăm să ne contactați telefonic.
      {CONTACTS.map(({ name, phone }) => (
        <span key={phone}>
          <br />
          <a href={"tel:+" + phone.replace(/\D/g, "").replace(/^0/, "40")}>
            {name} – {phone}
          </a>
        </span>
      ))}
    </>
  );
}

export default function Rsvp() {
  const [values, setValues] = useState({
    "f-name": "",
    "f-tel": "",
    "f-plus-name": "",
    "f-details": "",
    "f-msg": "",
    vine: "",
    plus: "Nu",
    kids: "Nu",
    stay: "Nu",
  });
  const [kidsCount, setKidsCount] = useState(1);
  const [stayCount, setStayCount] = useState(1);
  const [ages, setAges] = useState({});
  const [menus, setMenus] = useState({});
  const [error, setError] = useState("");
  const [view, setView] = useState("form");
  const [copied, setCopied] = useState("");
  const [sending, setSending] = useState(false);
  const busy = useRef(false);
  const previousView = useRef("form");
  useEffect(() => {
    if (view !== previousView.current) {
      document
        .getElementById(view === "form" ? "rsvp" : view)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
      previousView.current = view;
    }
  }, [view]);

  function change(key, value) {
    setValues((old) => ({ ...old, [key]: value }));
    setError("");
  }
  const field = (key) => ({
    value: values[key],
    onChange: (e) => change(key, e.target.value),
  });
  const people = [
    { id: "me", label: values["f-name"].trim() || "Tu", sub: "tu" },
  ];
  if (values.plus === "Da")
    people.push({
      id: "plus",
      label: values["f-plus-name"].trim() || "Însoțitor",
      sub: "însoțitor",
    });
  if (values.kids === "Da")
    for (let i = 1; i <= kidsCount; i++)
      people.push({
        id: "kid" + i,
        label: "Copilul " + i,
        sub: ages["kid" + i]?.trim()
          ? ages["kid" + i].trim() + " ani"
          : "copil",
        kid: true,
      });
  const effectiveStay = Math.min(Math.max(stayCount, 1), people.length);
  useEffect(() => {
    setStayCount((n) => Math.min(Math.max(n, 1), people.length));
  }, [people.length]);
  function adjustKids(delta) {
    setKidsCount((n) => Math.min(MAX_KIDS, Math.max(1, n + delta)));
    setError("");
  }
  function adjustStay(delta) {
    setStayCount((n) => Math.min(people.length, Math.max(1, n + delta)));
    setError("");
  }
  const normal = people.filter(
    (p) => (menus[p.id] || "Normal") === "Normal",
  ).length;
  const veg = people.length - normal;
  const menuText = people
    .map((p) => {
      const name =
        p.id === "me"
          ? values["f-name"].trim() || "Invitat"
          : p.kid
            ? p.label +
              (ages[p.id]?.trim() ? " (" + ages[p.id].trim() + " ani)" : "")
            : p.label;
      return name + ": " + (menus[p.id] || "Normal");
    })
    .join("; ");
  const yes = values.vine === "Da",
    kidsOn = yes && values.kids === "Da";
  const payload = {
    nume: values["f-name"].trim(),
    tel: values["f-tel"].trim(),
    vine: values.vine,
    insotitor: yes ? values.plus : "",
    nume_insotitor:
      yes && values.plus === "Da" ? values["f-plus-name"].trim() : "",
    copii: yes ? values.kids : "",
    nr_copii: kidsOn ? kidsCount : 0,
    varste_copii: kidsOn
      ? Array.from(
          { length: kidsCount },
          (_, i) => ages["kid" + (i + 1)]?.trim() || "?",
        ).join(", ") + " ani"
      : "",
    total: yes ? people.length : 0,
    m_normal: yes ? normal : 0,
    m_veg: yes ? veg : 0,
    meniuri: yes ? menuText : "",
    cazare: yes ? values.stay : "",
    pers_cazare: yes && values.stay === "Da" ? effectiveStay : 0,
    detalii: values["f-details"].trim(),
    mesaj: values["f-msg"].trim(),
  };
  const p = payload,
    lines = [
      "Confirmare nuntă Loredana & Valentin (20.06.2027)",
      "",
      "Nume: " + p.nume,
    ];
  if (p.tel) lines.push("Telefon: " + p.tel);
  if (yes) {
    lines.push(
      "Răspuns: DA, venim",
      "Însoțitor: " + (p.insotitor === "Da" ? p.nume_insotitor || "Da" : "Nu"),
      "Copii: " +
        (p.copii === "Da" ? p.nr_copii + " (" + p.varste_copii + ")" : "Nu"),
      "Total persoane: " + p.total,
      "Meniuri: " + p.meniuri,
      "Cazare: " +
        (p.cazare === "Da" ? "Da, " + p.pers_cazare + " pers." : "Nu"),
    );
  } else lines.push("Răspuns: NU putem ajunge");
  if (p.detalii) lines.push("Alte detalii: " + p.detalii);
  if (p.mesaj) lines.push("", "Mesaj pentru miri: " + p.mesaj);
  const message = lines.join("\n");
  const summary =
    "Total: " +
    people.length +
    (people.length === 1 ? " persoană" : " persoane") +
    " · " +
    normal +
    " meniu" +
    (normal === 1 ? "" : "ri") +
    " normal" +
    (normal === 1 ? "" : "e") +
    " · " +
    veg +
    " vegetarian" +
    (veg === 1 ? "" : "e");
  const thanksText = yes
    ? "Confirmarea ta a fost salvată. Ne vedem pe 20 iunie!"
    : "Răspunsul tău a fost salvat. Îți mulțumim că ne-ai anunțat.";

  async function send(e) {
    e.preventDefault();
    if (busy.current) return;
    let msg = "";
    if (!p.nume) msg = "Scrie-ne numele tău, ca să știm cine confirmă.";
    else if (!values.vine) msg = "Alege dacă vei fi alături de noi.";
    else if (yes && values.plus === "Da" && !p.nume_insotitor)
      msg = "Scrie-ne și numele însoțitorului.";
    setError(msg);
    if (msg) {
      e.preventDefault();
      return;
    }
    if (!isConfigured) {
      e.preventDefault();
      setView("fallback");
      return;
    }
    busy.current = true;
    setSending(true);
    try {
      const result = await callRsvp({
        ...submissionRequest(payload),
        website: e.currentTarget.elements.website.value,
      });
      if (result?.saved !== true)
        throw new Error("Răspunsul nu a putut fi confirmat. Încearcă din nou.");
      setView("thanks");
    } catch {
      setError(<SaveError />);
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  function back() {
    setView("form");
  }
  function copy() {
    const done = () => setCopied("Mesajul e copiat.");
    const fallback = () => {
      const range = document.createRange();
      range.selectNodeContents(document.getElementById("fb-text"));
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      setCopied("Textul e selectat. Copiază-l din meniul telefonului.");
    };
    try {
      navigator.clipboard.writeText(message).then(done, fallback);
    } catch {
      fallback();
    }
  }
  const ageFields = Array.from({ length: MAX_KIDS }, (_, index) => {
    const i = index + 1,
      key = "kid" + i;
    return (
      <div
        key={key}
        className="field"
        id={"age-wrap-" + i}
        hidden={i > kidsCount}
      >
        <label className="opt" htmlFor={"age-" + i}>
          Copilul {i} (ani)
        </label>
        <input
          type="text"
          inputMode="numeric"
          id={"age-" + i}
          placeholder="ex. 5"
          maxLength={10}
          value={ages[key] || ""}
          onChange={(e) => {
            setAges((old) => ({ ...old, [key]: e.target.value }));
            setError("");
          }}
        />
      </div>
    );
  });
  const menuFields = people.map((person) => (
    <div key={person.id} className="menu-row" data-id={person.id}>
      <span className="who">
        {person.label}
        <small>{person.sub}</small>
      </span>
      <div
        className="seg"
        role="radiogroup"
        aria-label={"Meniu pentru " + person.label}
      >
        {["Normal", "Vegetarian"].map((menu) => (
          <label key={menu}>
            <input
              type="radio"
              name={"menu-" + person.id}
              id={"menu-" + person.id + "-" + menu}
              value={menu}
              checked={(menus[person.id] || "Normal") === menu}
              onChange={() => {
                setMenus((old) => ({ ...old, [person.id]: menu }));
                setError("");
              }}
            />
            <span>{menu}</span>
          </label>
        ))}
      </div>
    </div>
  ));
  return (
    <>
      <section aria-labelledby="t-rsvp" id="rsvp-section">
        {"\n    "}
        <h2 id="t-rsvp" className="section-title script">
          {"Confirma prezenta"}
        </h2>
        {"\n    "}
        <p className="intro-text">
          Abia așteptăm să sărbătorim împreună și să ne bucurăm de momente frumoase, pline de zâmbete, emoție și voie bună!
        </p>
        <p className="intro-text">
          Pentru ca totul să fie pregătit cu grijă, de la meniuri până la cazare, ne-ar ajuta mult să știm din timp cine ne va fi alături. Vă rugăm să ne confirmați prezența până pe 20.05.2027.
        </p>
        {"\n\n    "}
        <form
          id="rsvp"
          className="veil"
          noValidate
          hidden={view !== "form"}
          onSubmit={send}
          aria-busy={sending}
        >
          <fieldset disabled={sending} className="rsvp-fields">
            <div className="rsvp-trap" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            {"\n      "}
            <div className="field">
              {"\n        "}
              <label className="label" htmlFor="f-name">
                {"Numele și prenumele"}
              </label>
              {"\n        "}
              <input
                type="text"
                id="f-name"
                {...field("f-name")}
                autoComplete="name"
                placeholder="ex. Andreea Popescu"
              />
              {"\n      "}
            </div>
            {"\n      "}
            <div className="field">
              {"\n        "}
              <label className="label" htmlFor="f-tel">
                {"Telefon "}
                <span className="opt">{"(opțional, ca să te putem suna)"}</span>
              </label>
              {"\n        "}
              <input
                type="tel"
                id="f-tel"
                {...field("f-tel")}
                autoComplete="tel"
                inputMode="tel"
                placeholder="07xx xxx xxx"
              />
              {"\n      "}
            </div>
            {"\n\n      "}
            <div className="field">
              {"\n        "}
              <span className="label" id="l-vine">
                {"Vei fi alături de noi?"}
              </span>
              {"\n        "}
              <div className="seg" role="radiogroup" aria-labelledby="l-vine">
                {"\n          "}
                <label>
                  <input
                    type="radio"
                    name="vine"
                    id="vine-da"
                    value="Da"
                    checked={values.vine === "Da"}
                    onChange={() => change("vine", "Da")}
                  />
                  <span>{"Da, cu drag"}</span>
                </label>
                {"\n          "}
                <label>
                  <input
                    type="radio"
                    name="vine"
                    id="vine-nu"
                    value="Nu"
                    checked={values.vine === "Nu"}
                    onChange={() => change("vine", "Nu")}
                  />
                  <span>{"Din păcate, nu"}</span>
                </label>
                {"\n        "}
              </div>
              {"\n      "}
            </div>
            {"\n\n      "}
            <div
              className="reveal"
              id="yes-block"
              hidden={values.vine !== "Da"}
            >
              {"\n        "}
              <div className="sub">
                {"\n          "}
                <span className="label" id="l-plus">
                  {"Vii însoțit(ă)?"}
                </span>
                {"\n          "}
                <div className="seg" role="radiogroup" aria-labelledby="l-plus">
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="plus"
                      id="plus-nu"
                      value="Nu"
                      checked={values.plus === "Nu"}
                      onChange={() => change("plus", "Nu")}
                    />
                    <span>{"Vin singur(ă)"}</span>
                  </label>
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="plus"
                      id="plus-da"
                      value="Da"
                      checked={values.plus === "Da"}
                      onChange={() => change("plus", "Da")}
                    />
                    <span>{"Cu însoțitor (+1)"}</span>
                  </label>
                  {"\n          "}
                </div>
                {"\n          "}
                <div
                  className="field"
                  id="plus-name-wrap"
                  hidden={values.plus !== "Da"}
                >
                  {"\n            "}
                  <label className="label" htmlFor="f-plus-name">
                    {"Numele însoțitorului"}
                  </label>
                  {"\n            "}
                  <input
                    type="text"
                    id="f-plus-name"
                    {...field("f-plus-name")}
                    placeholder="ex. Mihai Popescu"
                  />
                  {"\n          "}
                </div>
                {"\n        "}
              </div>
              {"\n\n        "}
              <div className="sub">
                {"\n          "}
                <span className="label" id="l-kids">
                  {"Vin și copii?"}
                </span>
                {"\n          "}
                <div className="seg" role="radiogroup" aria-labelledby="l-kids">
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="kids"
                      id="kids-nu"
                      value="Nu"
                      checked={values.kids === "Nu"}
                      onChange={() => change("kids", "Nu")}
                    />
                    <span>{"Nu"}</span>
                  </label>
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="kids"
                      id="kids-da"
                      value="Da"
                      checked={values.kids === "Da"}
                      onChange={() => change("kids", "Da")}
                    />
                    <span>{"Da"}</span>
                  </label>
                  {"\n          "}
                </div>
                {"\n          "}
                <div
                  className="sub"
                  id="kids-wrap"
                  hidden={values.kids !== "Da"}
                >
                  {"\n            "}
                  <div className="field">
                    {"\n              "}
                    <span className="label" id="l-nrkids">
                      {"Câți copii?"}
                    </span>
                    {"\n              "}
                    <div
                      className="stepper"
                      role="group"
                      aria-labelledby="l-nrkids"
                    >
                      {"\n                "}
                      <button
                        type="button"
                        id="kids-minus"
                        onClick={() => adjustKids(-1)}
                        aria-label="Mai puțini copii"
                      >
                        {"−"}
                      </button>
                      {"\n                "}
                      <output id="kids-count" aria-live="polite">
                        {kidsCount}
                      </output>
                      {"\n                "}
                      <button
                        type="button"
                        id="kids-plus"
                        onClick={() => adjustKids(1)}
                        aria-label="Mai mulți copii"
                      >
                        {"+"}
                      </button>
                      {"\n              "}
                    </div>
                    {"\n            "}
                  </div>
                  {"\n            "}
                  <div className="field">
                    {"\n              "}
                    <span className="label">{"Vârsta fiecărui copil"}</span>
                    {"\n              "}
                    <div className="kid-ages" id="kid-ages">
                      {ageFields}
                    </div>
                    {"\n            "}
                  </div>
                  {"\n          "}
                </div>
                {"\n        "}
              </div>
              {"\n\n        "}
              <div className="sub">
                {"\n          "}
                <span className="label">{"Meniul fiecărei persoane"}</span>
                {"\n          "}
                <div className="menus" id="menus">
                  {menuFields}
                </div>
                {"\n        "}
              </div>
              {"\n\n        "}
              <div className="sub">
                {"\n          "}
                <span className="label" id="l-stay">
                  {"Ai nevoie de cazare?"}
                </span>
                {"\n          "}
                <div className="seg" role="radiogroup" aria-labelledby="l-stay">
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="stay"
                      id="stay-nu"
                      value="Nu"
                      checked={values.stay === "Nu"}
                      onChange={() => change("stay", "Nu")}
                    />
                    <span>{"Nu"}</span>
                  </label>
                  {"\n            "}
                  <label>
                    <input
                      type="radio"
                      name="stay"
                      id="stay-da"
                      value="Da"
                      checked={values.stay === "Da"}
                      onChange={() => change("stay", "Da")}
                    />
                    <span>{"Da"}</span>
                  </label>
                  {"\n          "}
                </div>
                {"\n          "}
                <div
                  className="field"
                  id="stay-wrap"
                  hidden={values.stay !== "Da"}
                >
                  {"\n            "}
                  <span className="label" id="l-stay-n">
                    {"Pentru câte persoane?"}
                  </span>
                  {"\n            "}
                  <div
                    className="stepper"
                    role="group"
                    aria-labelledby="l-stay-n"
                  >
                    {"\n              "}
                    <button
                      type="button"
                      id="stay-minus"
                      onClick={() => adjustStay(-1)}
                      aria-label="Mai puține persoane"
                    >
                      {"−"}
                    </button>
                    {"\n              "}
                    <output id="stay-count" aria-live="polite">
                      {effectiveStay}
                    </output>
                    {"\n              "}
                    <button
                      type="button"
                      id="stay-plus"
                      onClick={() => adjustStay(1)}
                      aria-label="Mai multe persoane"
                    >
                      {"+"}
                    </button>
                    {"\n            "}
                  </div>
                  {"\n          "}
                </div>
                {"\n        "}
              </div>
              {"\n      "}
            </div>
            {"\n\n      "}
            <div className="field">
              {"\n        "}
              <label className="label" htmlFor="f-details">
                {"Alte detalii "}
                <span className="opt">{"(opțional)"}</span>
              </label>
              {"\n        "}
              <textarea
                id="f-details"
                {...field("f-details")}
                placeholder="Alergii, ora la care ajungi, transport, orice ar trebui să știm"
              ></textarea>
              {"\n      "}
            </div>
            {"\n      "}
            <div className="field">
              {"\n        "}
              <label className="label" htmlFor="f-msg">
                {"Un gând pentru miri "}
                <span className="opt">{"(opțional)"}</span>
              </label>
              {"\n        "}
              <textarea id="f-msg" {...field("f-msg")}></textarea>
              {"\n      "}
            </div>
            {"\n\n      "}
            <p className="summary" id="summary" hidden={values.vine !== "Da"}>
              {summary}
            </p>
            {"\n      "}
            <p className="error" id="f-error" role="alert" hidden={!error}>
              {error}
            </p>
            {"\n      "}
            <div className="submit-row">
              {"\n        "}
              <button
                type="submit"
                className="btn solid"
                id="send"
                disabled={sending}
              >
                {sending ? "Se salvează…" : "Trimite confirmarea"}
              </button>
              {"\n      "}
            </div>
            {"\n    "}
          </fieldset>
        </form>
        {"\n\n    "}
        <div className="thanks veil" id="thanks" hidden={view !== "thanks"}>
          {"\n      "}
          <h3 className="section-title script" style={{ margin: "0" }}>
            {"Multumim!"}
          </h3>
          {"\n      "}
          <p id="thanks-text">{thanksText}</p>
          {"\n      "}
          <button
            type="button"
            className="link-btn"
            id="edit"
            onClick={() => back()}
          >
            {"Modifică răspunsul"}
          </button>
          {"\n    "}
        </div>
        {"\n\n    "}
        <div
          className="thanks veil fallback"
          id="fallback"
          hidden={view !== "fallback"}
        >
          {"\n      "}
          <p className="error" role="alert"><SaveError /></p>
          {"\n      "}
          <pre id="fb-text">{message}</pre>
          {"\n      "}
          <div className="actions">
            {"\n        "}
            <a
              className="btn solid"
              id="fb-wa"
              href={"https://wa.me/?text=" + encodeURIComponent(message)}
              target="_blank"
              rel="noopener"
            >
              {"Trimite pe WhatsApp"}
            </a>
            {"\n        "}
            <button
              type="button"
              className="btn"
              id="fb-copy"
              onClick={() => copy()}
            >
              {"Copiază mesajul"}
            </button>
            {"\n      "}
          </div>
          {"\n      "}
          <p className="hint" id="fb-copied" hidden={!copied}>
            {copied}
          </p>
          {"\n      "}
          <button
            type="button"
            className="link-btn"
            id="fb-edit"
            onClick={() => back()}
          >
            {"Modifică răspunsul"}
          </button>
          {"\n    "}
        </div>
        {"\n  "}
      </section>
      {"\n\n  "}
    </>
  );
}
