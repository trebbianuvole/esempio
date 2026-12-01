# Decisioni del progetto (dicembre 2026)

Decisioni prese per l'MVP da consegnare l'8 dicembre 2026, a partire dalle specifiche iniziali.

## Nome e identità

- Nome: **Portici**. Il logo sono tre archi di portico.
- Palette ispirata ai caffè storici: crema, espresso, bordeaux e ottone. Tema chiaro e scuro.

## Ambito dell'MVP

Ordine di priorità: registrazione e profilo → catalogo → prestiti → stati di lettura → recensioni → PWA e tema. Se manca tempo, gli ultimi punti passano alla Fase 2.

Inclusi in più rispetto alla tabella iniziale:
- **eliminazione dell'account** (privacy, utenti dai 14 anni);
- **mini dashboard admin** (utenti, libri, prestiti attivi, prestiti conclusi).

Rimandati alla Fase 2: evidenza dei prestiti scaduti con solleciti, rinnovo, promemoria automatici.

## Scelte di dettaglio

| Tema | Decisione |
|---|---|
| Età | Data di nascita dichiarata, blocco sotto i 14 anni. La data **non** viene salvata, solo «14+». |
| Quartiere | Elenco fisso dei quartieri di Torino per circoscrizione, più «Fuori Torino». |
| Visibilità dei libri | Nell'MVP solo «Solo io» e «Tutti». Il database è pronto per «Chi mi segue» e «Gruppo». |
| Accordo sul luogo | Chi presta propone luogo (da un elenco di luoghi pubblici di Torino) e data; l'altra persona conferma o propone altro. Nessun contatto personale condiviso. |
| Avvisi | Email per gli eventi chiave del prestito + contatore delle novità nell'app. |
| Scoperta dei libri | Pagina **Esplora** con ricerca per titolo o autore e filtro per quartiere. |
| Dati ISBN | Open Library → Google Books → inserimento manuale. OPAC SBN da provare in un tempo limitato. |
| Email | Gmail dedicato con password per le app (gratis, circa 500 al giorno). |

## Tecnologia

- **Next.js 15** (App Router) su **Vercel**, piano gratuito.
- **Supabase** (Postgres + autenticazione), piano gratuito. Le regole di accesso stanno nel database (Row Level Security): ogni utente vede solo ciò che può vedere, anche se qualcuno prova a usare il database direttamente.
- I cambi di stato dei prestiti passano da una funzione del database (`loan_action`) che controlla chi può fare cosa e in quale ordine.
- PWA: manifest, icone e service worker con pagina offline.

## Flusso del prestito nell'MVP

```
richiesta → accettata (proposta luogo e data) → incontro confermato → in prestito (30 giorni) → restituito
                  ↘ rifiutata / annullata
```

Il proprietario segna la consegna e conferma la restituzione; il lettore può segnalare di aver restituito.
