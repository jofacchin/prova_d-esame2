// ============================================================
// FORM PER CREARE O MODIFICARE UN'ASSEGNAZIONE
// Lo usa PaginaReferente: compare quando si clicca "Nuova assegnazione"
// oppure "Modifica" su una riga della tabella.
// È nato da FormNuovaRichiesta.jsx: stessa struttura, campi diversi.
//
// Riceve tre "props":
//   assegnazione     → null per una NUOVA assegnazione; per una MODIFICA
//                      è la riga cliccata, e serve a riempire i campi
//   onSalvata(dati)  → la chiamiamo quando il backend ha salvato:
//                      la pagina aggiorna la tabella
//   onAnnulla()      → la chiamiamo quando si clicca "Annulla":
//                      la pagina nasconde il form
// ============================================================


// ============================================================
// PASSO 1 – GLI IMPORT
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"   // per tornare al login se il token è scaduto
import { Send, X } from "lucide-react"            // icone di "Invia" e "Annulla"
import Bottoni from "./Bottoni"


// ============================================================
// PASSO 2 – GLI STILI DEL FORM
// Stesso effetto vetro dei contatori e della tabella.
// ============================================================
const styles = {
  // Il riquadro di vetro che contiene il form.
  // I campi stanno uno sotto l'altro, distanziati di 16px.
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    padding: "20px 24px",
    borderRadius: "16px",
    background: "rgba(255, 255, 255, 0.35)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.5)",
  },

  titolo: {
    margin: 0,
  },

  // L'etichetta (es. "Dipendente") sta sopra al campo, come nel Login.
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
  },

  // Il campo vero e proprio (select, input).
  // Il testo della pagina è bianco: qui lo rimettiamo scuro,
  // altrimenti sullo sfondo chiaro del campo non si leggerebbe.
  campo: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "none",
    background: "rgba(255, 255, 255, 0.8)",
    color: "#1f2937",
    fontSize: "16px",
    fontFamily: "inherit",
  },

  // I due bottoni in fondo, allineati a destra.
  rigaBottoni: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
  },

  errore: {
    margin: 0,
    padding: "12px 16px",
    borderRadius: "8px",
    background: "#ef968e",
    border: "1px solid #B91C1C",
  },
}


// ---- FUNZIONE DI AIUTO: LA DATA DI OGGI IN FORMATO "AAAA-MM-GG" ----
// Serve per la data minima della scadenza in una NUOVA assegnazione: la
// traccia dice che la scadenza non può essere prima della data di
// assegnazione, cioè oggi.
// getMonth() parte da 0 (gennaio = 0), per questo c'è + 1.
// padStart(2, "0") aggiunge lo zero davanti: 3 → "03".
function dataDiOggi() {
  const adesso = new Date()
  const anno = adesso.getFullYear()
  const mese = String(adesso.getMonth() + 1).padStart(2, "0")
  const giorno = String(adesso.getDate()).padStart(2, "0")
  return `${anno}-${mese}-${giorno}`
}


function FormAssegnazione({ assegnazione = null, onSalvata, onAnnulla }) {

  // true se stiamo modificando una riga, false se ne creiamo una nuova.
  // Da qui dipendono titolo, valori iniziali, data minima e fetch.
  const inModifica = assegnazione !== null

  // ============================================================
  // PASSO 3 – LO STATO
  // Un pezzo di stato per ogni campo del form ("campi controllati",
  // come email e password nel Login).
  // Per una nuova assegnazione partono da "". Per una modifica partono
  // dai valori della riga: assegnazione.dipendente.id, ecc.
  // String(...) perché il value di una <select> è sempre testo.
  // ============================================================
  const [utenteId, setUtenteId] = useState(inModifica ? String(assegnazione.dipendente.id) : "")
  const [corsoId, setCorsoId] = useState(inModifica ? String(assegnazione.corso.id) : "")
  const [dataScadenza, setDataScadenza] = useState(inModifica ? assegnazione.dataScadenza : "")

  // Le due tendine: partono da [] perché facciamo .map
  const [dipendenti, setDipendenti] = useState([])
  const [corsi, setCorsi] = useState([])

  const [errore, setErrore] = useState("")         // "" = nessun errore
  const [invioInCorso, setInvioInCorso] = useState(false)  // evita il doppio click su "Invia"
  const navigate = useNavigate()

  // La scadenza non può essere prima della data di assegnazione:
  // per una nuova è oggi, per una modifica è quella già salvata.
  const dataMinima = inModifica ? assegnazione.dataAssegnazione : dataDiOggi()

  // In una modifica il corso già assegnato può essere stato disattivato
  // nel frattempo: allora non è nella tendina dei corsi attivi, ma il
  // backend permette di lasciarlo. Lo aggiungiamo noi come opzione.
  // some(...) dice se ALMENO UN elemento dell'array rispetta la condizione.
  const corsoAttualeMancante =
    inModifica && !corsi.some((c) => c.id === assegnazione.corso.id)


  // ============================================================
  // PASSO 4 – CARICARE LE DUE TENDINE QUANDO IL FORM SI APRE
  // Qui le fetch sono DUE, una dopo l'altra:
  //   GET /api/utenti/dipendenti   → [{ id, nome, cognome, email, ruolo }, ...]
  //   GET /api/corsi?attivo=true   → solo i corsi attivi: la traccia dice
  //                                  che un corso disattivato non si può
  //                                  usare per nuove assegnazioni.
  // Tutte e due sono solo per i referenti (il backend lo controlla).
  // ============================================================
  useEffect(() => {

    async function caricaTendine() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const rispostaDipendenti = await fetch("/api/utenti/dipendenti", {
          headers: { Authorization: `Bearer ${token}` },
        })
        const rispostaCorsi = await fetch("/api/corsi?attivo=true", {
          headers: { Authorization: `Bearer ${token}` },
        })

        // Se una delle due dice 401 il token è scaduto: di nuovo al login.
        if (rispostaDipendenti.status === 401 || rispostaCorsi.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }

        if (!rispostaDipendenti.ok || !rispostaCorsi.ok) {
          setErrore("Impossibile caricare dipendenti e corsi")
          return
        }

        setDipendenti(await rispostaDipendenti.json())
        setCorsi(await rispostaCorsi.json())
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaTendine()
  }, [])


  // ============================================================
  // PASSO 5 – L'INVIO DEL FORM
  // Nuova:    POST /api/assegnazioni-corsi       con { corsoId, utenteId, dataScadenza }
  // Modifica: PUT  /api/assegnazioni-corsi/:id   con gli stessi tre campi
  // ============================================================
  async function gestisciInvio(e) {
    // Senza questa riga il browser ricaricherebbe la pagina
    // (è il comportamento normale di un <form>).
    e.preventDefault()

    // Se una richiesta è già partita, ignoriamo il secondo click
    // (altrimenti si creerebbero due assegnazioni uguali).
    if (invioInCorso) return

    // ---- Controlli veloci nel browser ----
    // Servono solo a dare subito un messaggio chiaro: i controlli
    // che contano davvero li rifà comunque il backend.
    if (!utenteId || !corsoId || !dataScadenza) {
      setErrore("Compila tutti i campi")
      return
    }
    // Le date sono testi "AAAA-MM-GG": confrontarle come stringhe
    // funziona, perché l'ordine alfabetico coincide con quello delle date.
    if (dataScadenza < dataMinima) {
      setErrore("La scadenza non può essere prima della data di assegnazione")
      return
    }

    setErrore("")
    setInvioInCorso(true)

    const token = localStorage.getItem("token")

    try {
      // ---- La fetch ----
      // Come in FormNuovaRichiesta: method, Content-Type e body.
      // Cambiano solo indirizzo e metodo: con l'operatore ternario
      // (condizione ? se vero : se falso) scegliamo quelli giusti.
      //
      // ATTENZIONE: il value di una <select> è sempre una stringa ("3"),
      // ma il backend vuole numeri interi (3). Number("3") → 3.
      // Senza, il backend risponde 400.
      const indirizzo = inModifica
        ? `/api/assegnazioni-corsi/${assegnazione.id}`
        : "/api/assegnazioni-corsi"

      const risposta = await fetch(indirizzo, {
        method: inModifica ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          corsoId: Number(corsoId),
          utenteId: Number(utenteId),
          dataScadenza,                       // "2027-01-31" (l'input date dà già questo formato)
        }),
      })

      // Token scaduto o non valido → di nuovo al login.
      if (risposta.status === 401) {
        localStorage.removeItem("token")
        navigate("/")
        return
      }

      const dati = await risposta.json()

      // 400 (dati non validi), 403 (non sei un referente),
      // 409 (in una modifica: nel frattempo è stata completata o annullata), ...
      // Il backend manda { errore: "messaggio" }: lo mostriamo così com'è.
      if (!risposta.ok) {
        setErrore(dati.errore ?? "Impossibile salvare l'assegnazione")
        return
      }

      // 201 (nuova) o 200 (modifica): "dati" è l'assegnazione salvata,
      // già completa (id, stato, corso, categoria, dipendente, ...).
      // La passiamo alla pagina, che aggiorna la tabella e chiude il form.
      onSalvata(dati)
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    } finally {
      // finally viene eseguito SEMPRE, sia dopo il try che dopo il catch:
      // il bottone "Invia" torna cliccabile in ogni caso.
      setInvioInCorso(false)
    }
  }


  // ============================================================
  // PASSO 6 – IL RETURN
  // Ogni campo ha value={stato} e onChange={(e) => setStato(e.target.value)}:
  // quello che scegli finisce nello stato, e lo stato decide cosa si vede.
  // ============================================================
  return (
    <form style={styles.form} onSubmit={gestisciInvio}>

      <h2 style={styles.titolo}>
        {inModifica ? "Modifica assegnazione" : "Nuova assegnazione"}
      </h2>

      {/* ---- IL DIPENDENTE ----
          La prima opzione ha value="" e serve da "Scegli...".
          Le altre arrivano dal backend: una <option> per ogni dipendente.
          key serve a React per distinguere le righe di una lista. */}
      <label style={styles.etichetta}>
        Dipendente
        <select
          style={styles.campo}
          value={utenteId}
          onChange={(e) => setUtenteId(e.target.value)}
          required
        >
          <option value="">Scegli un dipendente...</option>
          {dipendenti.map((d) => (
            <option key={d.id} value={d.id}>
              {d.cognome} {d.nome}
            </option>
          ))}
        </select>
      </label>

      {/* ---- IL CORSO ----
          Solo i corsi attivi. Nel testo dell'opzione mettiamo anche
          categoria e durata, così il referente sceglie senza aprire il catalogo. */}
      <label style={styles.etichetta}>
        Corso
        <select
          style={styles.campo}
          value={corsoId}
          onChange={(e) => setCorsoId(e.target.value)}
          required
        >
          <option value="">Scegli un corso...</option>
          {/* Compare solo se il corso attuale è disattivato (vedi sopra). */}
          {corsoAttualeMancante && (
            <option value={assegnazione.corso.id}>
              {assegnazione.corso.titolo} (non più attivo)
            </option>
          )}
          {corsi.map((c) => (
            <option key={c.id} value={c.id}>
              {c.titolo} ({c.categoria.descrizione}, {c.durataOre} ore)
            </option>
          ))}
        </select>
      </label>

      {/* ---- LA SCADENZA ----
          type="date" mostra il calendario del browser e restituisce
          il valore nel formato "AAAA-MM-GG", proprio quello del backend.
          min={dataMinima} impedisce di scegliere un giorno prima
          dell'assegnazione. La data di assegnazione non c'è nel form:
          per una nuova la mette il backend (oggi), in una modifica non cambia. */}
      <label style={styles.etichetta}>
        Scadenza
        <input
          style={styles.campo}
          type="date"
          value={dataScadenza}
          min={dataMinima}
          onChange={(e) => setDataScadenza(e.target.value)}
          required
        />
      </label>

      {/* Il messaggio compare solo se errore non è "" */}
      {errore && <p style={styles.errore}>{errore}</p>}

      {/* ---- I BOTTONI ----
          "Annulla" ha type="button": così NON invia il form,
          esegue solo onAnnulla (la pagina nasconde il form).
          "Invia" ha type="submit": al click parte onSubmit del form,
          cioè gestisciInvio. Mentre aspettiamo il backend cambia testo. */}
      <div style={styles.rigaBottoni}>
        <Bottoni
          testo={<><X size={18} /> Annulla</>}
          onClick={onAnnulla}
          type="button"
          variante="fantasmino"
          dimensione="piccolo"
        />
        <Bottoni
          testo={<><Send size={18} /> {invioInCorso ? "Invio..." : "Invia"}</>}
          type="submit"
          variante="abbinato"
          dimensione="piccolo"
        />
      </div>

    </form>
  )
}

export default FormAssegnazione
