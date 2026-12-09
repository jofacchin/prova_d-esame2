// ============================================================
// TABELLA DEL CATALOGO CORSI – la usa PaginaCorsi (solo referente).
// Stessa idea di TabellaAssegnazioni: la tabella non fa fetch, dice solo
// alla pagina quale bottone è stato cliccato e su quale corso.
//
// Props:
//   corsi        → l'array arrivato da GET /api/corsi
//   onModifica   → riceve tutto il corso (serve al form per riempire i campi)
//   onDisattiva  → riceve l'id
//   onElimina    → riceve l'id
// ============================================================

import Bottoni from "./Bottoni"


// ---- STILI (gli stessi di TabellaAssegnazioni) ----
const styles = {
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
    verticalAlign: "top",
  },
  vuota: {
    padding: "32px",
    textAlign: "center",
    opacity: 0.7,
  },
  pillola: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: "999px",
    fontSize: "13px",
    fontWeight: 600,
    whiteSpace: "nowrap",
    color: "#1C1F1A",
  },
  attivo: { background: "#9ceaae", border: "1px solid #166354" },
  nonAttivo: { background: "#d6d6d6", border: "1px solid #6b6b6b" },
  bottoniAzioni: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
}


function TabellaCorsi({ corsi, onModifica, onDisattiva, onElimina }) {

  if (corsi.length === 0) {
    return <p style={styles.vuota}>Nessun corso da mostrare.</p>
  }

  return (
    <table style={styles.tabella}>
      <thead>
        <tr>
          <th style={styles.intestazione}>Titolo</th>
          <th style={styles.intestazione}>Categoria</th>
          <th style={styles.intestazione}>Durata</th>
          <th style={styles.intestazione}>Obbligatorio</th>
          <th style={styles.intestazione}>Stato</th>
          <th style={styles.intestazione}>Azioni</th>
        </tr>
      </thead>

      <tbody>
        {corsi.map((c) => (
          <tr key={c.id}>
            <td style={styles.cella}>{c.titolo}</td>
            <td style={styles.cella}>{c.categoria.descrizione}</td>
            <td style={styles.cella}>{c.durataOre} ore</td>
            <td style={styles.cella}>{c.obbligatorio ? "Sì" : "No"}</td>

            {/* attivo è true/false: scegliamo testo e colore della pillola. */}
            <td style={styles.cella}>
              <span style={{ ...styles.pillola, ...(c.attivo ? styles.attivo : styles.nonAttivo) }}>
                {c.attivo ? "Attivo" : "Non attivo"}
              </span>
            </td>

            {/* "Disattiva" solo sui corsi ancora attivi.
                "Elimina" sempre: se il corso ha assegnazioni il backend
                risponde 409 e la pagina mostra il messaggio. */}
            <td style={styles.cella}>
              <div style={styles.bottoniAzioni}>
                <Bottoni
                  testo="Modifica"
                  type="button"
                  onClick={() => onModifica(c)}
                  variante="abbinato"
                  dimensione="piccolo"
                />
                {c.attivo && (
                  <Bottoni
                    testo="Disattiva"
                    type="button"
                    onClick={() => onDisattiva(c.id)}
                    variante="fantasmino"
                    dimensione="piccolo"
                  />
                )}
                <Bottoni
                  testo="Elimina"
                  type="button"
                  onClick={() => onElimina(c.id)}
                  variante="pericolo"
                  dimensione="piccolo"
                />
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TabellaCorsi
