// ============================================================
// TABELLA DELLE ASSEGNAZIONI – usata sia dal dipendente sia dal referente.
// Ogni riga è un corso assegnato a un dipendente.
// Le props decidono le differenze:
//   assegnazioni         → l'array di assegnazioni arrivato dal backend
//   mostraDipendente     → true = colonna con nome e cognome (serve al referente)
//   mostraBottoneCompleta → true = colonna "Azioni" con "Segna come completato"
//                           (serve al dipendente)
//   onCompleta            → funzione che la PAGINA ci passa: la tabella
//                           non sa fare la fetch, sa solo dire "hanno
//                           cliccato Completa sull'assegnazione con questo id".
//   onDettaglio           → se la pagina la passa, nella colonna "Azioni"
//                           compare anche "Dettaglio" (serve al dipendente)
//   mostraBottoniReferente → true = colonna "Azioni" con "Modifica", "Annulla"
//                            ed "Elimina" (serve al referente)
//   onModifica, onAnnulla, onElimina → come onCompleta, una per bottone
// Il "= false" è un valore predefinito: se la prop non viene passata vale false.
// ============================================================

import Bottoni from "./Bottoni"   // il tuo bottone per "Segna come completato"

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
    whiteSpace: "nowrap",        // lo stato non va mai a capo
    // La pagina ha il testo bianco, ma le pillole hanno lo sfondo chiaro:
    // diamo loro un testo scuro, altrimenti non si leggerebbero.
    color: "#1C1F1A",
  },
  azioni: {
    opacity: 0.6,
    fontSize: "14px",
  },
  // I bottoni del referente affiancati, con un po' di spazio in mezzo.
  // flexWrap li manda a capo se la colonna è stretta.
  bottoniAzioni: {
    display: "flex",
    gap: "8px",
    flexWrap: "wrap",
  },
}

// Un colore per ogni stato: gli stessi delle varianti di Banner.jsx.
// La chiave è il testo esatto che arriva dal backend.
// Gli stati sono quelli delle assegnazioni (vedi la traccia).
const coloriStato = {
  "Assegnato":  { background: "#f6c196", border: "1px solid #fa660a" },
  "Completato": { background: "#9ceaae", border: "1px solid #166354" },
  "Scaduto":    { background: "#ef968e", border: "1px solid #B91C1C" },
  "Annullato":  { background: "#d6d6d6", border: "1px solid #6b6b6b" },
}


// ---- FUNZIONE DI AIUTO: DA "2026-10-29" A "29/10/2026" ----
// split("-") divide il testo dove c'è il trattino → ["2026", "10", "29"].
// Con [anno, mese, giorno] diamo un nome a ognuno dei tre pezzi.
function formattaData(data) {
  const [anno, mese, giorno] = data.split("-")
  return `${giorno}/${mese}/${anno}`
}


function TabellaAssegnazioni({
  assegnazioni,
  mostraDipendente = false,
  mostraBottoneCompleta = false,
  onCompleta,
  onDettaglio,
  mostraBottoniReferente = false,
  onModifica,
  onAnnulla,
  onElimina,
}) {

  // La colonna "Azioni" serve sia al dipendente sia al referente.
  const mostraAzioni = mostraBottoneCompleta || mostraBottoniReferente


  // Se non ci sono assegnazioni mostriamo un messaggio invece della tabella vuota.
  if (assegnazioni.length === 0) {
    return <p style={styles.vuota}>Nessun corso da mostrare.</p>
  }

  return (
    <table style={styles.tabella}>

      {/* <thead> = la riga dei titoli delle colonne.
          <th> è una cella "di intestazione". */}
      <thead>
        <tr>
          {mostraDipendente && <th style={styles.intestazione}>Dipendente</th>}
          <th style={styles.intestazione}>Corso</th>
          <th style={styles.intestazione}>Categoria</th>
          <th style={styles.intestazione}>Durata</th>
          <th style={styles.intestazione}>Assegnato il</th>
          <th style={styles.intestazione}>Scadenza</th>
          <th style={styles.intestazione}>Stato</th>
          <th style={styles.intestazione}>Completato il</th>
          {mostraAzioni && <th style={styles.intestazione}>Azioni</th>}
        </tr>
      </thead>

      {/* <tbody> = il corpo della tabella. Le righe <tr> vanno QUI dentro,
          non direttamente in <table> (era l'avviso nella console). */}
      <tbody>
        {/* map trasforma ogni assegnazione in una riga <tr>.
            key={r.id} serve a React per riconoscere ogni riga. */}
        {assegnazioni.map((r) => (
          <tr key={r.id}>
            {mostraDipendente && (
              <td style={styles.cella}>{r.dipendente.nome} {r.dipendente.cognome}</td>
            )}

            {/* corso è un oggetto { id, titolo, durataOre, obbligatorio }:
                prendiamo il titolo, e la durata nella colonna dopo la categoria. */}
            <td style={styles.cella}>{r.corso.titolo}</td>

            {/* categoria è un oggetto { id, descrizione }: ci serve la descrizione */}
            <td style={styles.cella}>{r.categoria.descrizione}</td>

            <td style={styles.cella}>{r.corso.durataOre} ore</td>

            <td style={styles.cella}>{formattaData(r.dataAssegnazione)}</td>

            <td style={styles.cella}>{formattaData(r.dataScadenza)}</td>

            {/* Lo stile della pillola è la base + il colore del suo stato:
                {...a, ...b} unisce due oggetti in uno. */}
            <td style={styles.cella}>
              <span style={{ ...styles.pillola, ...coloriStato[r.stato] }}>
                {r.stato}
              </span>
            </td>

            {/* dataCompletamento vale null finché il corso non è completato:
                in quel caso mostriamo un trattino invece di chiamare
                formattaData, che su null andrebbe in errore (null.split). */}
            <td style={styles.cella}>
              {r.dataCompletamento ? formattaData(r.dataCompletamento) : "—"}
            </td>

            {/* Si può completare solo un corso ancora aperto: "Assegnato"
                oppure "Scaduto" (anche in ritardo si può completare, la data
                di completamento mostrerà il ritardo). Per "Completato" e
                "Annullato" mostriamo solo un trattino.

                onClick={() => onCompleta(r.id)}: scriviamo una "freccia"
                e non onClick={onCompleta(r.id)}, perché così la funzione parte
                SOLO al click. Senza freccia partirebbe subito, mentre React
                disegna la tabella, completando tutto da sola!
                r.id dice alla pagina QUALE assegnazione è stata cliccata.

                variante e dimensione cambiale tu come preferisci. */}
            {/* Il referente può MODIFICARE e ANNULLARE solo un'assegnazione
                ancora aperta (le stesse regole del backend, che altrimenti
                risponde 409). ELIMINARE invece si può sempre: per questo
                "Elimina" sta fuori dalla condizione. */}
            {mostraAzioni && (
              <td style={styles.cella}>
                {/* Il dipendente: "Dettaglio" su tutte le righe,
                    "Segna come completato" solo su quelle ancora aperte. */}
                {mostraBottoneCompleta && (
                  <div style={styles.bottoniAzioni}>
                    {onDettaglio && (
                      <Bottoni
                        testo="Dettaglio"
                        type="button"
                        onClick={() => onDettaglio(r.id)}
                        variante="fantasmino"
                        dimensione="piccolo"
                      />
                    )}
                    {(r.stato === "Assegnato" || r.stato === "Scaduto") && (
                      <Bottoni
                        testo="Segna come completato"
                        type="button"
                        onClick={() => onCompleta(r.id)}
                        variante="primario"
                        dimensione="piccolo"
                      />
                    )}
                  </div>
                )}

                {mostraBottoniReferente && (
                  <div style={styles.bottoniAzioni}>
                    {(r.stato === "Assegnato" || r.stato === "Scaduto") && (
                      <>
                        {/* A onModifica passiamo tutta la riga (r), non solo
                            l'id: al form servono i valori per riempire i campi. */}
                        <Bottoni
                          testo="Modifica"
                          type="button"
                          onClick={() => onModifica(r)}
                          variante="abbinato"
                          dimensione="piccolo"
                        />
                        <Bottoni
                          testo="Annulla"
                          type="button"
                          onClick={() => onAnnulla(r.id)}
                          variante="fantasmino"
                          dimensione="piccolo"
                        />
                      </>
                    )}
                    <Bottoni
                      testo="Elimina"
                      type="button"
                      onClick={() => onElimina(r.id)}
                      variante="pericolo"
                      dimensione="piccolo"
                    />
                  </div>
                )}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default TabellaAssegnazioni
