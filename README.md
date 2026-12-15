# Loredana & Valentin

Invitație React + Vite, cu înscrieri în Supabase, dashboard pentru miri la `/admin` și notificări prin Resend. Filtre combinate, totaluri, detalii complete, paginare și export Excel `.xlsx` complet sau filtrat.

## Pornire

## GitHub Pages

Site: https://macarieeee.github.io/NuntaLoriVali/

Dashboard: https://macarieeee.github.io/NuntaLoriVali/admin/

Publicarea rulează automat la fiecare push pe `main`, prin `.github/workflows/deploy.yml`. Variabilele repository-ului `VITE_SUPABASE_URL` și `VITE_SUPABASE_PUBLISHABLE_KEY` conțin doar configurația publică. Build-ul folosește `VITE_BASE_PATH=/NuntaLoriVali/`.

Backendul rămâne în Supabase; cheia Resend există exclusiv în secretele funcției. Origin-ul `https://macarieeee.github.io` este autorizat în `ALLOWED_ORIGINS`, iar `SITE_URL` indică noua adresă. Resend este momentan în modul de test: notificările merg numai la adresa contului Valentin. Pentru notificări către ambii miri trebuie verificat un domeniu Resend și dezactivat `EMAIL_TEST_MODE`.

## Dezvoltare locală

Necesită Node.js 20.19+ sau 22.12+.

```sh
npm install
npm run dev
```

Copiază `.env.example` în `.env.local` și completează URL-ul și cheia publicabilă Supabase. Configurarea de la zero a conturilor, bazei de date, autentificării și e-mailurilor este în [supabase/INSTALARE.md](supabase/INSTALARE.md).

Fără configurație, formularul păstrează alternativa WhatsApp/copiere. Dashboardul arată că nu este activat. Nicio înscriere nu este raportată ca salvată online înainte de confirmarea serverului.

## Build și teste

```sh
npm run build
npm test
npm run test:browser
```

Publică folderul `dist`. Acesta include `admin/index.html` și reguli `_redirects`. Găzduirea trebuie să servească pagina la `/admin` sau `/admin/`. Dashboardul folosește Supabase Auth cu e-mail/parolă și acces autorizat în baza de date, nu o parolă comună în frontend.

Testele Node verifică validările, migrarea SQL, RLS, cheile de modificare, reîncercările, notificările și fișierul Excel. Testul browser pornește singur Vite pe portul 5181 cu configurație fictivă și interceptează toate apelurile backend; nu trimite e-mailuri. Folosește Edge pe Windows și Chromium pe alte platforme (`npx playwright install chromium` dacă lipsește). `TEST_BROWSER` poate selecta alt canal Playwright, iar `TEST_BASE_URL` poate indica un server de test deja pornit cu aceleași variabile fictive.

```sh
npm run export:html
```

Generează `release/invitatie.html` cu fonturi și imagini încorporate și calendarul ICS. Dashboardul din acest export este la `#/admin`. Integrarea online necesită servirea prin HTTPS/localhost; calendarul și alternativa de copiere funcționează și local.

## Structură

- `src/App.jsx`, `src/components.jsx`, `src/styles.css`: invitație, animații, program, calendar și contacte.
- `src/Rsvp.jsx`: formularul și confirmarea salvării.
- `src/admin/`: dashboardul mirilor și încărcarea tuturor înscrierilor.
- `src/lib/`: conexiunea Supabase și identificarea sigură a cererilor.
- `supabase/migrations/`: tabele, politici RLS și operații atomice.
- `supabase/functions/rsvp/`: endpoint public pentru formular și retrimitere autentificată a notificărilor.
- `supabase/functions/_shared/`: validare, filtre și export Excel, comune serverului și interfeței.
- `src/config.js`: contacte, fotografii și limita de copii.

Cheia Resend și cheia de serviciu Supabase rămân exclusiv pe server. Calendarul Apple este disponibil ca fișier ICS, cu alarme la 7 zile și 3 ore. Fotografiile neconfigurate păstrează inițialele mirilor.

Pentru QR:

```sh
python scripts/generate-qr.py https://linkul-public-final
```

Dependențele Python sunt în `scripts/requirements-qr.txt`.
