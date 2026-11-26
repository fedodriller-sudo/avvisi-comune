# Avvisi Comune

PWA leggera per **manifesti**, **chiusure strade**, lavori e ordinanze del tuo comune. I dati vivono in `data/avvisi.json` nel repository: li aggiorni con commit (o pull request) e l’app su **GitHub Pages** li mostra a tutti.

## Cosa fa

- Elenco avvisi con filtri per tipo
- Evidenzia chiusure strade ancora attive e quelle in arrivo
- Installabile su telefono (Aggiungi a Home)
- Nessun backend: solo file statici + JSON

## Sviluppo in locale

```bash
python3 avvisi-comune/serve.py
```

Apri `http://localhost:8090` (o la porta indicata in console).

## Aggiungere un avviso

Modifica `data/avvisi.json` e aggiungi un oggetto in `avvisi`:

| Campo | Obbligatorio | Note |
|-------|--------------|------|
| `id` | sì | Univoco, es. `2026-004` |
| `tipo` | sì | `manifesto`, `chiusura_strada`, `lavori`, `ordinanza`, `evento`, `altro` |
| `titolo` | sì | Titolo breve |
| `descrizione` | no | Testo lungo |
| `luogo` | no | Via, quartiere |
| `inizio` / `fine` | no | ISO `YYYY-MM-DD` |
| `fonte` | no | Es. «Comune», «Provincia» |
| `link` | no | URL PDF o pagina istituzionale |
| `priorita` | no | `alta`, `normale`, `bassa` |

Aggiorna anche `meta.aggiornato` con la data del giorno.

## Pubblicare su GitHub Pages

Questa cartella è un **repository a sé** (consigliato).

1. Push su `main` → il workflow `.github/workflows/pages.yml` pubblica il sito.
2. Su GitHub: **Settings → Pages → Build and deployment → GitHub Actions** (solo la prima volta).
3. L’URL sarà `https://<utente>.github.io/<nome-repo>/`.

### Collegare GitHub (se non l’hai già fatto)

```bash
cd avvisi-comune
gh auth login
gh repo create avvisi-comune --public --source=. --remote=origin --push
```

Senza `gh`: crea il repo vuoto su github.com, poi:

```bash
git remote add origin git@github.com:TUO_UTENTE/avvisi-comune.git
git push -u origin main
```

## Aggiornamento automatico

1. **GitHub Actions** — il workflow `sync-avvisi.yml` gira **ogni giorno** (e su richiesta da *Actions → Sync avvisi → Run workflow*).
2. Legge gli **RSS** in `data/sources.json`, classifica titoli (chiusure, manifesti, …) e aggiorna `data/avvisi.json`.
3. Se il file cambia, fa **commit + push** → parte il deploy Pages e il sito si aggiorna.

### Attivare le fonti del tuo comune

Modifica `data/sources.json`:

```json
{
  "comune": "Nome del tuo comune",
  "feeds": [
    {
      "id": "albo-comune",
      "enabled": true,
      "url": "URL_RSS_ALBO_PRETORIO",
      "fonte": "Albo pretorio"
    }
  ]
}
```

Cerca sul sito del comune **RSS**, **albo pretorio**, **avvisi** o **ufficio stampa**. Aggiungi più `feeds` se ne trovi (viabilità, provincia, ANAS).

Gli avvisi inseriti **a mano** in `avvisi.json` (senza `origine: "feed"`) non vengono cancellati dalla sync.

Prova in locale:

```bash
python3 scripts/sync_avvisi.py
```

### Sul telefono

L’app ricarica i dati quando la riapri e ogni ~15 minuti se resta aperta (pulsante ↻ per aggiornare subito).

## Prossimi passi (idee)

- Mappa con coordinate per ogni chiusura
- Notifiche push (richiede opt-in)