// ============================================================
// PAGINA DEL CATALOGO CORSI (solo referente) – indirizzo /referente/corsi
// Ha la stessa struttura di PaginaReferente: guarda lì i commenti
// passo per passo. Qui sono spiegate le cose NUOVE.
//
// API usate (tutte solo per i referenti):
//   GET    /api/corsi?categoriaId=..&attivo=..   elenco con filtri
//   POST   /api/corsi                            nuovo corso (in FormCorso)
//   PUT    /api/corsi/:id                        modifica (in FormCorso)
//   PUT    /api/corsi/:id/disattiva              disattiva
//   DELETE /api/corsi/:id                        elimina (409 se ha assegnazioni)
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { LogOut, Plus, ClipboardList } from "lucide-react"
import Bottoni from "./Bottoni"
import TabellaCorsi from "./TabellaCorsi"
import FormCorso from "./FormCorso"
import styles from "./stiliPagine"


// Stili delle due tendine dei filtri (come in FiltriAssegnazioni).
const stiliFiltri = {
  riga: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
    fontSize: "14px",
    flex: "1 1 200px",
  },
  campo: {
    padding: "8px 10px",
    borderRadius: "8px",
    border: "none",
    background: "rgba(255, 255, 255, 0.8)",
    color: "#1f2937",
    fontSize: "15px",
    fontFamily: "inherit",
  },
}


function PaginaCorsi() {

  // ---- LO STATO ----
  const [corsi, setCorsi] = useState([])
  const [categorie, setCategorie] = useState([])          // per la tendina del filtro
  const [errore, setErrore] = useState("")
  const [mostraForm, setMostraForm] = useState(false)
  const [daModificare, setDaModificare] = useState(null)  // null = nuovo corso
  // Filtri della traccia: categoria e attivo/non attivo.
  // attivo vale "", "true" oppure "false": è testo perché va nell'indirizzo.
  const [filtri, setFiltri] = useState({ categoriaId: "", attivo: "" })
  const navigate = useNavigate()


  // ---- CARICARE I CORSI (prima volta e a ogni cambio di filtro) ----
  useEffect(() => {

    async function caricaCorsi() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const filtriScelti = Object.entries(filtri).filter(([, valore]) => valore !== "")
        const query = new URLSearchParams(filtriScelti).toString()
        const indirizzo = query ? `/api/corsi?${query}` : "/api/corsi"

        const risposta = await fetch(indirizzo, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }
        if (!risposta.ok) {
          setErrore("Impossibile caricare i corsi")
          return
        }

        setCorsi(await risposta.json())
        setErrore("")
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaCorsi()
  }, [filtri])


  // ---- CARICARE LE CATEGORIE PER IL FILTRO (solo la prima volta) ----
  // Un secondo useEffect, separato: le categorie non cambiano con i filtri,
  // quindi qui ci vuole [] e non [filtri].
  useEffect(() => {

    async function caricaCategorie() {
      const token = localStorage.getItem("token")
      if (!token) return
      try {
        const risposta = await fetch("/api/categorie", {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (risposta.ok) setCategorie(await risposta.json())
      } catch {
        // se il backend è spento lo segnala già caricaCorsi
      }
    }

    caricaCategorie()
  }, [])


  // ---- UNA FUNZIONE PER LE AZIONI SU UN CORSO ----
  // Disattiva ed Elimina sono quasi uguali: cambiano metodo e indirizzo.
  // Questa funzione fa la fetch e gestisce 401 ed errori; restituisce
  // la risposta se è andata bene, null altrimenti.
  async function chiamaApi(indirizzo, metodo) {
    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/")
      return null
    }

    setErrore("")

    try {
      const risposta = await fetch(indirizzo, {
        method: metodo,
        headers: { Authorization: `Bearer ${token}` },
      })

      if (risposta.status === 401) {
        localStorage.removeItem("token")
        navigate("/")
        return null
      }
      if (!risposta.ok) {
        // es. 409 "Il corso ha assegnazioni collegate: non si può eliminare,
        // si può solo disattivare"
        const dati = await risposta.json()
        setErrore(dati.errore ?? "Operazione non riuscita")
        return null
      }
      return risposta
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
      return null
    }
  }


  // ---- DISATTIVA ----
  // Il backend risponde con il corso aggiornato (attivo: false):
  // sostituiamo la riga con map.
  async function disattiva(id) {
    const risposta = await chiamaApi(`/api/corsi/${id}/disattiva`, "PUT")
    if (!risposta) return
    const aggiornato = await risposta.json()
    setCorsi((vecchi) => vecchi.map((c) => (c.id === id ? aggiornato : c)))
  }


  // ---- ELIMINA ----
  // 204 senza body: niente risposta.json(), togliamo la riga con filter.
  async function elimina(id) {
    if (!window.confirm("Eliminare definitivamente questo corso?")) return
    const risposta = await chiamaApi(`/api/corsi/${id}`, "DELETE")
    if (!risposta) return
    setCorsi((vecchi) => vecchi.filter((c) => c.id !== id))
  }


  // ---- FORM: APRIRE, CHIUDERE, SALVARE (come in PaginaReferente) ----
  function apriNuovo() {
    setDaModificare(null)
    setMostraForm(true)
  }

  function apriModifica(corso) {
    setDaModificare(corso)
    setMostraForm(true)
  }

  function chiudiForm() {
    setMostraForm(false)
    setDaModificare(null)
  }

  function salvaCorso(salvato) {
    if (daModificare) {
      setCorsi((vecchi) => vecchi.map((c) => (c.id === salvato.id ? salvato : c)))
    } else {
      setCorsi((vecchi) => [salvato, ...vecchi])
    }
    chiudiForm()
  }


  function esci() {
    localStorage.removeItem("token")
    navigate("/")
  }


  // ---- CONTATORI ----
  const attivi = corsi.filter((c) => c.attivo).length
  const nonAttivi = corsi.filter((c) => !c.attivo).length
  const obbligatori = corsi.filter((c) => c.obbligatorio).length


  // ---- IL RETURN ----
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Catalogo corsi</h1>
            <p style={styles.sottotitolo}>I corsi che si possono assegnare ai dipendenti</p>
          </div>

          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {/* navigate("/referente") porta alla pagina delle assegnazioni,
                senza ricaricare il sito (è una SPA). */}
            <Bottoni
              testo={<><ClipboardList size={18} /> Assegnazioni</>}
              onClick={() => navigate("/referente")}
              type="button"
              variante="fantasmino"
              dimensione="piccolo"
            />
            <Bottoni
              testo={<><Plus size={18} /> Nuovo corso</>}
              onClick={apriNuovo}
              type="button"
              variante="primario"
              dimensione="piccolo"
            />
            <Bottoni
              testo={<><LogOut size={18} /> Esci</>}
              onClick={esci}
              type="button"
              variante="abbinato"
              dimensione="piccolo"
            />
          </div>
        </header>

        {/* key: come in PaginaReferente, un form nuovo per ogni corso. */}
        {mostraForm && (
          <FormCorso
            key={daModificare ? daModificare.id : "nuovo"}
            corso={daModificare}
            onSalvato={salvaCorso}
            onAnnulla={chiudiForm}
          />
        )}

        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{attivi}</div>
            Attivi
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{nonAttivi}</div>
            Non attivi
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{obbligatori}</div>
            Obbligatori
          </div>
        </div>

        {/* I FILTRI: due tendine. { ...filtri, categoriaId: valore } copia
            i filtri e cambia solo quello scelto, come in FiltriAssegnazioni. */}
        <div style={stiliFiltri.riga}>
          <label style={stiliFiltri.etichetta}>
            Categoria
            <select
              style={stiliFiltri.campo}
              value={filtri.categoriaId}
              onChange={(e) => setFiltri({ ...filtri, categoriaId: e.target.value })}
            >
              <option value="">Tutte</option>
              {categorie.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.descrizione}
                </option>
              ))}
            </select>
          </label>

          <label style={stiliFiltri.etichetta}>
            Stato
            <select
              style={stiliFiltri.campo}
              value={filtri.attivo}
              onChange={(e) => setFiltri({ ...filtri, attivo: e.target.value })}
            >
              <option value="">Tutti</option>
              <option value="true">Attivi</option>
              <option value="false">Non attivi</option>
            </select>
          </label>
        </div>

        {errore && <p style={styles.errore}>{errore}</p>}

        <div style={styles.riquadro}>
          <TabellaCorsi
            corsi={corsi}
            onModifica={apriModifica}
            onDisattiva={disattiva}
            onElimina={elimina}
          />
        </div>

      </div>
    </div>
  )
}

export default PaginaCorsi
