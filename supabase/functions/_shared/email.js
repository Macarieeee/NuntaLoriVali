import { COLUMNS, escapeHtml } from "./data.js";

export function renderRsvpEmail(answer, link) {
  const attending = answer.vine === "Da";
  const status = attending ? "Participă cu drag" : "Nu poate participa";
  const rows = COLUMNS.filter(([key]) => key !== "updated_at")
    .map(([key, label], index) => `<tr style="background:${index % 2 ? "#faf7f2" : "#ffffff"}">
      <th scope="row" width="42%" style="padding:12px 14px;text-align:left;vertical-align:top;font-size:13px;font-weight:normal;color:#776c5e;border-bottom:1px solid #eee8dd">${escapeHtml(label)}</th>
      <td style="padding:12px 14px;vertical-align:top;font-size:14px;color:#443822;white-space:pre-wrap;word-break:break-word;border-bottom:1px solid #eee8dd">${escapeHtml(answer[key] ?? "") || "—"}</td>
    </tr>`).join("");
  return `<!doctype html>
<html lang="ro"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Răspuns la invitație</title></head>
<body style="margin:0;padding:0;background:#f5f2eb;font-family:Arial,Helvetica,sans-serif;color:#443822">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(answer.nume)} · ${status}. Detaliile răspunsului și fișierul Excel sunt aici.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5f2eb"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #e8dfd1;border-radius:22px;overflow:hidden">
<tr><td style="height:8px;background:#d9dfcf;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td align="center" style="padding:38px 24px 30px;background:#fbf6ed">
<p style="margin:0 0 16px;font-size:11px;letter-spacing:3px;color:#887250">NE BUCURĂM ÎMPREUNĂ</p>
<h1 style="margin:0;font:italic normal 38px/1.2 Georgia,'Times New Roman',serif;color:#a86a29">Loredana &amp; Valentin</h1>
<p style="margin:16px 0 0;font:16px Georgia,'Times New Roman',serif;color:#796b55">20 iunie 2027</p>
<p style="margin:20px 0 0;color:#b29a72;font-size:20px" aria-hidden="true">❦</p>
</td></tr>
<tr><td style="padding:30px 24px 16px">
<p style="margin:0 0 10px;font-size:12px;letter-spacing:2px;color:#8b7b63">UN RĂSPUNS LA INVITAȚIA VOASTRĂ</p>
<h2 style="margin:0 0 18px;font:normal 28px/1.3 Georgia,'Times New Roman',serif;color:#594831;word-break:break-word">${escapeHtml(answer.nume)}</h2>
<span style="display:inline-block;padding:9px 16px;border-radius:20px;background:${attending ? "#e8eddf" : "#f3e5e1"};color:${attending ? "#4c6243" : "#85594f"};font-size:14px">${status}</span>
<p style="margin:20px 0 6px;font-size:14px;line-height:1.7;color:#776c5e">Mai jos găsiți detaliile completate de invitat. Răspunsul este salvat în lista voastră, iar fișierul Excel este atașat acestui e-mail.</p>
</td></tr>
<tr><td style="padding:10px 24px 24px"><table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed">${rows}</table></td></tr>
${link ? `<tr><td align="center" style="padding:4px 24px 32px"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#a86a29" style="border-radius:8px;text-align:center"><a href="${escapeHtml(link)}" style="display:inline-block;padding:15px 26px;border:1px solid #a86a29;border-radius:8px;font:bold 14px Arial,sans-serif;color:#ffffff;text-decoration:none">Deschide lista invitaților</a></td></tr></table><p style="margin:14px 0 0;font-size:12px;line-height:1.6;color:#887c6c">Filtre, totaluri și export Excel, în dashboardul vostru.</p></td></tr>` : ""}
<tr><td align="center" style="padding:24px;background:#f4eee8;border-top:1px solid #e8dfd1"><p style="margin:0;font:italic 20px Georgia,'Times New Roman',serif;color:#a86a29">Cu drag, pentru ziua voastră</p><p style="margin:10px 0 0;font-size:11px;line-height:1.6;color:#887c6c">Loredana &amp; Valentin · 20.06.2027</p></td></tr>
</table></td></tr></table></body></html>`;
}
