# Verificări și livrare

Site public: https://loredana-valentin-20-iunie-2027.mihaimacarie.chatgpt.site

Publicat prin Sites, cu acces public. React + Vite, fără agenți suplimentari.

## Verificat

- Build de producție reușit.
- Capturi la **360×700, 390×780, 820×1180 și 1280×760**, în `output/playwright/`: introducere la aproximativ 1 s, 2,5 s și 4 s; pagina întreagă; continuarea prin scroll.
- Monograma rămâne întreagă, fără scroll lateral. Imaginile colțurilor nu se suprapun pe verticală la dimensiunile testate.
- Fonturile originale Waterfall și cele patru variante Lato sunt încorporate în WOFF2. Toate cele cinci fișiere conțin caracterele românești, inclusiv U+0218–U+021B.
- Imaginile din colțuri sunt WebP cu transparență.
- Animațiile textului, săgeții, picăturilor și petelor de acuarelă au fost verificate prin schimbarea efectivă a opacității/transformării în timp.
- Scroll cu mouse și tastatură, revenire la introducere și formular funcțional.
- Variante RSVP: **Da singur**, **Da cu însoțitor și doi copii**, meniuri vegetariene și cazare, **Nu**. Validări, limite, păstrarea datelor, mesajul WhatsApp și copierea cu/fără permisiune pentru clipboard.
- Calendar ICS cu data și ora UTC corespunzătoare României vara și alarme cu 7 zile și 3 ore înainte.
- `release/invitatie.html` funcționează deschis prin `file://`, cu imagini și fonturi încorporate, inclusiv formularul.
- Supabase + Resend: teste PostgreSQL locale (PGlite) pentru migrare, RLS, salvare, actualizare protejată și notificări; test browser cu 1.003 răspunsuri și API-uri simulate.
- QR PNG **936×936**, **#94601f pe alb**, corecție **M**, margine de **3 module**, decodat automat și comparat cu linkul final.

## Adaptări confirmate în conversație

Introducerea folosește **săgeată și scroll natural**, nu mână și click. Animațiile
introducerii rămân active și când sistemul solicită mișcare redusă, conform
cererilor ulterioare de activare a textului, săgeții și fundalului.

## Ce necesită încă instalare / verificare reală

- Supabase este configurat în proiectul `rdjhlpzehcesupotygtl`: migrare aplicată, funcție publicată și conturile mirilor create. Salvarea reală și citirea autorizată de către ambii miri au fost verificate; citirea anonimă este refuzată.
- Resend funcționează în **modul de test**, cu expeditor `onboarding@resend.dev` și destinatar exclusiv `valentinnegoiescu@gmail.com`. O notificare de probă a fost acceptată de Resend. Trimiterea către ambii miri necesită un domeniu verificat și dezactivarea modului de test.
- Exportul `.xlsx` a fost deschis independent cu openpyxl. Detaliile de activare sunt în `supabase/STATUS.md` și `supabase/INSTALARE.md`.
- Nu am verificat pe un iPhone fizic / Safari și nu am testat livrarea efectivă a notificărilor Apple Calendar, Google Calendar sau Outlook. Capturile responsive sunt realizate în Chromium.
- Fotografiile din copilărie ale mirilor sunt configurate în `PHOTOS`, cu portrete decupate pe transparență, fundaluri pastelate circulare și estompare la bază. Verificate pe mobil și desktop, inclusiv în exportul HTML autonom.

Nu a fost necesară verificarea meniului Share al unui artifact: publicarea este
realizată prin Sites, care a confirmat succesul și accesul public. Exportul HTML
autonom este livrat suplimentar.

Versiunea Supabase + Resend are verificări locale și verificări reale ale backendului. Publicarea frontendului se verifică separat prin starea deploymentului Sites.
