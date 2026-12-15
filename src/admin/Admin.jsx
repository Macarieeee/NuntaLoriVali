import { useEffect, useMemo, useRef, useState } from "react";
import { supabase, callRsvp, isConfigured } from "../lib/supabase";
import {
  COLUMNS,
  filterRows,
  totals,
  localDate,
} from "../../supabase/functions/_shared/data.js";
import { createExcel } from "../../supabase/functions/_shared/excel.js";
import { fetchAllRsvps } from "./api";
import "./admin.css";
const defaults = {
  search: "",
  attendance: "",
  stay: "",
  kids: "",
  plus: "",
  menu: "",
  notification: "",
  sort: "newest",
  from: "",
  to: "",
};
const statusLabel = {
  sent: "Acceptat de Resend",
  pending: "În așteptare",
  failed: "E-mail netrimis",
};
function Select({ label, name, filters, setFilters, options }) {
  return (
    <label>
      {label}
      <select
        name={name}
        value={filters[name]}
        onChange={(e) => setFilters((f) => ({ ...f, [name]: e.target.value }))}
      >
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}
const choices = [
  ["", "Toate"],
  ["Da", "Da"],
  ["Nu", "Nu"],
];
export default function Admin() {
  const [session, setSession] = useState(null),
    [checking, setChecking] = useState(true),
    [loading, setLoading] = useState(false);
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [notice, setNotice] = useState(""),
    [signing, setSigning] = useState(false);
  const [rows, setRows] = useState([]),
    [filters, setFilters] = useState(defaults),
    [page, setPage] = useState(1),
    [loaded, setLoaded] = useState(false),
    [updated, setUpdated] = useState(null),
    [retrying, setRetrying] = useState("");
  const generation = useRef(0),
    controller = useRef(null),
    activeUser = useRef(null);
  useEffect(() => {
    document.title = "Dashboard · Loredana & Valentin";
    if (!supabase) {
      setChecking(false);
      return;
    }
    let live = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!live) return;
      if (activeUser.current !== next?.user?.id) {
        generation.current++;
        controller.current?.abort();
        setRows([]);
        setLoaded(false);
        setUpdated(null);
        setNotice("");
      }
      activeUser.current = next?.user?.id;
      setSession(next);
      setChecking(false);
    });
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (live && error) {
          setNotice("Sesiunea nu a putut fi verificată.");
          setChecking(false);
        }
      })
      .catch(() => {
        if (live) {
          setNotice("Conexiunea nu este disponibilă.");
          setChecking(false);
        }
      });
    return () => {
      live = false;
      generation.current++;
      controller.current?.abort();
      subscription.unsubscribe();
    };
  }, []);
  async function refresh() {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    const current = ++generation.current;
    setLoading(true);
    setNotice("");
    try {
      const data = await fetchAllRsvps(supabase, abort.signal);
      if (current !== generation.current) return;
      setRows(data);
      setLoaded(true);
      setUpdated(new Date());
    } catch (error) {
      if (current !== generation.current) return;
      setRows([]);
      setLoaded(false);
      setNotice(error.message);
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }
  useEffect(() => {
    if (session?.user.id) refresh();
  }, [session?.user.id]);
  useEffect(() => setPage(1), [filters]);
  const result = useMemo(() => {
    try {
      return { rows: filterRows(rows, filters), error: "" };
    } catch (error) {
      return { rows: [], error: error.message };
    }
  }, [rows, filters]);
  const pages = Math.max(1, Math.ceil(result.rows.length / 25)),
    currentPage = Math.min(page, pages);
  async function login(e) {
    e.preventDefault();
    setSigning(true);
    setNotice("");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error)
        throw new Error(
          "Autentificare nereușită. Verifică e-mailul și parola sau încearcă mai târziu.",
        );
      setPassword("");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setSigning(false);
    }
  }
  async function logout() {
    generation.current++;
    controller.current?.abort();
    setRows([]);
    setLoaded(false);
    setSession(null);
    setPassword("");
    setLoading(false);
    activeUser.current = null;
    const { error } = await supabase.auth.signOut({ scope: "local" });
    setNotice(
      error
        ? "Deconectarea nu a putut fi confirmată. Închide această filă și verifică conexiunea."
        : "",
    );
  }
  function download(all) {
    try {
      const selected = all ? rows : result.rows;
      const bytes = createExcel(selected);
      const url = URL.createObjectURL(
        new Blob([bytes], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download =
        "Confirmari-" +
        (all ? "toate-" : "filtrate-") +
        localDate(new Date()).slice(0, 10) +
        ".xlsx";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice("Export pregătit: " + selected.length + " răspunsuri.");
    } catch {
      setNotice("Exportul nu a reușit. Încearcă din nou.");
    }
  }
  async function retry(row) {
    const current = generation.current;
    setRetrying(row.id);
    setNotice("");
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) throw new Error("Autentifică-te din nou.");
      const result = await callRsvp(
        { action: "retry-email", request_id: row.last_request_id },
        data.session.access_token,
      );
      if (current !== generation.current) return;
      await refresh();
      setNotice(
        result.notification === "sent"
          ? "E-mailul a fost acceptat de Resend."
          : result.notification === "failed"
            ? "E-mailul nu a putut fi trimis. Verifică configurarea Resend."
            : "Trimiterea este în curs. Actualizează lista în câteva momente.",
      );
    } catch (error) {
      if (current === generation.current) setNotice(error.message);
    } finally {
      setRetrying("");
    }
  }
  if (checking)
    return (
      <main className="admin-shell">
        <p role="status">Se verifică sesiunea…</p>
      </main>
    );
  if (!session)
    return (
      <main className="admin-shell">
        <div className="admin-card admin-login">
          <div className="admin-eyebrow">Loredana & Valentin · 20.06.2027</div>
          <h1>Bine ați venit</h1>
          <p>Toate răspunsurile invitaților, într-un singur loc.</p>
          {isConfigured ? (
            <form onSubmit={login}>
              <label>
                E-mail
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
              <label>
                Parolă
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <button className="admin-primary" disabled={signing}>
                {signing ? "Se verifică…" : "Intră în dashboard"}
              </button>
            </form>
          ) : (
            <p role="status">
              Dashboardul nu este încă activat. Configurarea conturilor este în
              curs.
            </p>
          )}
          <p role="status" className="admin-notice">
            {notice}
          </p>
          <a href={import.meta.env.BASE_URL}>Înapoi la invitație</a>
        </div>
      </main>
    );
  return (
    <main className="admin-shell">
      <header className="admin-top">
        <div>
          <div className="admin-eyebrow">
            Loredana & Valentin · 20 iunie 2027
          </div>
          <h1>Lista noastră de invitați</h1>
          <p>
            {updated
              ? "Actualizat la " +
                updated.toLocaleTimeString("ro-RO") +
                " · Ora răspunsurilor: România"
              : "Răspunsurile din formularul de confirmare"}
          </p>
        </div>
        <div className="admin-actions">
          <button onClick={refresh} disabled={loading}>
            {loading ? "Se încarcă…" : "↻ Actualizează"}
          </button>
          <button onClick={logout}>Deconectare</button>
        </div>
      </header>
      <p className="admin-notice" role="status" aria-live="polite">
        {notice || (loading ? "Se încarcă răspunsurile…" : "")}
      </p>
      {loaded && (
        <>
          <div
            className="admin-stats"
            aria-label="Totaluri pentru rezultatele filtrate"
          >
            {totals(result.rows).map(([label, value]) => (
              <div className="admin-card" key={label}>
                <strong>{value}</strong>
                <span>{label}</span>
              </div>
            ))}
          </div>
          <form
            className="admin-card admin-filters"
            onSubmit={(e) => e.preventDefault()}
          >
            <label className="admin-search">
              Caută în răspunsuri
              <input
                name="search"
                type="search"
                placeholder="Nume, telefon, însoțitor sau mesaj…"
                value={filters.search}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, search: e.target.value }))
                }
              />
            </label>
            <Select
              label="Participare"
              name="attendance"
              {...{ filters, setFilters }}
              options={[
                ["", "Toate răspunsurile"],
                ["Da", "Participă"],
                ["Nu", "Nu participă"],
              ]}
            />
            <Select
              label="Cazare"
              name="stay"
              {...{ filters, setFilters }}
              options={choices}
            />
            <Select
              label="Copii"
              name="kids"
              {...{ filters, setFilters }}
              options={choices}
            />
            <Select
              label="Însoțitor"
              name="plus"
              {...{ filters, setFilters }}
              options={choices}
            />
            <Select
              label="Meniuri"
              name="menu"
              {...{ filters, setFilters }}
              options={[
                ["", "Toate"],
                ["veg", "Cu meniu vegetarian"],
                ["normal", "Cu meniu normal"],
              ]}
            />
            <Select
              label="Ordine"
              name="sort"
              {...{ filters, setFilters }}
              options={[
                ["newest", "Cele mai recente"],
                ["oldest", "Cele mai vechi"],
                ["name", "Nume A–Z"],
              ]}
            />
            <label>
              Răspunsuri din data de
              <input
                name="from"
                type="date"
                value={filters.from}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, from: e.target.value }))
                }
              />
            </label>
            <label>
              Până la data de
              <input
                name="to"
                type="date"
                value={filters.to}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, to: e.target.value }))
                }
              />
            </label>
            <Select
              label="Notificare e-mail"
              name="notification"
              {...{ filters, setFilters }}
              options={[
                ["", "Toate"],
                ["sent", "Acceptate de Resend"],
                ["pending", "În așteptare"],
                ["failed", "Netrimise"],
              ]}
            />
            <div className="admin-actions">
              <button type="button" onClick={() => setFilters({ ...defaults })}>
                Resetează filtrele
              </button>
            </div>
          </form>
          {result.error && (
            <p role="alert" className="admin-notice">
              {result.error}
            </p>
          )}
          <section className="admin-card admin-results" aria-label="Răspunsuri">
            <div className="admin-top admin-result-head">
              <div>
                <strong>
                  {result.rows.length} din {rows.length} răspunsuri
                </strong>
                <small>
                  Totalurile și exportul urmăresc toate rezultatele, nu doar
                  pagina afișată.
                </small>
              </div>
              <div className="admin-actions">
                <button
                  disabled={loading || !rows.length}
                  onClick={() => download(true)}
                >
                  Exportă tot (.xlsx)
                </button>
                <button
                  className="admin-primary"
                  disabled={
                    loading || !result.rows.length || Boolean(result.error)
                  }
                  onClick={() => download(false)}
                >
                  Exportă rezultatele (.xlsx)
                </button>
              </div>
            </div>
            <div
              className="admin-scroll"
              tabIndex={0}
              role="region"
              aria-label="Tabel invitați, derulează orizontal pentru detalii"
            >
              <table>
                <thead>
                  <tr>
                    {[
                      "Invitat",
                      "Participare",
                      "Persoane",
                      "Meniuri",
                      "Cazare",
                      "Data răspunsului",
                      "Răspuns complet",
                    ].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.rows
                    .slice((currentPage - 1) * 25, currentPage * 25)
                    .map((row) => (
                      <tr key={row.id}>
                        <td>
                          <strong>{row.nume}</strong>
                          <small>{row.tel || "Telefon necompletat"}</small>
                          {row.nume_insotitor && (
                            <small>Cu {row.nume_insotitor}</small>
                          )}
                        </td>
                        <td>
                          <span
                            className={
                              "admin-badge " +
                              (row.vine === "Da" ? "" : "admin-no")
                            }
                          >
                            {row.vine === "Da" ? "Participă" : "Nu participă"}
                          </span>
                        </td>
                        <td>
                          <strong>{row.total}</strong>
                          <small>{row.nr_copii} copii</small>
                        </td>
                        <td>
                          {row.m_normal} normale
                          <small>{row.m_veg} vegetariene</small>
                        </td>
                        <td>
                          {row.cazare === "Da"
                            ? row.pers_cazare + " persoane"
                            : "—"}
                        </td>
                        <td>{localDate(row.updated_at)}</td>
                        <td>
                          <details>
                            <summary>Vezi detalii</summary>
                            <dl>
                              {COLUMNS.map(([key, label]) => (
                                <div key={key}>
                                  <dt>{label}</dt>
                                  <dd>
                                    {key === "updated_at"
                                      ? localDate(row[key])
                                      : String(row[key] ?? "") || "—"}
                                  </dd>
                                </div>
                              ))}
                              <dt>Notificare e-mail</dt>
                              <dd>{statusLabel[row.notification_status]}</dd>
                            </dl>
                            {row.notification_status !== "sent" && (
                              <button
                                disabled={Boolean(retrying)}
                                onClick={() => retry(row)}
                              >
                                {retrying === row.id
                                  ? "Se trimite…"
                                  : "Reîncearcă e-mailul"}
                              </button>
                            )}
                          </details>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
            {!result.rows.length && (
              <p className="admin-empty">
                {rows.length
                  ? "Niciun răspuns nu corespunde filtrelor."
                  : "Nu există încă înscrieri. Răspunsurile vor apărea aici după completarea formularului."}
              </p>
            )}
            <div className="admin-top admin-pager">
              <span>
                Pagina {currentPage} din {pages}
              </span>
              <div className="admin-actions">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                >
                  ← Înapoi
                </button>
                <button
                  disabled={currentPage === pages}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Înainte →
                </button>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
