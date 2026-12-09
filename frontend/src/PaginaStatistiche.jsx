// ============================================================
// STATISTICHE (solo referente) – indirizzo /referente/statistiche
// API: GET /api/statistiche/academy?meseDa=..&meseA=..&categoriaId=..&utenteId=..
// Risposta: una riga per mese e categoria
//   { mese: "2026-10", categoria: "Formazione", categoriaId: 1,
//     numeroAssegnazioni: 3, numeroCompletamenti: 2, percentualeCompletamento: 66.67 }
// Il mese è quello di assegnazione; le assegnazioni annullate non si contano.
// Stessa struttura di PaginaCorsi: filtri nello stato, useEffect con [filtri].
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { FilterX } from "lucide-react"
import MenuReferente from "./MenuReferente"
import Bottoni from "./Bottoni"
import styles from "./stiliPagine"


const stiliLocali = {
  filtri: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    alignItems: "flex-end",
  },
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
    fontSize: "14px",
    flex: "1 1 160px",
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
  tabella: {
    width: "100%",
    borderCollapse: "collapse",
  },
  intestazione: {
    textAlign: "left",
    padding: "12px 16px",
    fontSize: "13px",
    textTransform: "uppercase",
    letterSpacing: "0.05em",
    opacity: 0.7,
  },
  cella: {
    padding: "12px 16px",
    borderTop: "1px solid rgba(255, 255, 255, 0.6)",
  },
  vuota: {
    padding: "32px",
    textAlign: "center",
    opacity: 0.7,
  },
  // La "barra" della percentuale: un rettangolo grigio con dentro uno
  // verde largo quanto la percentuale. È il piccolo grafico (facoltativo).
  barraFondo: {
    height: "8px",
    borderRadius: "4px",
    background: "rgba(255, 255, 255, 0.4)",
    marginTop: "6px",
  },
  barraPiena: {
    height: "100%",
    borderRadius: "4px",
    background: "#9ceaae",
  },
}


// I filtri vuoti: servono all'inizio e per "Azzera".
const FILTRI_VUOTI = { meseDa: "", meseA: "", categoriaId: "", utenteId: "" }


// Da "2026-10" a "10/2026".
function formattaMese(mese) {
  const [anno, numero] = mese.split("-")
  return `${numero}/${anno}`
}


function PaginaStatistiche() {

  const [righe, setRighe] = useState([])
  const [categorie, setCategorie] = useState([])
  const [dipendenti, setDipendenti] = useState([])
  const [errore, setErrore] = useState("")
  const [filtri, setFiltri] = useState(FILTRI_VUOTI)
  const navigate = useNavigate()


  // ---- CARICARE LE STATISTICHE (prima volta e a ogni cambio di filtro) ----
  useEffect(() => {

    async function caricaStatistiche() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const filtriScelti = Object.entries(filtri).filter(([, valore]) => valore !== "")
        const query = new URLSearchParams(filtriScelti).toString()
        const indirizzo = query ? `/api/statistiche/academy?${query}` : "/api/statistiche/academy"

        const risposta = await fetch(indirizzo, {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }

        const dati = await risposta.json()
        if (!risposta.ok) {
          // es. 400 "meseDa non può essere dopo meseA"
          setErrore(dati.errore ?? "Impossibile caricare le statistiche")
          setRighe([])
          return
        }

        setRighe(dati)
        setErrore("")
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaStatistiche()
  }, [filtri])


  // ---- OPZIONI DELLE TENDINE (solo la prima volta) ----
  useEffect(() => {

    async function caricaOpzioni() {
      const token = localStorage.getItem("token")
      if (!token) return
      try {
        const intestazioni = { headers: { Authorization: `Bearer ${token}` } }
        const rispostaCategorie = await fetch("/api/categorie", intestazioni)
        const rispostaDipendenti = await fetch("/api/utenti/dipendenti", intestazioni)
        if (rispostaCategorie.ok) setCategorie(await rispostaCategorie.json())
        if (rispostaDipendenti.ok) setDipendenti(await rispostaDipendenti.json())
      } catch {
        // se il backend è spento lo segnala già caricaStatistiche
      }
    }

    caricaOpzioni()
  }, [])


  // Una funzione per tutti i filtri, come in FiltriAssegnazioni.
  function cambia(nome, valore) {
    setFiltri({ ...filtri, [nome]: valore })
  }


  // ---- TOTALI ----
  // reduce scorre l'array e accumula un valore: qui la somma.
  // (totale, r) => totale + r.numeroAssegnazioni, partendo da 0.
  const totaleAssegnazioni = righe.reduce((totale, r) => totale + r.numeroAssegnazioni, 0)
  const totaleCompletamenti = righe.reduce((totale, r) => totale + r.numeroCompletamenti, 0)
  // Se non ci sono assegnazioni non si divide per zero: mostriamo 0.
  const percentualeTotale = totaleAssegnazioni === 0
    ? 0
    : Math.round((totaleCompletamenti / totaleAssegnazioni) * 10000) / 100


  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        <MenuReferente />

        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Statistiche</h1>
            <p style={styles.sottotitolo}>Assegnazioni e completamenti per mese e categoria</p>
          </div>
        </header>

        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{totaleAssegnazioni}</div>
            Assegnazioni
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{totaleCompletamenti}</div>
            Completamenti
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{percentualeTotale}%</div>
            Completamento
          </div>
        </div>

        {/* I FILTRI.
            type="month" mostra un calendario dei mesi e restituisce "AAAA-MM",
            proprio il formato di meseDa e meseA nel backend.
            Per un solo mese basta scegliere lo stesso mese in "Dal" e "Al". */}
        <div style={stiliLocali.filtri}>
          <label style={stiliLocali.etichetta}>
            Dal mese
            <input
              style={stiliLocali.campo}
              type="month"
              value={filtri.meseDa}
              onChange={(e) => cambia("meseDa", e.target.value)}
            />
          </label>

          <label style={stiliLocali.etichetta}>
            Al mese
            <input
              style={stiliLocali.campo}
              type="month"
              value={filtri.meseA}
              min={filtri.meseDa}
              onChange={(e) => cambia("meseA", e.target.value)}
            />
          </label>

          <label style={stiliLocali.etichetta}>
            Categoria
            <select
              style={stiliLocali.campo}
              value={filtri.categoriaId}
              onChange={(e) => cambia("categoriaId", e.target.value)}
            >
              <option value="">Tutte</option>
              {categorie.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.descrizione}
                </option>
              ))}
            </select>
          </label>

          <label style={stiliLocali.etichetta}>
            Dipendente
            <select
              style={stiliLocali.campo}
              value={filtri.utenteId}
              onChange={(e) => cambia("utenteId", e.target.value)}
            >
              <option value="">Tutti</option>
              {dipendenti.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.cognome} {d.nome}
                </option>
              ))}
            </select>
          </label>

          <Bottoni
            testo={<><FilterX size={18} /> Azzera</>}
            onClick={() => setFiltri(FILTRI_VUOTI)}
            type="button"
            variante="fantasmino"
            dimensione="piccolo"
          />
        </div>

        {errore && <p style={styles.errore}>{errore}</p>}

        <div style={styles.riquadro}>
          {righe.length === 0 ? (
            <p style={stiliLocali.vuota}>Nessun dato per questi filtri.</p>
          ) : (
            <table style={stiliLocali.tabella}>
              <thead>
                <tr>
                  <th style={stiliLocali.intestazione}>Mese</th>
                  <th style={stiliLocali.intestazione}>Categoria</th>
                  <th style={stiliLocali.intestazione}>Assegnazioni</th>
                  <th style={stiliLocali.intestazione}>Completamenti</th>
                  <th style={stiliLocali.intestazione}>Completamento</th>
                </tr>
              </thead>
              <tbody>
                {/* Mese + categoria identificano una riga: li uniamo per la key. */}
                {righe.map((r) => (
                  <tr key={`${r.mese}-${r.categoriaId}`}>
                    <td style={stiliLocali.cella}>{formattaMese(r.mese)}</td>
                    <td style={stiliLocali.cella}>{r.categoria}</td>
                    <td style={stiliLocali.cella}>{r.numeroAssegnazioni}</td>
                    <td style={stiliLocali.cella}>{r.numeroCompletamenti}</td>
                    <td style={stiliLocali.cella}>
                      {r.percentualeCompletamento}%
                      {/* La parte verde è larga quanto la percentuale: width "66.67%". */}
                      <div style={stiliLocali.barraFondo}>
                        <div style={{ ...stiliLocali.barraPiena, width: `${r.percentualeCompletamento}%` }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

      </div>
    </div>
  )
}

export default PaginaStatistiche
