export const COLUMNS = [
  ["updated_at", "Data răspunsului"],
  ["nume", "Nume"],
  ["tel", "Telefon"],
  ["vine", "Participă"],
  ["insotitor", "Însoțitor"],
  ["nume_insotitor", "Nume însoțitor"],
  ["copii", "Copii"],
  ["nr_copii", "Nr. copii"],
  ["varste_copii", "Vârste copii"],
  ["total", "Total persoane"],
  ["m_normal", "Meniuri normale"],
  ["m_veg", "Meniuri vegetariene"],
  ["meniuri", "Meniu pe fiecare persoană"],
  ["cazare", "Cazare"],
  ["pers_cazare", "Persoane la cazare"],
  ["detalii", "Alte detalii"],
  ["mesaj", "Mesaj"],
];
export const normalize = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("ro");
export function localDate(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Bucharest",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}
export function filterRows(rows, f = {}) {
  if (f.from && f.to && f.from > f.to)
    throw new Error(
      "Data de început trebuie să fie înaintea datei de sfârșit.",
    );
  return rows
    .filter(
      (r) =>
        (!f.search ||
          normalize(COLUMNS.map(([key]) => r[key]).join(" ")).includes(
            normalize(f.search),
          )) &&
        (!f.attendance || r.vine === f.attendance) &&
        (!f.stay || r.cazare === f.stay) &&
        (!f.kids || r.copii === f.kids) &&
        (!f.plus || r.insotitor === f.plus) &&
        (!f.menu || (f.menu === "veg" ? r.m_veg > 0 : r.m_normal > 0)) &&
        (!f.notification || r.notification_status === f.notification) &&
        (!f.from || localDate(r.updated_at).slice(0, 10) >= f.from) &&
        (!f.to || localDate(r.updated_at).slice(0, 10) <= f.to),
    )
    .sort((a, b) =>
      f.sort === "name"
        ? a.nume.localeCompare(b.nume, "ro")
        : f.sort === "oldest"
          ? a.updated_at.localeCompare(b.updated_at)
          : b.updated_at.localeCompare(a.updated_at),
    );
}
export function totals(rows) {
  const sum = (key) => rows.reduce((n, r) => n + (Number(r[key]) || 0), 0);
  return [
    ["Răspunsuri", rows.length],
    ["Persoane confirmate", sum("total")],
    ["Copii", sum("nr_copii")],
    ["Meniuri normale", sum("m_normal")],
    ["Meniuri vegetariene", sum("m_veg")],
    ["Persoane la cazare", sum("pers_cazare")],
  ];
}
export const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
