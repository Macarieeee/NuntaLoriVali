# Activare Supabase + Resend

Aplicația folosește exclusiv Supabase pentru răspunsuri și autentificare, respectiv Resend pentru e-mailuri. Dashboardul este la `/admin` pe același site. Nu sunt necesare conturi pentru invitați.

## 1. Creează conturile

1. Creează un cont pe [Supabase](https://supabase.com/dashboard), apoi un proiect nou. Păstrează parola bazei de date în managerul tău de parole. Alege o regiune europeană.
2. În proiect, copiază **Project URL** și **Publishable key** din dialogul Connect / API Keys. Aceste două valori pot fi folosite în frontend. Cheia `service_role` sau cheia secretă nu se introduc niciodată în variabile `VITE_`.
3. Creează un cont pe [Resend](https://resend.com), adaugă un domeniu pe care îl deții și configurează în DNS înregistrările afișate de Resend. Așteaptă verificarea domeniului. Adresa de expeditor poate fi, de exemplu, `invitatii@domeniul-tau.ro`; destinatarii pot rămâne Gmail. [Documentația domeniilor verificate](https://resend.com/docs/dashboard/domains/introduction).
4. Creează o cheie API Resend cu drept de trimitere. Se setează numai în secretele funcției Supabase, nu în codul site-ului sau în conversație.

## 2. Baza de date și funcția server

Din folderul proiectului, cu Node.js instalat:

```sh
npx supabase login
npx supabase link --project-ref ID_PROIECT
npx supabase db push --remote
```

`ID_PROIECT` este identificatorul din adresa `https://ID_PROIECT.supabase.co`.
Migrarea `migrations/202612150001_rsvp.sql` creează tabelul înscrierilor, lista mirilor autorizați, politicile RLS, protecția modificărilor și evidența e-mailurilor.
Folosește `db push` o singură dată pentru această migrare; CLI urmărește ce a fost aplicat. Nu copia migrarea și în SQL Editor dacă ai aplicat-o deja prin CLI.

În **Edge Functions → Secrets**, adaugă valorile descrise în `.env.example` din acest folder:

| Secret | Valoare |
| --- | --- |
| `RESEND_API_KEY` | Cheia API secretă de la Resend |
| `RESEND_FROM` | `Loredana & Valentin <invitatii@domeniul-verificat.ro>` |
| `NOTIFICATION_EMAILS` | `valentinnegoiescu@gmail.com,loredana.mihu94@gmail.com` |
| `SITE_URL` | Adresa publică a invitației, fără slash final |
| `ALLOWED_ORIGINS` | Originile exacte permise, separate prin virgulă; de exemplu `https://site.ro,http://localhost:5173` |
| `RSVP_RATE_LIMIT_SALT` | Un șir aleatoriu de minimum 32 caractere, păstrat secret |

Poți genera local valoarea pentru salt cu `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Nu utiliza o parolă a mirilor.

Supabase injectează automat `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` în Edge Functions. Nu le copia în frontend. Dacă preferi configurarea prin CLI, copiază `supabase/.env.example` în `supabase/.env`, completează-l local, apoi rulează:

```sh
npx supabase secrets set --env-file supabase/.env
npx supabase functions deploy rsvp
```

Fișierul `.env` este exclus din Git. `verify_jwt = false` este intenționat în `config.toml`: invitații nu au cont, iar funcția validează formularul. Acțiunea de retrimitere verifică separat JWT-ul și calitatea de administrator. Nu expune cheia de serviciu. [Publicarea funcțiilor](https://supabase.com/docs/guides/functions/deploy), [secretele serverului](https://supabase.com/docs/guides/functions/secrets).

## 3. Conturile mirilor

### Test fără domeniu propriu

Pentru testare cu domeniul Resend, setează `EMAIL_TEST_MODE=true`,
`EMAIL_FROM=onboarding@resend.dev` și `EMAIL_TO` la adresa exactă a contului Resend.
Notificările merg exclusiv la această adresă, chiar dacă `NOTIFICATION_EMAILS`
conține ambii miri. Un `EMAIL_TO` lipsă oprește trimiterea, fără să piardă înscrierea.
Pentru trimitere către ambii miri, verifică un domeniu, setează `EMAIL_TEST_MODE=false`
și înlocuiește `EMAIL_FROM` cu expeditorul verificat. `EMAIL_FROM` are prioritate
față de `RESEND_FROM`. [Restricția domeniului de test](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).

### Accesul mirilor

1. În **Authentication → Users**, creează manual câte un utilizator pentru Loredana și Valentin, cu e-mail și parolă. Confirmă e-mailurile la creare, dacă opțiunea este disponibilă. Nu activa înregistrarea publică; formularul invitaților nu are nevoie de ea.
2. Copiază UUID-urile celor doi utilizatori. În SQL Editor rulează, înlocuind cele două valori:

```sql
insert into public.wedding_admins (user_id)
values ('UUID_LOREDANA'::uuid), ('UUID_VALENTIN'::uuid)
on conflict do nothing;
```

3. Conectarea folosește e-mail și parolă la `/admin`. Un utilizator fără rând în `wedding_admins` nu poate citi înscrierile, chiar dacă se autentifică. Ștergerea rândului retrage accesul la citirile viitoare.
4. Pentru e-mailurile de autentificare trimise de Supabase (invitații sau resetări inițiate din administrarea contului), configurează **Custom SMTP** cu Resend: host `smtp.resend.com`, port `465`, utilizator `resend`, parola = cheia API Resend, expeditor = adresa verificată. [Setări Resend SMTP](https://resend.com/docs/send-with-smtp), [SMTP în Supabase](https://supabase.com/docs/guides/auth/auth-smtp). Interfața implementată oferă conectare și deconectare; administrarea/resetarea parolelor se face de proprietarul proiectului.

## 4. Conectează și publică site-ul

Copiază `.env.example` din rădăcina proiectului în `.env.local` și completează:

```dotenv
VITE_SUPABASE_URL=https://ID_PROIECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=CHEIA_PUBLICABILA
```

Repornește serverul local după schimbarea variabilelor. Pentru producție, setează aceleași două variabile în mediul de build al găzduirii și rulează:

```sh
npm run build
```

Publică folderul `dist`. Buildul include `admin/index.html`, astfel încât `/admin/` să funcționeze pe găzduire statică. Configurează `/admin` să servească acel fișier sau să redirecționeze către `/admin/`. Pentru găzduiri cu fișiere `_redirects`, regulile sunt deja generate. Linkul recomandat este **adresa-site-ului/admin**. Dacă invitația existentă este găzduită prin Sites, codul și variabilele trebuie republicate acolo; buildul local nu actualizează automat site-ul public.

`npm run export:html` generează suplimentar `release/invitatie.html`. Dashboardul din export se accesează cu `#/admin`. Pentru salvarea online, servește exportul prin HTTPS/localhost și adaugă originea în `ALLOWED_ORIGINS`; `file://` nu este o origine acceptată. Fără configurație, formularul păstrează alternativa WhatsApp/copiere, iar dashboardul afișează că nu este activat.

## Comportament

- O înscriere este salvată înainte de apelarea Resend. Invitatul vede confirmarea numai după salvarea efectivă; o eroare de e-mail nu anulează înscrierea.
- E-mailul către miri conține răspunsul complet, un Excel cu înscrierea respectivă și linkul dashboardului. Exportul tuturor înscrierilor se face din dashboard.
- Starea „Acceptat de Resend” confirmă acceptarea de către furnizor, nu livrarea în Inbox. Livrarea efectivă și eventualele bounce-uri se verifică în Resend.
- E-mailurile nereușite se pot reîncerca manual din detaliile răspunsului. Nu există cron de retrimitere automată. Prima încercare efectivă are o fereastră de reîncercare de 23 de ore, sub limita de 24 de ore a cheilor de idempotență Resend. După aceea verifică istoricul Resend înainte de o retrimitere manuală. [Idempotency keys](https://resend.com/docs/dashboard/emails/idempotency-keys).
- Reîncercarea aceleiași cereri nu creează o înscriere și un e-mail nou. Modificările din aceeași filă folosesc un token aleatoriu păstrat în `sessionStorage`. Numele și telefonul nu permit modificarea înscrierii altcuiva. Alt dispozitiv, altă filă fără token sau ștergerea stocării pot crea un răspuns separat.
- Filtrele și totalurile operează asupra tuturor datelor încărcate, iar exportul folosește exact instantaneul vizibil. Butonul Actualizează recitește lista. Citirea se face în loturi și nu este un snapshot tranzacțional dacă invitații modifică date simultan.
- Datele din tabel sunt protejate de RLS. Scrierile anonime directe și citirile anonime nu sunt permise; numai funcția server poate salva răspunsuri. Câmpurile de text sunt escapate în e-mail și scrise explicit ca text în Excel.
- Endpointul are un câmp capcană anti-bot, limită de 20 KB și limitare în baza de date (30 cereri/oră pentru adresa furnizată de proxy, 1.000/oră global). IP-ul este păstrat numai sub formă de hash cu salt. Limitarea depinde de antetul furnizat de infrastructura Supabase; nu înlocuiește un serviciu CAPTCHA.

## Verificare după activare

1. Trimite un răspuns de probă din site. Verifică înscrierea în dashboard și e-mailul la ambii miri, inclusiv Spam.
2. Modifică răspunsul din aceeași filă; verifică actualizarea aceleiași înscrieri.
3. Verifică „Nu participă”, copii, meniuri vegetariene și cazare. Filtrează și deschide ambele exporturi în Excel.
4. Într-o fereastră privată, `/admin` trebuie să ceară autentificare. Un cont fără rol de mire nu trebuie să vadă invitații.
5. Șterge înscrierile de probă din Supabase Table Editor înainte de folosirea reală.

Validarea locală folosește PostgreSQL prin PGlite și API-uri Resend simulate. Conturile reale, DNS-ul domeniului, livrarea mesajelor și publicarea finală trebuie verificate după ce creezi conturile.
