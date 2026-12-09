// ============================================================
// MENU DEL REFERENTE
// La barra in alto in tutte le pagine del referente: porta da una
// pagina all'altra e contiene "Esci".
//
// NavLink è come <Link> (cambia pagina senza ricaricare il sito),
// ma sa anche se il suo indirizzo è quello aperto adesso: così la
// voce della pagina in cui sei si vede evidenziata.
// ============================================================

import { NavLink, useNavigate } from "react-router-dom"
import { ClipboardList, BookOpen, Users, ChartColumn, LogOut } from "lucide-react"
import Bottoni from "./Bottoni"


// ---- STILI ----
const styles = {
  // La barra: voci a sinistra, "Esci" a destra. flexWrap per gli schermi stretti.
  barra: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "12px",
    flexWrap: "wrap",
    padding: "10px 14px",
    borderRadius: "14px",
    background: "rgba(255, 255, 255, 0.25)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.5)",
  },
  voci: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
  // Una voce del menu.
  voce: {
    display: "flex",
    alignItems: "center",
    gap: "6px",
    padding: "8px 14px",
    borderRadius: "10px",
    color: "#ffffff",
    textDecoration: "none",      // niente sottolineatura dei link
    fontWeight: 600,
  },
  // In più, per la voce della pagina aperta.
  voceAttiva: {
    background: "rgba(255, 255, 255, 0.35)",
  },
}


// Le voci del menu: indirizzo (quello delle <Route> in App.jsx), testo e icona.
// Scriverle in un array ci permette di disegnarle tutte con un solo map.
const VOCI = [
  { indirizzo: "/referente", testo: "Assegnazioni", Icona: ClipboardList },
  { indirizzo: "/referente/corsi", testo: "Catalogo corsi", Icona: BookOpen },
  { indirizzo: "/referente/dipendenti", testo: "Dipendenti", Icona: Users },
  { indirizzo: "/referente/statistiche", testo: "Statistiche", Icona: ChartColumn },
]


function MenuReferente() {
  const navigate = useNavigate()

  // Esci: lo stesso di prima, ora sta qui una volta sola invece che in ogni pagina.
  function esci() {
    localStorage.removeItem("token")
    navigate("/")
  }

  return (
    <nav style={styles.barra}>
      <div style={styles.voci}>
        {VOCI.map(({ indirizzo, testo, Icona }) => (
          // style può essere una FUNZIONE: NavLink la chiama passandole
          // { isActive }, true se questa voce è la pagina aperta.
          // end: "/referente" è attiva solo su "/referente" esatto, non anche
          // su "/referente/corsi" (che inizia con "/referente").
          <NavLink
            key={indirizzo}
            to={indirizzo}
            end
            style={({ isActive }) => (isActive ? { ...styles.voce, ...styles.voceAttiva } : styles.voce)}
          >
            <Icona size={18} /> {testo}
          </NavLink>
        ))}
      </div>

      <Bottoni
        testo={<><LogOut size={18} /> Esci</>}
        onClick={esci}
        type="button"
        variante="abbinato"
        dimensione="piccolo"
      />
    </nav>
  )
}

export default MenuReferente
