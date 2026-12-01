# Configurazione di Portici

Guida passo per passo per mettere online Portici con soli servizi gratuiti.
Tempo stimato: 30-40 minuti.

Le variabili da inserire su Vercel sono elencate anche in `.env.example`.

---

## 1. Vercel: pubblicare il sito (anteprima)

1. Vai su <https://vercel.com/new> e accedi con GitHub.
2. Scegli il repository `esempio` e premi **Import**. Vercel riconosce da solo che è un progetto Next.js: non cambiare niente.
3. Premi **Deploy**.

Senza il database il sito funziona in **modalità anteprima**: si vedono la home, il regolamento e la privacy, con un avviso che il database non è ancora collegato.

> Ogni modifica caricata su GitHub crea una nuova anteprima con un suo indirizzo (lo trovi nella scheda *Deployments* di Vercel).

## 2. Supabase: creare il database

1. Vai su <https://supabase.com>, premi **Start your project** e accedi con GitHub (gratis, senza carta di credito).
2. **New project**:
   - Name: `portici`
   - Database password: generane una e conservala
   - Region: **Central EU (Frankfurt)** (la più vicina a Torino)
3. Quando il progetto è pronto, apri **SQL Editor**, premi **New query**, incolla tutto il contenuto di `supabase/migrations/0001_schema_mvp.sql` e premi **Run**. Deve comparire *Success*.

### Impostazioni di accesso (Authentication)

In **Authentication → URL Configuration**:

- **Site URL**: l'indirizzo del sito su Vercel, per esempio `https://portici.vercel.app`
- **Redirect URLs**: aggiungi `https://portici.vercel.app/**` e, per le anteprime, `https://*-TUOACCOUNT.vercel.app/**`

In **Authentication → Emails → Templates → Confirm signup**, sostituisci il link con questo (così la conferma funziona anche se l'email si apre su un altro dispositivo):

```html
<h2>Benvenuto su Portici!</h2>
<p>Conferma il tuo indirizzo email per iniziare a prestare e prendere in prestito libri a Torino.</p>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email">Conferma la mia email</a></p>
```

E in **Reset password**:

```html
<h2>Cambia la password</h2>
<p><a href="{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/profilo/password">Scegli una nuova password</a></p>
```

### Le chiavi

In **Project Settings → API** (o *API Keys*) trovi:

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **anon / public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **service_role key** → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ è segreta: va **solo** su Vercel, mai nel codice o in chat.

## 3. Gmail dedicato: le email

Il servizio email incluso in Supabase invia pochissimi messaggi l'ora. Usiamo un Gmail dedicato (circa 500 email al giorno, gratis).

1. Crea un account Gmail nuovo, per esempio `portici.torino@gmail.com`.
2. Attiva la **verifica in due passaggi**: <https://myaccount.google.com/security>.
3. Crea una **password per le app**: <https://myaccount.google.com/apppasswords>. Nome: `Portici`. Copia le 16 lettere (senza spazi).

### Email di verifica dell'iscrizione (in Supabase)

In Supabase: **Authentication → Emails → SMTP Settings** → **Enable custom SMTP**:

| Campo | Valore |
|---|---|
| Sender email | `portici.torino@gmail.com` |
| Sender name | `Portici` |
| Host | `smtp.gmail.com` |
| Port | `465` |
| Username | `portici.torino@gmail.com` |
| Password | la password per le app |

Poi in **Authentication → Rate Limits** alza *Rate limit for sending emails* (per esempio a 100 l'ora).

### Email dei prestiti (dal sito)

Su Vercel servono `GMAIL_USER` e `GMAIL_APP_PASSWORD` (vedi sotto).

## 4. Collegare tutto su Vercel

Nel progetto Vercel: **Settings → Environment Variables**. Aggiungi, per *Production* e *Preview*:

| Nome | Valore |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL di Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | service_role key (segreta) |
| `NEXT_PUBLIC_SITE_URL` | `https://portici.vercel.app` (il tuo indirizzo) |
| `GMAIL_USER` | `portici.torino@gmail.com` |
| `GMAIL_APP_PASSWORD` | la password per le app |
| `GOOGLE_BOOKS_API_KEY` | facoltativa, vedi sotto |

Poi in **Deployments** apri l'ultimo e premi **Redeploy**: le variabili valgono solo per i nuovi deploy.

### Chiave Google Books (facoltativa ma consigliata)

Senza chiave, Google Books a volte risponde «quota esaurita». Una chiave è gratuita:
<https://console.cloud.google.com/apis/library/books.googleapis.com> → crea un progetto → **Enable** → **Credentials → Create credentials → API key**.

## 5. Diventare admin

1. Iscriviti al sito con il tuo account.
2. In Supabase, **SQL Editor**, esegui (con il tuo nickname):

```sql
update public.profiles set is_admin = true where nickname = 'IL_TUO_NICKNAME';
```

Nel menu comparirà la voce **Admin**.

## 6. Prova finale

- [ ] Iscrizione con un'email vera → arriva l'email di conferma → il link apre l'app.
- [ ] Iscrizione con una data di nascita sotto i 14 anni → bloccata.
- [ ] Aggiunta di un libro con ISBN (es. `9788806219352`) e di uno a mano.
- [ ] Con un secondo account: richiesta di prestito → arriva l'email al proprietario.
- [ ] Accetta, conferma il luogo, consegna, restituzione.
- [ ] Recensione con mezze stelle, stato di lettura.
- [ ] Sul telefono: menu del browser → *Aggiungi a schermata Home*.
