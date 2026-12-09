// ============================================================
// ELENCO DEI DIPENDENTI (solo referente) – indirizzo /referente/dipendenti
// API: GET /api/utenti/dipendenti → [{ id, nome, cognome, email, ruolo }, ...]
// Stessa struttura delle altre pagine: stato, useEffect con la fetch, return.
// In più c'è una casella "Cerca" che filtra NEL BROWSER, senza nuove fetch.
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Search } from "lucide-react"
import MenuReferente from "./MenuReferente"
import styles from "./stiliPagine"


// Stili della tabella e della casella di ricerca.
const stiliLocali = {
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
  ricerca: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "8px 12px",
    borderRadius: "8px",
    background: "rgba(255, 255, 255, 0.8)",
    color: "#1f2937",
  },
  campoRicerca: {
    flex: 1,
    border: "none",
    background: "transparent",
    fontSize: "16px",
    fontFamily: "inherit",
    color: "#1f2937",
    outline: "none",
  },
}


function PaginaDipendenti() {

  const [dipendenti, setDipendenti] = useState([])
  const [errore, setErrore] = useState("")
  const [cerca, setCerca] = useState("")       // il testo scritto in "Cerca"
  const navigate = useNavigate()


  // ---- CARICARE I DIPENDENTI (solo la prima volta) ----
  useEffect(() => {

    async function caricaDipendenti() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        const risposta = await fetch("/api/utenti/dipendenti", {
          headers: { Authorization: `Bearer ${token}` },
        })

        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }
        if (!risposta.ok) {
          setErrore("Impossibile caricare i dipendenti")
          return
        }

        setDipendenti(await risposta.json())
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaDipendenti()
  }, [])


  // ---- LA RICERCA ----
  // Qui il filtro lo facciamo nel browser: i dipendenti sono già tutti
  // arrivati, non serve chiedere di nuovo al backend.
  // toLowerCase() rende la ricerca indifferente a maiuscole e minuscole,
  // includes() dice se un testo ne contiene un altro.
  // Con cerca = "" ogni testo "include" "" → si vedono tutti.
  const testo = cerca.trim().toLowerCase()
  const visibili = dipendenti.filter((d) =>
    `${d.nome} ${d.cognome} ${d.email}`.toLowerCase().includes(testo)
  )


  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        <MenuReferente />

        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Dipendenti</h1>
            <p style={styles.sottotitolo}>{dipendenti.length} dipendenti registrati</p>
          </div>
        </header>

        <label style={stiliLocali.ricerca}>
          <Search size={18} />
          <input
            style={stiliLocali.campoRicerca}
            type="search"
            placeholder="Cerca per nome, cognome o email"
            value={cerca}
            onChange={(e) => setCerca(e.target.value)}
          />
        </label>

        {errore && <p style={styles.errore}>{errore}</p>}

        <div style={styles.riquadro}>
          {visibili.length === 0 ? (
            <p style={stiliLocali.vuota}>Nessun dipendente da mostrare.</p>
          ) : (
            <table style={stiliLocali.tabella}>
              <thead>
                <tr>
                  <th style={stiliLocali.intestazione}>Cognome</th>
                  <th style={stiliLocali.intestazione}>Nome</th>
                  <th style={stiliLocali.intestazione}>Email</th>
                </tr>
              </thead>
              <tbody>
                {visibili.map((d) => (
                  <tr key={d.id}>
                    <td style={stiliLocali.cella}>{d.cognome}</td>
                    <td style={stiliLocali.cella}>{d.nome}</td>
                    <td style={stiliLocali.cella}>{d.email}</td>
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

export default PaginaDipendenti
