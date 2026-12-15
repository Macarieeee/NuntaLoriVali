# Starea integrării

Proiect Supabase: `rdjhlpzehcesupotygtl` (Site Nunta).

- Migrarea `202612150001_rsvp.sql` este aplicată.
- Funcția `rsvp` este publicată, iar formularul salvează în baza de date.
- Conturile Loredanei și lui Valentin sunt create și autorizate în `wedding_admins`.
- Verificare reală: înscriere de probă salvată, acces anonim refuzat, citire reușită pentru ambii miri și notificare acceptată de Resend.
- Parolele inițiale sunt păstrate numai local în `output/admin-access.txt`, exclus din publicare și Git.
- Resend este configurat în modul de test: `EMAIL_TEST_MODE=true`, expeditor `onboarding@resend.dev`, destinatar exclusiv `valentinnegoiescu@gmail.com`. Cheia API există numai în secretele serverului și în fișierul local ignorat `supabase/.env`.
- Contul Resend nu are un domeniu verificat. Pentru notificări către ambii miri, verifică un domeniu, schimbă `EMAIL_FROM` și setează `EMAIL_TEST_MODE=false`.

La modificări ale backendului, folosește ținta explicită:

```sh
npx supabase db push --remote=rdjhlpzehcesupotygtl
npx supabase functions deploy rsvp --remote=rdjhlpzehcesupotygtl --use-api
```

Nu relua crearea utilizatorilor și nu reseta parolele existente în timpul unei republicări.
