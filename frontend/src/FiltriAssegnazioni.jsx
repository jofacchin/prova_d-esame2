// ============================================================
// FILTRI DELLE ASSEGNAZIONI
// Una riga di tendine sopra la tabella. Il componente NON fa la ricerca:
// dice solo alla pagina "i filtri sono cambiati", e la pagina rifà la
// fetch con i filtri nell'indirizzo (es. ?stato=Scaduto&categoriaId=2).
// Il filtro vero lo fa il backend, con la query parametrizzata.
//
// Lo usano tutte e due le pagine, con tendine diverse:
//   referente  → dipendente, corso, categoria, stato
//   dipendente → categoria, stato, "scadenza entro il"
//
// Riceve tre "props":
//   filtri       → oggetto con un campo per filtro (es. { categoriaId, stato, ... }):
//                  "" vuol dire "nessun filtro" su quel campo
//   onCambia(f)  → la chiamiamo con l'oggetto dei filtri aggiornato
//   referente    → true (predefinito) per la pagina del referente,
//                  false per quella del dipendente
// ============================================================

import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { FilterX } from "lucide-react"   // icona di "Azzera filtri"
import Bottoni from "./Bottoni"


// ---- STILI ----
const styles = {
  // Le tendine affiancate. flexWrap le manda a capo se lo schermo è stretto.
  riga: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    alignItems: "flex-end",
  },
  // Etichetta sopra la tendina, come nel form.
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
    fontSize: "14px",
    flex: "1 1 160px",
  },
  // Testo scuro sullo sfondo chiaro della tendina, come nel form.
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


// Gli stati della traccia: sono fissi, non serve chiederli al backend.
const STATI = ["Assegnato", "Completato", "Scaduto", "Annullato"]


function FiltriAssegnazioni({ filtri, onCambia, referente = true }) {

  // Le opzioni delle tendine. Partono da [] perché facciamo .map
  const [dipendenti, setDipendenti] = useState([])
  const [corsi, setCorsi] = useState([])
  const [categorie, setCategorie] = useState([])
  const navigate = useNavigate()


  // ---- CARICARE LE OPZIONI QUANDO I FILTRI COMPAIONO ----
  // Tre fetch, una per tendina. Qui i corsi sono TUTTI (senza ?attivo=true):
  // anche un corso disattivato può avere assegnazioni da cercare.
  // Il dipendente fa solo quella delle categorie: /api/utenti/dipendenti
  // e /api/corsi sono solo per i referenti (gli risponderebbero 403).
  useEffect(() => {

    async function caricaOpzioni() {
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      // Se le opzioni non arrivano, le tendine restano con "Tutti" e basta:
      // la tabella funziona lo stesso, per questo qui non mostriamo errori.
      try {
        const intestazioni = { headers: { Authorization: `Bearer ${token}` } }
        const rispostaCategorie = await fetch("/api/categorie", intestazioni)
        if (rispostaCategorie.ok) setCategorie(await rispostaCategorie.json())

        if (referente) {
          const rispostaDipendenti = await fetch("/api/utenti/dipendenti", intestazioni)
          const rispostaCorsi = await fetch("/api/corsi", intestazioni)
          if (rispostaDipendenti.ok) setDipendenti(await rispostaDipendenti.json())
          if (rispostaCorsi.ok) setCorsi(await rispostaCorsi.json())
        }
      } catch {
        // backend spento: lo segnala già la pagina, che fa la sua fetch
      }
    }

    caricaOpzioni()
  }, [])


  // ---- QUANDO CAMBIA UNA TENDINA ----
  // { ...filtri, [nome]: valore } crea un oggetto NUOVO: copia tutti i
  // filtri e sostituisce solo quello cambiato. [nome] tra parentesi quadre
  // vuol dire "la proprietà che si chiama come il valore di nome"
  // (es. nome = "stato" → { ...filtri, stato: "Scaduto" }).
  // Così basta UNA funzione per tutte le tendine.
  function cambia(nome, valore) {
    onCambia({ ...filtri, [nome]: valore })
  }

  // Tutti i filtri vuoti = nessun filtro.
  // Object.keys(filtri) dà i nomi dei filtri (diversi nelle due pagine):
  // per ognuno creiamo la coppia [nome, ""], e Object.fromEntries
  // rimette le coppie in un oggetto → { categoriaId: "", stato: "", ... }.
  function azzera() {
    onCambia(Object.fromEntries(Object.keys(filtri).map((nome) => [nome, ""])))
  }


  // ---- IL RETURN ----
  // Ogni tendina ha come prima opzione value="" ("Tutti"): scegliendola
  // il filtro su quel campo sparisce.
  // {referente && (...)} : quella parte compare solo nella pagina del referente,
  // {!referente && (...)}: solo in quella del dipendente.
  return (
    <div style={styles.riga}>

      {referente && (
      <>
      <label style={styles.etichetta}>
        Dipendente
        <select
          style={styles.campo}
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

      <label style={styles.etichetta}>
        Corso
        <select
          style={styles.campo}
          value={filtri.corsoId}
          onChange={(e) => cambia("corsoId", e.target.value)}
        >
          <option value="">Tutti</option>
          {corsi.map((c) => (
            <option key={c.id} value={c.id}>
              {c.titolo}
            </option>
          ))}
        </select>
      </label>
      </>
      )}

      <label style={styles.etichetta}>
        Categoria
        <select
          style={styles.campo}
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

      <label style={styles.etichetta}>
        Stato
        <select
          style={styles.campo}
          value={filtri.stato}
          onChange={(e) => cambia("stato", e.target.value)}
        >
          <option value="">Tutti</option>
          {STATI.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      {/* Solo per il dipendente: i corsi che scadono ENTRO questa data
          (filtro "scadenzaEntro" del backend, formato AAAA-MM-GG). */}
      {!referente && (
        <label style={styles.etichetta}>
          Scadenza entro il
          <input
            style={styles.campo}
            type="date"
            value={filtri.scadenzaEntro}
            onChange={(e) => cambia("scadenzaEntro", e.target.value)}
          />
        </label>
      )}

      <Bottoni
        testo={<><FilterX size={18} /> Azzera</>}
        onClick={azzera}
        type="button"
        variante="fantasmino"
        dimensione="piccolo"
      />

    </div>
  )
}

export default FiltriAssegnazioni
