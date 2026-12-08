// ============================================================
// TABELLA DELLE RICHIESTE – usata sia dal dipendente sia dal responsabile.
// Le props decidono le differenze:
//   richieste            → l'array arrivato dal backend
//   mostraDipendente     → true = colonna con nome e cognome (serve al responsabile)
//   mostraBottoniApprova → true = colonna "Azioni" (serve al responsabile)
//   onApprova, onRifiuta → funzioni che la PAGINA ci passa: la tabella
//                          non sa fare la fetch, sa solo dire "hanno
//                          cliccato Approva sulla richiesta con questo id".
// Il "= false" è un valore predefinito: se la prop non viene passata vale false.
// ============================================================

import Bottoni from "./Bottoni"   // i tuoi bottoni per Approva / Rifiuta

// ---- STILI DELLA TABELLA ----
const styles = {
  tabella: {
    width: "100%",
    borderCollapse: "collapse",  // unisce i bordi delle celle (niente doppie righe)
  },
  intestazione: {
    textAlign: "left",
    padding: "12px 16px",
    fontSize: "13px",
    textTransform: "uppercase",  // scritte maiuscole solo nell'aspetto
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
  // Base comune per l'etichetta colorata dello stato ("pillola").
  pillola: {
    display: "inline-block",
    padding: "4px 12px",
    borderRadius: "999px",       // bordi completamente arrotondati
    fontSize: "13px",
    fontWeight: 600,
    whiteSpace: "nowrap",        // "In attesa" non va mai a capo
    // La pagina ha il testo bianco, ma le pillole hanno lo sfondo chiaro:
    // diamo loro un testo scuro, altrimenti non si leggerebbero.
    color: "#1C1F1A",
  },
  azioni: {
    opacity: 0.6,
    fontSize: "14px",
  },
  // I due bottoni affiancati, con un po' di spazio in mezzo.
  bottoniAzioni: {
    display: "flex",
    gap: "8px",
  },
}

// Un colore per ogni stato: gli stessi delle varianti di Banner.jsx.
// La chiave è il testo esatto che arriva dal backend.
const coloriStato = {
  "In attesa": { background: "#f6c196", border: "1px solid #fa660a" },
  "Approvato": { background: "#9ceaae", border: "1px solid #166354" },
  "Rifiutato": { background: "#ef968e", border: "1px solid #B91C1C" },
}


// ---- FUNZIONE DI AIUTO: DA "2026-10-29" A "29/10/2026" ----
// split("-") divide il testo dove c'è il trattino → ["2026", "10", "29"].
// Con [anno, mese, giorno] diamo un nome a ognuno dei tre pezzi.
function formattaData(data) {
  const [anno, mese, giorno] = data.split("-")
  return `${giorno}/${mese}/${anno}`
}


function TabellaRichieste({ richieste, mostraDipendente = false, mostraBottoniApprova = false, onApprova, onRifiuta }) {

  // Se non ci sono richieste mostriamo un messaggio invece della tabella vuota.
  if (richieste.length === 0) {
    return <p style={styles.vuota}>Nessuna richiesta da mostrare.</p>
  }

  return (
    <table style={styles.tabella}>

      {/* <thead> = la riga dei titoli delle colonne.
          <th> è una cella "di intestazione". */}
      <thead>
        <tr>
          {mostraDipendente && <th style={styles.intestazione}>Dipendente</th>}
          <th style={styles.intestazione}>Periodo</th>
          <th style={styles.intestazione}>Categoria</th>
          <th style={styles.intestazione}>Motivazione</th>
          <th style={styles.intestazione}>Stato</th>
          {mostraBottoniApprova && <th style={styles.intestazione}>Azioni</th>}
        </tr>
      </thead>

      {/* <tbody> = il corpo della tabella. Le righe <tr> vanno QUI dentro,
          non direttamente in <table> (era l'avviso nella console). */}
      <tbody>
        {/* map trasforma ogni richiesta in una riga <tr>.
            key={r.id} serve a React per riconoscere ogni riga. */}
        {richieste.map((r) => (
          <tr key={r.id}>
            {mostraDipendente && (
              <td style={styles.cella}>{r.utente.nome} {r.utente.cognome}</td>
            )}

            {/* Se inizio e fine sono uguali mostriamo una data sola,
                altrimenti "dal ... al ..." */}
            <td style={styles.cella}>
              {r.dataInizio === r.dataFine
                ? formattaData(r.dataInizio)
                : `${formattaData(r.dataInizio)} → ${formattaData(r.dataFine)}`}
            </td>

            {/* categoria è un oggetto { id, descrizione }: ci serve la descrizione */}
            <td style={styles.cella}>{r.categoria.descrizione}</td>

            <td style={styles.cella}>{r.motivazione}</td>

            {/* Lo stile della pillola è la base + il colore del suo stato:
                {...a, ...b} unisce due oggetti in uno. */}
            <td style={styles.cella}>
              <span style={{ ...styles.pillola, ...coloriStato[r.stato] }}>
                {r.stato}
              </span>
            </td>

            {/* Si può approvare o rifiutare solo una richiesta "In attesa":
                per le altre mostriamo solo un trattino.

                onClick={() => onApprova(r.id)}: scriviamo una "freccia"
                e non onClick={onApprova(r.id)}, perché così la funzione parte
                SOLO al click. Senza freccia partirebbe subito, mentre React
                disegna la tabella, approvando tutto da sola!
                r.id dice alla pagina QUALE richiesta è stata cliccata.

                variante e dimensione cambiale tu come preferisci. */}
            {mostraBottoniApprova && (
              <td style={styles.cella}>
                {r.stato === "In attesa" ? (
                  <div style={styles.bottoniAzioni}>
                    <Bottoni
                      testo="Approva"
                      type="button"
                      onClick={() => onApprova(r.id)}
                      variante="primario"
                      dimensione="piccolo"
                    />
                    <Bottoni
                      testo="Rifiuta"
                      type="button"
                      onClick={() => onRifiuta(r.id)}
                      variante="pericolo"
                      dimensione="piccolo"
                    />
                  </div>
                ) : (
                  <span style={styles.azioni}>—</span>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TabellaRichieste
