# Spese

Web app personale per registrare le spese, pensata per iPhone (aggiunta alla schermata Home).
I dati restano nel telefono: questo repository contiene solo il codice dell'app.

Versione attuale: 1.8

## Come funziona

- **Registrazione**: si scrive o si detta una frase ("caffè 1,50 contanti") e l'app riconosce importo, categoria e conto.
- **Voce**: il comando rapido "Spese" (app Comandi) detta la frase, chiede conferma con Registra o Annulla, la salva in `spese.txt` e la invia alla casella ntfy.
- **Casella voci**: all'apertura l'app scarica da `https://ntfy.sh/<indirizzo>` le voci nuove. Le voci non si duplicano. Il nome dell'indirizzo è casuale e va tenuto privato.
- **Rete di sicurezza**: ntfy conserva i messaggi circa 12 ore. Se passano più di 10 ore dall'ultima sincronizzazione l'app avvisa e si può importare `spese.txt`.
- **Conti**: Portafoglio (contanti), Conto corrente, Revolut, PayPal, Investimenti, Fondi, Fondo pensione. I prelievi sono trasferimenti verso il Portafoglio.
- **Ricorrenti** (si gestiscono dal movimento, o da Movimenti se non ne hanno ancora uno): spese, entrate e trasferimenti tra conti (per esempio dal conto corrente al fondo pensione), ogni settimana, mese o anno. Si creano anche da Nuovo movimento (campo "Si ripete"), a voce o per iscritto: "affitto 600 ogni 5 del mese dal conto corrente", "ogni mese 100 dal conto corrente al fondo pensione". Alla scadenza vengono registrate alla prima apertura dell'app, con la data giusta.
- **Configurazione guidata** al primo avvio: saldi, comando vocale, riepilogo serale.
- **Numeri vivi**: quando un totale cambia scorre fino al nuovo valore, in verde o in rosso, con la differenza accanto.
- **Tema**: automatico, chiaro o scuro, in Altro.

## File

- `index.html`, `app.js`: interfaccia e logica
- `parser.js`: riconoscimento delle frasi
- `defaults.js`: conti e categorie iniziali
- `sw.js`, `manifest.webmanifest`: uso offline e installazione sulla Home

## Aggiornamenti

La web app si aggiorna da sola all'apertura. Se resta aperta una versione vecchia, sulla scheda Altro compare una notifica con il pulsante per aggiornare. Il numero di versione si vede in fondo ad Altro.
