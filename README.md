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

## Prossimi passi (idee)

- Scraper o Action che importa RSS / albo pretorio del comune
- Mappa con coordinate per ogni chiusura
- Notifiche push (richiede HTTPS + service worker + opt-in)