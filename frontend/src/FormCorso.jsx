// ============================================================
// FORM PER CREARE O MODIFICARE UN CORSO DEL CATALOGO
// Lo usa PaginaCorsi. Stessa idea di FormAssegnazione:
//   corso = null  → NUOVO corso:     POST /api/corsi
//   corso = riga  → MODIFICA corso:  PUT  /api/corsi/:id
//
// Riceve tre "props":
//   corso            → null oppure il corso da modificare
//   onSalvato(dati)  → la chiamiamo quando il backend ha salvato
//   onAnnulla()      → la chiamiamo quando si clicca "Annulla"
// ============================================================

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Send, X } from "lucide-react"
import Bottoni from "./Bottoni"


// ---- STILI (gli stessi di FormAssegnazione) ----
const styles = {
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
  // Categoria e durata affiancate.
  riga: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
  },
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
    flex: "1 1 200px",
  },
  // Per le caselle di spunta: la casella a sinistra della scritta.
  etichettaSpunta: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontWeight: 600,
  },
  campo: {
    padding: "10px 12px",
    borderRadius: "8px",
    border: "none",
    background: "rgba(255, 255, 255, 0.8)",
    color: "#1f2937",
    fontSize: "16px",
    fontFamily: "inherit",
  },
  areaTesto: {
    minHeight: "90px",
    resize: "vertical",
  },
  contaCaratteri: {
    fontWeight: 400,
    fontSize: "14px",
    opacity: 0.8,
    alignSelf: "flex-end",
  },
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


// Gli stessi limiti che controlla il backend (corsiService.js).
const MAX_TITOLO = 100
const MAX_DESCRIZIONE = 500


function FormCorso({ corso = null, onSalvato, onAnnulla }) {

  const inModifica = corso !== null

  // ---- LO STATO: un pezzo per ogni campo ----
  // Per una modifica i campi partono dai valori del corso.
  // Le caselle di spunta (obbligatorio, attivo) valgono true/false, non testo.
  const [titolo, setTitolo] = useState(inModifica ? corso.titolo : "")
  const [descrizione, setDescrizione] = useState(inModifica ? corso.descrizione : "")
  const [categoriaId, setCategoriaId] = useState(inModifica ? String(corso.categoria.id) : "")
  const [durataOre, setDurataOre] = useState(inModifica ? String(corso.durataOre) : "")
  const [obbligatorio, setObbligatorio] = useState(inModifica ? corso.obbligatorio : false)
  const [attivo, setAttivo] = useState(inModifica ? corso.attivo : true)

  const [categorie, setCategorie] = useState([])
  const [errore, setErrore] = useState("")
  const [invioInCorso, setInvioInCorso] = useState(false)
  const navigate = useNavigate()


  // ---- CARICARE LE CATEGORIE PER LA TENDINA ----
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


  // ---- L'INVIO ----
  async function gestisciInvio(e) {
    e.preventDefault()
    if (invioInCorso) return

    // Controlli veloci nel browser (quelli veri li rifà il backend).
    if (titolo.trim() === "" || descrizione.trim() === "" || !categoriaId || !durataOre) {
      setErrore("Compila tutti i campi")
      return
    }
    // Number.isInteger dice se è un numero intero (4 sì, 4.5 no).
    if (!Number.isInteger(Number(durataOre)) || Number(durataOre) <= 0) {
      setErrore("La durata deve essere un numero intero di ore maggiore di zero")
      return
    }

    setErrore("")
    setInvioInCorso(true)

    const token = localStorage.getItem("token")

    // Il body: in una modifica il backend vuole anche "attivo".
    // categoriaId e durataOre passano da Number() perché il backend vuole
    // numeri; obbligatorio e attivo sono già true/false.
    const corpo = {
      titolo: titolo.trim(),
      descrizione: descrizione.trim(),
      categoriaId: Number(categoriaId),
      durataOre: Number(durataOre),
      obbligatorio,
    }
    if (inModifica) {
      corpo.attivo = attivo
    }

    try {
      const risposta = await fetch(inModifica ? `/api/corsi/${corso.id}` : "/api/corsi", {
        method: inModifica ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(corpo),
      })

      if (risposta.status === 401) {
        localStorage.removeItem("token")
        navigate("/")
        return
      }

      const dati = await risposta.json()

      // 400 (dati non validi), 409 (esiste già un corso con questo titolo), ...
      if (!risposta.ok) {
        setErrore(dati.errore ?? "Impossibile salvare il corso")
        return
      }

      onSalvato(dati)
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    } finally {
      setInvioInCorso(false)
    }
  }


  // ---- IL RETURN ----
  // Per le caselle di spunta si usa checked (non value) e e.target.checked
  // (true/false) invece di e.target.value.
  return (
    <form style={styles.form} onSubmit={gestisciInvio}>

      <h2 style={styles.titolo}>{inModifica ? "Modifica corso" : "Nuovo corso"}</h2>

      <label style={styles.etichetta}>
        Titolo
        <input
          style={styles.campo}
          type="text"
          value={titolo}
          maxLength={MAX_TITOLO}
          onChange={(e) => setTitolo(e.target.value)}
          required
        />
      </label>

      <label style={styles.etichetta}>
        Descrizione
        <textarea
          style={{ ...styles.campo, ...styles.areaTesto }}
          value={descrizione}
          maxLength={MAX_DESCRIZIONE}
          onChange={(e) => setDescrizione(e.target.value)}
          required
        />
        <span style={styles.contaCaratteri}>
          {descrizione.length}/{MAX_DESCRIZIONE}
        </span>
      </label>

      <div style={styles.riga}>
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

        {/* type="number" mostra le frecce su/giù; min e step fanno
            accettare al browser solo interi da 1 in su. */}
        <label style={styles.etichetta}>
          Durata (ore)
          <input
            style={styles.campo}
            type="number"
            min="1"
            step="1"
            value={durataOre}
            onChange={(e) => setDurataOre(e.target.value)}
            required
          />
        </label>
      </div>

      <label style={styles.etichettaSpunta}>
        <input
          type="checkbox"
          checked={obbligatorio}
          onChange={(e) => setObbligatorio(e.target.checked)}
        />
        Corso obbligatorio
      </label>

      {/* "Attivo" solo in modifica: un corso nuovo nasce sempre attivo. */}
      {inModifica && (
        <label style={styles.etichettaSpunta}>
          <input
            type="checkbox"
            checked={attivo}
            onChange={(e) => setAttivo(e.target.checked)}
          />
          Corso attivo (si può usare per nuove assegnazioni)
        </label>
      )}

      {errore && <p style={styles.errore}>{errore}</p>}

      <div style={styles.rigaBottoni}>
        <Bottoni
          testo={<><X size={18} /> Annulla</>}
          onClick={onAnnulla}
          type="button"
          variante="fantasmino"
          dimensione="piccolo"
        />
        <Bottoni
          testo={<><Send size={18} /> {invioInCorso ? "Invio..." : "Salva"}</>}
          type="submit"
          variante="abbinato"
          dimensione="piccolo"
        />
      </div>

    </form>
  )
}

export default FormCorso
