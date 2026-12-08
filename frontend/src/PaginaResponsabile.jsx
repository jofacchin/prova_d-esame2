// ============================================================
// Questa pagina è uguale a PaginaDipendente.jsx: guarda lì
// i commenti passo per passo. Qui sono segnate solo le DIFFERENZE.
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import TabellaRichieste from "./TabellaRichieste"
import Bottoni from "./Bottoni"
import { LogOut } from "lucide-react"

// DIFFERENZA: nessuna. Gli stili sono in stiliPagine.js, in comune
// con PaginaDipendente (lo sfondo verde che avevi scelto è lì).
import styles from "./stiliPagine"


function PaginaResponsabile() {

  // PASSO 2 – LO STATO (uguale al dipendente)
  const [richieste, setRichieste] = useState([])
  const [errore, setErrore] = useState("")
  const navigate = useNavigate()


  // PASSO 3 – useEffect (uguale al dipendente)
  useEffect(() => {

    async function caricaRichieste() {

      // PASSO 4 – IL TOKEN (uguale)
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        // PASSO 5 – LA FETCH
        // DIFFERENZA: l'indirizzo è lo stesso del dipendente, ma il backend
        // legge dal token che sei un responsabile e restituisce TUTTE le richieste.
        // Se invece vuoi solo quelle ancora da valutare, usa:
        //   "/api/richieste/da-approvare"
        const risposta = await fetch("/api/richieste", {
          headers: { Authorization: `Bearer ${token}` },
        })

        // PASSO 6 – CONTROLLARE LA RISPOSTA (uguale)
        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }
        if (!risposta.ok) {
          setErrore("Impossibile caricare le richieste")
          return
        }

        // PASSO 7 – SALVARE I DATI (uguale)
        const dati = await risposta.json()
        setRichieste(dati)
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaRichieste()
  }, [])


  // ============================================================
  // APPROVA / RIFIUTA (solo nel responsabile)
  // Una sola funzione per tutti e due i bottoni: cambia solo l'ultima
  // parte dell'indirizzo, "approva" oppure "rifiuta".
  //   id     → quale richiesta (ce lo passa la tabella)
  //   azione → "approva" | "rifiuta"
  // ============================================================
  async function valuta(id, azione) {
    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/")
      return
    }

    // Togliamo un eventuale errore vecchio prima di riprovare.
    setErrore("")

    try {
      // ---- 1. LA RICHIESTA ----
      // Il metodo è PUT (modifica qualcosa che esiste già).
      // L'id va DENTRO l'indirizzo: es. /api/richieste/7/approva.
      // Non serve un body: al backend basta sapere quale richiesta
      // (dall'indirizzo) e chi la valuta (dal token).
      const risposta = await fetch(`/api/richieste/${id}/${azione}`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      })

      // ---- 2. GLI ERRORI ----
      if (risposta.status === 401) {          // token scaduto
        localStorage.removeItem("token")
        navigate("/")
        return
      }
      if (!risposta.ok) {
        // Il backend spiega cosa non va in { errore: "..." }:
        // es. 409 "La richiesta è già stata valutata" (magari da un altro
        // responsabile in un'altra finestra) oppure 404 "Richiesta non trovata".
        const dati = await risposta.json()
        setErrore(dati.errore ?? "Operazione non riuscita")
        return
      }

      // ---- 3. AGGIORNARE LA TABELLA ----
      // Il backend risponde con la richiesta aggiornata (nuovo stato,
      // data di valutazione...). Invece di ricaricare tutto, sostituiamo
      // solo quella riga:
      //   map scorre l'array e restituisce un array NUOVO;
      //   per la richiesta con lo stesso id mettiamo quella aggiornata,
      //   per le altre lasciamo quella che c'era.
      // In React lo stato non si modifica "a mano" (richieste[3].stato = ...):
      // si crea sempre un array nuovo e lo si passa a setRichieste.
      // La forma  setRichieste((vecchie) => ...)  usa il valore più recente
      // dello stato, anche se nel frattempo è cambiato.
      const aggiornata = await risposta.json()
      setRichieste((vecchie) =>
        vecchie.map((r) => (r.id === id ? aggiornata : r))
      )
      // I contatori qui sotto si aggiornano da soli: sono calcolati
      // da "richieste" a ogni ridisegno.
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    }
  }


  // ESCI (uguale al dipendente)
  function esci() {
    localStorage.removeItem("token")
    navigate("/")
  }

  // CONTATORI (uguali al dipendente)
  const inAttesa = richieste.filter((r) => r.stato === "In attesa").length
  const approvate = richieste.filter((r) => r.stato === "Approvato").length
  const rifiutate = richieste.filter((r) => r.stato === "Rifiutato").length


  // PASSO 8 – IL RETURN
  // DIFFERENZE: il titolo e le due props della tabella:
  //   mostraDipendente     → colonna con nome e cognome di chi ha chiesto
  //   mostraBottoniApprova → colonna "Azioni" per approvare o rifiutare
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Tutte le richieste</h1>
            <p style={styles.sottotitolo}>Le richieste di permesso dei dipendenti</p>
          </div>
          {/* Il tuo componente Bottoni: onClick={esci} esegue esci() al click.
              variante e dimensione cambiali tu come preferisci. */}
          <Bottoni
            testo={<><LogOut size={18} /> Esci</>}
            onClick={esci}
            type="button"
            variante="abbinato"
            dimensione="piccolo"
          />
          
        </header>

        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{inAttesa}</div>
            Da valutare
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{approvate}</div>
            Approvate
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{rifiutate}</div>
            Rifiutate
          </div>
        </div>

        {errore && <p style={styles.errore}>{errore}</p>}

        <div style={styles.riquadro}>
          <TabellaRichieste
            richieste={richieste}
            mostraDipendente={true}
            mostraBottoniApprova={true}
            // Passiamo alla tabella le funzioni da chiamare al click.
            // La tabella ci darà l'id, noi aggiungiamo l'azione.
            onApprova={(id) => valuta(id, "approva")}
            onRifiuta={(id) => valuta(id, "rifiuta")}
          />
        </div>

      </div>
    </div>
  )
}

export default PaginaResponsabile
