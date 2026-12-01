# Portici

**Libri in prestito tra lettori di Torino.** La libreria privata diventa un bene comune, e i libri passano di mano sotto i portici.

Progetto scolastico. Consegna dell'MVP: 8 dicembre 2026.

## Cosa fa (MVP)

- Iscrizione con verifica dell'email (dai 14 anni), profilo con nickname e quartiere.
- Libreria personale: aggiunta dei libri con ISBN (Open Library, Google Books) o a mano; visibilità e scopo (prestare o solo elenco) per ogni libro.
- **Esplora**: ricerca dei libri prestabili per titolo, autore e quartiere.
- Prestiti: richiesta, accettazione con proposta di luogo pubblico e data, consegna (30 giorni), restituzione. Avvisi via email e in app.
- Stati di lettura (Da leggere, In corso, In pausa, Letto, Abbandonato) e recensioni con mezze stelle e spoiler nascosti.
- Dashboard admin, eliminazione dell'account, PWA installabile, tema chiaro e scuro.

## Documenti

- [Configurazione passo per passo](docs/configurazione.md) (Vercel, Supabase, Gmail)
- [Decisioni del progetto](docs/decisioni.md)
- Schema del database: [`supabase/migrations/0001_schema_mvp.sql`](supabase/migrations/0001_schema_mvp.sql)

## Sviluppo in locale

```bash
npm install
cp .env.example .env.local   # e compila i valori
npm run dev
```

Senza le chiavi di Supabase il sito parte in modalità anteprima.
