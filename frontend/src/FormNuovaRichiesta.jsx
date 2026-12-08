// ============================================================
// FORM PER UNA NUOVA RICHIESTA DI PERMESSO
// Lo usa PaginaDipendente: compare quando si clicca "Nuova richiesta".
//
// Riceve due "props" (funzioni scritte dalla pagina):
//   onCreata(nuova) → la chiamiamo quando il backend ha salvato la
//                      richiesta: la pagina la aggiunge alla tabella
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

  // Le due date affiancate. flexWrap le manda a capo se lo schermo è stretto.
  rigaDate: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
  },

  // L'etichetta (es. "Dal") sta sopra al campo, come nel Login.
  // flex: "1 1 200px" fa sì che le due date si dividano lo spazio.
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
    flex: "1 1 200px",
  },

  // Il campo vero e proprio (input, select, textarea).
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

  // La textarea può essere allungata solo in verticale.
  areaTesto: {
    minHeight: "90px",
    resize: "vertical",
  },

  // Il contatore dei caratteri sotto la motivazione.
  contaCaratteri: {
    fontWeight: 400,
    fontSize: "14px",
    opacity: 0.8,
    alignSelf: "flex-end",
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


// Lo stesso limite che controlla il backend (richiesteService.js).
const LUNGHEZZA_MASSIMA = 500


function FormNuovaRichiesta({ onCreata, onAnnulla }) {

  // ============================================================
  // PASSO 3 – LO STATO
  // Un pezzo di stato per ogni campo del form ("campi controllati",
  // come email e password nel Login). Partono tutti da "".
  // ============================================================
  const [dataInizio, setDataInizio] = useState("")
  const [dataFine, setDataFine] = useState("")
  const [categoriaId, setCategoriaId] = useState("")
  const [motivazione, setMotivazione] = useState("")

  const [categorie, setCategorie] = useState([])   // per la tendina: parte da [] perché facciamo .map
  const [errore, setErrore] = useState("")         // "" = nessun errore
  const [invioInCorso, setInvioInCorso] = useState(false)  // evita il doppio click su "Invia"
  const navigate = useNavigate()


  // ============================================================
  // PASSO 4 – CARICARE LE CATEGORIE QUANDO IL FORM SI APRE
  // Primo aggancio al backend: GET /api/categorie
  // Risposta: [{ id: 1, descrizione: "Ferie" }, ...] in ordine alfabetico.
  // Stessa struttura del useEffect di PaginaDipendente.
  // ============================================================
  useEffect(() => {

    async function caricaCategorie() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const risposta = await fetch("/api/categorie", {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }

        if (!risposta.ok) {
          setErrore("Impossibile caricare le categorie")
          return
        }

        setCategorie(await risposta.json())
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaCategorie()
  }, [])


  // ============================================================
  // PASSO 5 – L'INVIO DEL FORM
  // Secondo aggancio al backend: POST /api/richieste
  // ============================================================
  async function gestisciInvio(e) {
    // Senza questa riga il browser ricaricherebbe la pagina
    // (è il comportamento normale di un <form>).
    e.preventDefault()

    // Se una richiesta è già partita, ignoriamo il secondo click
    // (altrimenti si creerebbero due richieste uguali).
    if (invioInCorso) return

    // ---- Controlli veloci nel browser ----
    // Servono solo a dare subito un messaggio chiaro: i controlli
    // che contano davvero li rifà comunque il backend.
    if (!dataInizio || !dataFine || !categoriaId || motivazione.trim() === "") {
      setErrore("Compila tutti i campi")
      return
    }
    // Le date sono testi "AAAA-MM-GG": confrontarle come stringhe
    // funziona, perché l'ordine alfabetico coincide con quello delle date.
    if (dataFine < dataInizio) {
      setErrore("La data di fine non può precedere quella di inizio")
      return
    }

    setErrore("")
    setInvioInCorso(true)

    const token = localStorage.getItem("token")

    try {
      // ---- La fetch ----
      // Rispetto alla GET qui ci sono tre cose in più:
      //   method: "POST"                    → stiamo CREANDO qualcosa
      //   "Content-Type": "application/json" → avvisa il backend che il body è JSON
      //   body: JSON.stringify(...)          → trasforma l'oggetto in testo
      //
      // ATTENZIONE a categoriaId: il value di una <select> è sempre
      // una stringa ("3"), ma il backend vuole un numero intero (3).
      // Number("3") → 3. Senza, il backend risponde 400.
      const risposta = await fetch("/api/richieste", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          dataInizio,                         // "2026-12-10" (l'input date dà già questo formato)
          dataFine,
          categoriaId: Number(categoriaId),
          motivazione: motivazione.trim(),
        }),
      })

      // Token scaduto o non valido → di nuovo al login.
      if (risposta.status === 401) {
        localStorage.removeItem("token")
        navigate("/")
        return
      }

      const dati = await risposta.json()

      // 400 (dati non validi), 403 (non sei un dipendente), ...
      // Il backend manda { errore: "messaggio" }: lo mostriamo così com'è.
      if (!risposta.ok) {
        setErrore(dati.errore ?? "Impossibile creare la richiesta")
        return
      }

      // 201 Created: "dati" è la richiesta appena salvata, già completa
      // (id, stato "In attesa", categoria con descrizione, ...).
      // La passiamo alla pagina, che la aggiunge alla tabella e chiude il form.
      onCreata(dati)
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
  // quello che scrivi finisce nello stato, e lo stato decide cosa si vede.
  // ============================================================
  return (
    <form style={styles.form} onSubmit={gestisciInvio}>

      <h2 style={styles.titolo}>Nuova richiesta</h2>

      {/* ---- LE DUE DATE ----
          type="date" mostra il calendario del browser e restituisce
          il valore nel formato "AAAA-MM-GG", proprio quello del backend.
          min={dataInizio} impedisce di scegliere una fine prima dell'inizio. */}
      <div style={styles.rigaDate}>
        <label style={styles.etichetta}>
          Dal
          <input
            style={styles.campo}
            type="date"
            value={dataInizio}
            onChange={(e) => setDataInizio(e.target.value)}
            required
          />
        </label>

        <label style={styles.etichetta}>
          Al
          <input
            style={styles.campo}
            type="date"
            value={dataFine}
            min={dataInizio}
            onChange={(e) => setDataFine(e.target.value)}
            required
          />
        </label>
      </div>

      {/* ---- LA CATEGORIA ----
          La prima opzione ha value="" e serve da "Scegli...".
          Le altre arrivano dal backend: una <option> per ogni categoria.
          key serve a React per distinguere le righe di una lista. */}
      <label style={styles.etichetta}>
        Categoria
        <select
          style={styles.campo}
          value={categoriaId}
          onChange={(e) => setCategoriaId(e.target.value)}
          required
        >
          <option value="">Scegli una categoria...</option>
          {categorie.map((c) => (
            <option key={c.id} value={c.id}>
              {c.descrizione}
            </option>
          ))}
        </select>
      </label>

      {/* ---- LA MOTIVAZIONE ----
          maxLength blocca la scrittura oltre i 500 caratteri.
          Nello style uniamo due oggetti con ...: quello dei campi
          e quello specifico della textarea. */}
      <label style={styles.etichetta}>
        Motivazione
        <textarea
          style={{ ...styles.campo, ...styles.areaTesto }}
          value={motivazione}
          maxLength={LUNGHEZZA_MASSIMA}
          onChange={(e) => setMotivazione(e.target.value)}
          required
        />
        <span style={styles.contaCaratteri}>
          {motivazione.length}/{LUNGHEZZA_MASSIMA}
        </span>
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

export default FormNuovaRichiesta
