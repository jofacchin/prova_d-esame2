// ============================================================
// DETTAGLIO DI UN CORSO ASSEGNATO
// Lo usa PaginaDipendente: compare quando si clicca "Dettaglio" su una riga.
// Chiede al backend UNA sola assegnazione: GET /api/assegnazioni-corsi/:id
// (il backend risponde 404 se l'id è di un altro dipendente).
//
// Riceve due "props":
//   id          → quale assegnazione mostrare
//   onChiudi()  → la chiamiamo quando si clicca "Chiudi":
//                 la pagina nasconde il dettaglio
// ============================================================

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { X } from "lucide-react"
import Bottoni from "./Bottoni"


// ---- STILI ----
// Stesso riquadro di vetro del form.
const styles = {
  riquadro: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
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
  descrizione: {
    margin: 0,
    lineHeight: 1.5,
  },
  // Una griglia a due colonne: a sinistra il nome del dato, a destra il valore.
  // "max-content" = larga quanto la scritta più lunga, "1fr" = tutto il resto.
  griglia: {
    display: "grid",
    gridTemplateColumns: "max-content 1fr",
    gap: "6px 16px",
    margin: 0,
  },
  nomeDato: {
    fontWeight: 600,
  },
  valore: {
    margin: 0,
  },
  rigaBottoni: {
    display: "flex",
    justifyContent: "flex-end",
  },
  errore: {
    margin: 0,
    padding: "12px 16px",
    borderRadius: "8px",
    background: "#ef968e",
    border: "1px solid #B91C1C",
  },
}


// Da "2026-10-29" a "29/10/2026" (la stessa funzione della tabella).
function formattaData(data) {
  const [anno, mese, giorno] = data.split("-")
  return `${giorno}/${mese}/${anno}`
}


function DettaglioAssegnazione({ id, onChiudi }) {

  // null = non ancora arrivata dal backend.
  const [assegnazione, setAssegnazione] = useState(null)
  const [errore, setErrore] = useState("")
  const navigate = useNavigate()


  // ---- CARICARE L'ASSEGNAZIONE ----
  // [id] alla fine: se si clicca "Dettaglio" su un'altra riga mentre
  // questo riquadro è già aperto, cambia id e la fetch riparte.
  useEffect(() => {

    async function carica() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const risposta = await fetch(`/api/assegnazioni-corsi/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }

        const dati = await risposta.json()
        if (!risposta.ok) {
          setErrore(dati.errore ?? "Impossibile caricare il dettaglio")
          return
        }

        setAssegnazione(dati)
        setErrore("")
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    carica()
  }, [id])


  // ---- IL RETURN ----
  // Finché assegnazione è null mostriamo "Caricamento...": senza questo
  // controllo assegnazione.corso.titolo andrebbe in errore (null.corso).
  return (
    <div style={styles.riquadro}>

      {errore && <p style={styles.errore}>{errore}</p>}

      {!errore && !assegnazione && <p style={styles.valore}>Caricamento...</p>}

      {assegnazione && (
        <>
          <h2 style={styles.titolo}>{assegnazione.corso.titolo}</h2>
          <p style={styles.descrizione}>{assegnazione.corso.descrizione}</p>

          {/* <dl> è la lista "nome → valore" dell'HTML:
              <dt> il nome del dato, <dd> il valore. */}
          <dl style={styles.griglia}>
            <dt style={styles.nomeDato}>Categoria</dt>
            <dd style={styles.valore}>{assegnazione.categoria.descrizione}</dd>

            <dt style={styles.nomeDato}>Durata</dt>
            <dd style={styles.valore}>{assegnazione.corso.durataOre} ore</dd>

            <dt style={styles.nomeDato}>Obbligatorio</dt>
            <dd style={styles.valore}>{assegnazione.corso.obbligatorio ? "Sì" : "No"}</dd>

            <dt style={styles.nomeDato}>Assegnato il</dt>
            <dd style={styles.valore}>{formattaData(assegnazione.dataAssegnazione)}</dd>

            <dt style={styles.nomeDato}>Scadenza</dt>
            <dd style={styles.valore}>{formattaData(assegnazione.dataScadenza)}</dd>

            <dt style={styles.nomeDato}>Stato</dt>
            <dd style={styles.valore}>{assegnazione.stato}</dd>

            <dt style={styles.nomeDato}>Completato il</dt>
            <dd style={styles.valore}>
              {assegnazione.dataCompletamento ? formattaData(assegnazione.dataCompletamento) : "—"}
            </dd>
          </dl>
        </>
      )}

      <div style={styles.rigaBottoni}>
        <Bottoni
          testo={<><X size={18} /> Chiudi</>}
          onClick={onChiudi}
          type="button"
          variante="fantasmino"
          dimensione="piccolo"
        />
      </div>

    </div>
  )
}

export default DettaglioAssegnazione
