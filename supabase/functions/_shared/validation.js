function text_(value, limit) {
  return String(value == null ? "" : value)
    .replace(/\u0000/g, "")
    .trim()
    .slice(0, limit || 2000);
}

export function validateRsvp(p) {
  const nume = text_(p.nume, 160),
    tel = text_(p.tel, 40),
    vine = text_(p.vine, 2);
  if (!nume) throw new Error("Scrie-ne numele tău, ca să știm cine confirmă.");
  if (!["Da", "Nu"].includes(vine))
    throw new Error("Alege dacă vei fi alături de noi.");
  const result = {
    nume,
    tel,
    vine,
    detalii: text_(p.detalii),
    mesaj: text_(p.mesaj),
    insotitor: "",
    nume_insotitor: "",
    copii: "",
    nr_copii: 0,
    varste_copii: "",
    total: 0,
    m_normal: 0,
    m_veg: 0,
    meniuri: "",
    cazare: "",
    pers_cazare: 0,
  };
  if (vine === "Nu") return result;
  const choice = (key) => {
    if (!["Da", "Nu"].includes(p[key]))
      throw new Error("Verifică opțiunile pentru însoțitor, copii și cazare.");
    return p[key];
  };
  const integer = (key, min, max) => {
    const str = text_(p[key]);
    if (!/^\d+$/.test(str))
      throw new Error("Verifică numărul de persoane și meniuri.");
    const n = Number(str);
    if (!Number.isSafeInteger(n) || n < min || n > max)
      throw new Error("Verifică numărul de persoane și meniuri.");
    return n;
  };
  result.insotitor = choice("insotitor");
  result.nume_insotitor =
    result.insotitor === "Da" ? text_(p.nume_insotitor, 160) : "";
  if (result.insotitor === "Da" && !result.nume_insotitor)
    throw new Error("Scrie-ne și numele însoțitorului.");
  result.copii = choice("copii");
  result.nr_copii = result.copii === "Da" ? integer("nr_copii", 1, 6) : 0;
  result.varste_copii = result.copii === "Da" ? text_(p.varste_copii, 160) : "";
  result.total = 1 + (result.insotitor === "Da" ? 1 : 0) + result.nr_copii;
  if (integer("total", 1, 6 + 2) !== result.total)
    throw new Error("Totalul persoanelor nu corespunde. Revino la formular.");
  result.m_normal = integer("m_normal", 0, result.total);
  result.m_veg = integer("m_veg", 0, result.total);
  if (result.m_normal + result.m_veg !== result.total)
    throw new Error("Numărul meniurilor nu corespunde numărului de persoane.");
  result.meniuri = text_(p.meniuri, 2000);
  if (!result.meniuri) throw new Error("Selectează meniurile din invitație.");
  result.cazare = choice("cazare");
  result.pers_cazare =
    result.cazare === "Da" ? integer("pers_cazare", 1, result.total) : 0;
  return result;
}
