// ============================================================
// PASSO 1 – GLI IMPORT
// ============================================================
import { useState, useEffect } from "react"        // stato + "fai qualcosa quando la pagina si apre"
import { useNavigate } from "react-router-dom"     // per tornare al login se serve
import TabellaAssegnazioni from "./TabellaAssegnazioni"  // la tabella in comune con il referente
import FiltriAssegnazioni from "./FiltriAssegnazioni"  // le tendine dei filtri, in comune con il referente
import DettaglioAssegnazione from "./DettaglioAssegnazione"  // il riquadro "Dettaglio" di un corso
import { LogOut } from "lucide-react"              // icona del bottone "Esci"
import Bottoni from "./Bottoni"                    // il tuo bottone, per "Esci"

// LO STILE DELLA PAGINA
// Gli stili sono in stiliPagine.js, in comune con PaginaReferente:
// le due pagine hanno lo stesso aspetto, così li scriviamo una volta sola
// (dentro c'è anche lo sfondo verde che avevi scelto).
import styles from "./stiliPagine"


function PaginaDipendente() {

  // ============================================================
  // PASSO 2 – LO STATO
  // assegnazioni parte da [] (array vuoto), non da null:
  // TabellaAssegnazioni fa assegnazioni.map(...), che su [] funziona
  // (non disegna righe) mentre su null andrebbe in errore.
  // ============================================================
  const [assegnazioni, setAssegnazioni] = useState([])   // le assegnazioni arrivate dal backend
  const [errore, setErrore] = useState("")         // messaggio d'errore ("" = nessuno)
  // I filtri del dipendente (la traccia: stato, categoria, scadenza).
  // "" = nessun filtro. Con stato "Completato" si vedono i corsi completati,
  // con "Assegnato" o "Scaduto" quelli ancora da fare.
  const [filtri, setFiltri] = useState({ categoriaId: "", stato: "", scadenzaEntro: "" })
  // L'id dell'assegnazione di cui vedere il dettaglio. null = riquadro chiuso.
  const [idDettaglio, setIdDettaglio] = useState(null)
  const navigate = useNavigate()                   // funzione per cambiare pagina


  // ============================================================
  // PASSO 3 – useEffect: CARICARE I DATI QUANDO LA PAGINA SI APRE
  // Il [] alla fine vuol dire "esegui solo la prima volta".
  // Senza [], l'effetto ripartirebbe a ogni ridisegno: setAssegnazioni
  // provoca un ridisegno → nuova fetch → nuovo ridisegno → all'infinito.
  //
  // La funzione passata a useEffect NON può essere async,
  // quindi dentro ne creiamo una (caricaAssegnazioni) e la chiamiamo subito.
  // ============================================================
  useEffect(() => {

    async function caricaAssegnazioni() {

      // ---- PASSO 4 – PRENDERE IL TOKEN ----
      // È quello che Login.jsx ha salvato con localStorage.setItem("token", ...).
      const token = localStorage.getItem("token")

      // Se non c'è, l'utente non ha fatto il login: lo rimandiamo al login.
      if (!token) {
        navigate("/")
        return
      }

      // try / catch: se il backend è spento la fetch "esplode"
      // e si salta nel catch, come nel Login.
      try {
        // ---- PASSO 5 – LA FETCH CON IL TOKEN ----
        // Il metodo è GET, che è quello predefinito: non serve scriverlo.
        // Non c'è body. C'è invece l'intestazione Authorization:
        // "Bearer " + token è il formato che il backend si aspetta.
        // Il backend legge il token, capisce che sei un dipendente
        // e ti restituisce SOLO le tue assegnazioni (i corsi assegnati a te).
        //
        // I filtri vanno nell'indirizzo, dopo il ? (come in PaginaReferente):
        // togliamo quelli vuoti e URLSearchParams scrive "stato=Scaduto&...".
        const filtriScelti = Object.entries(filtri).filter(([, valore]) => valore !== "")
        const query = new URLSearchParams(filtriScelti).toString()
        const indirizzo = query ? `/api/assegnazioni-corsi?${query}` : "/api/assegnazioni-corsi"

        const risposta = await fetch(indirizzo, {
          headers: { Authorization: `Bearer ${token}` },
        })

        // ---- PASSO 6 – CONTROLLARE LA RISPOSTA ----
        // 401 = token scaduto (dura 1 ora) o non valido:
        // lo cancelliamo e torniamo al login.
        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }

        // Qualsiasi altro errore (risposta.ok è false se il codice
        // non è tra 200 e 299): mostriamo un messaggio.
        if (!risposta.ok) {
          setErrore("Impossibile caricare i corsi assegnati")
          return
        }

        // ---- PASSO 7 – SALVARE I DATI ----
        // .json() trasforma il testo della risposta in un array di oggetti
        // { id, corso: { titolo, durataOre, ... }, categoria, dataAssegnazione,
        //   dataScadenza, stato, dataCompletamento, ... }.
        // setAssegnazioni aggiorna lo stato → React ridisegna → la tabella si riempie.
        const dati = await risposta.json()
        setAssegnazioni(dati)
        setErrore("")
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaAssegnazioni()   // la chiamiamo subito
  }, [filtri])
  // [filtri] invece di []: l'effetto riparte anche ogni volta che si
  // cambia un filtro, così la tabella si aggiorna da sola.
  // NOTA: in sviluppo vedrai DUE chiamate GET /api/assegnazioni-corsi nel terminale
  // del backend. È normale: lo StrictMode (main.jsx) esegue gli effetti
  // due volte apposta per scovare i bug. Dopo "npm run build" è una sola.


  // ============================================================
  // SEGNA COME COMPLETATO
  // Viene da valuta() di PaginaReferente: lì i bottoni erano due
  // (approva / rifiuta), qui l'azione è una sola, quindi basta l'id.
  //   id → quale assegnazione (ce lo passa la tabella)
  // ============================================================
  async function completa(id) {
    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/")
      return
    }

    // Togliamo un eventuale errore vecchio prima di riprovare.
    setErrore("")

    try {
      // ---- 1. LA RICHIESTA ----
      // Il metodo è PUT (modifica qualcosa che esiste già).
      // L'id va DENTRO l'indirizzo: es. /api/assegnazioni-corsi/5/completa.
      // Non serve un body: al backend basta sapere quale assegnazione
      // (dall'indirizzo) e chi la completa (dal token). La data di
      // completamento la mette il backend (oggi).
      const risposta = await fetch(`/api/assegnazioni-corsi/${id}/completa`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token}` },
      })

      // ---- 2. GLI ERRORI ----
      if (risposta.status === 401) {          // token scaduto
        localStorage.removeItem("token")
        navigate("/")
        return
      }
      if (!risposta.ok) {
        // Il backend spiega cosa non va in { errore: "..." }:
        // es. 409 "L'assegnazione è già chiusa (stato Annullato)" se nel
        // frattempo il referente l'ha annullata, oppure 404 se non esiste.
        const dati = await risposta.json()
        setErrore(dati.errore ?? "Operazione non riuscita")
        return
      }

      // ---- 3. AGGIORNARE LA TABELLA ----
      // Il backend risponde con l'assegnazione aggiornata (stato "Completato"
      // e data di completamento). Invece di ricaricare tutto, sostituiamo
      // solo quella riga:
      //   map scorre l'array e restituisce un array NUOVO;
      //   per l'assegnazione con lo stesso id mettiamo quella aggiornata,
      //   per le altre lasciamo quella che c'era.
      // In React lo stato non si modifica "a mano" (assegnazioni[3].stato = ...):
      // si crea sempre un array nuovo e lo si passa a setAssegnazioni.
      // La forma  setAssegnazioni((vecchie) => ...)  usa il valore più recente
      // dello stato, anche se nel frattempo è cambiato.
      const aggiornata = await risposta.json()
      setAssegnazioni((vecchie) =>
        vecchie.map((r) => (r.id === id ? aggiornata : r))
      )
      // I contatori si aggiornano da soli: sono calcolati da "assegnazioni"
      // a ogni ridisegno (uno in meno tra i da completare, uno in più
      // tra i completati).
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    }
  }


  // ---- ESCI ----
  // Cancelliamo il token e torniamo al login.
  function esci() {
    localStorage.removeItem("token")
    navigate("/")
  }

  // ---- CONTATORI ----
  // filter tiene solo gli elementi per cui la condizione è vera;
  // .length dice quanti sono rimasti.
  // Gli annullati non li contiamo: il referente li ha tolti, non sono più da fare.
  const daCompletare = assegnazioni.filter((r) => r.stato === "Assegnato").length
  const scaduti = assegnazioni.filter((r) => r.stato === "Scaduto").length
  const completati = assegnazioni.filter((r) => r.stato === "Completato").length


  // ============================================================
  // PASSO 8 – IL RETURN
  // Il return può restituire UN SOLO elemento "padre":
  // per questo mettiamo tutto dentro un <div>.
  // Ogni elemento riceve il suo stile con  style={styles.nomeChiave}
  // ============================================================
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        {/* INTESTAZIONE: titolo a sinistra, "Esci" a destra.
            Niente bottone "Nuovo": i corsi li assegna il referente,
            il dipendente può solo segnarli come completati. */}
        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>I miei corsi</h1>
            <p style={styles.sottotitolo}>I corsi assegnati a te e il loro stato</p>
          </div>

          {/* Il tuo componente Bottoni: onClick={esci} esegue esci() al click.
              variante e dimensione cambiali tu come preferisci. */}
          <Bottoni
            testo={<><LogOut size={18} /> Esci</>}
            onClick={esci}
            type="button"
            variante="abbinato"
            dimensione="piccolo"
          />
        </header>

        {/* CONTATORI */}
        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{daCompletare}</div>
            Da completare
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{scaduti}</div>
            Scaduti
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{completati}</div>
            Completati
          </div>
        </div>

        {/* IL DETTAGLIO: compare solo se idDettaglio non è null.
            Lo chiude "Chiudi", che rimette idDettaglio a null. */}
        {idDettaglio !== null && (
          <DettaglioAssegnazione id={idDettaglio} onChiudi={() => setIdDettaglio(null)} />
        )}

        {/* I FILTRI: referente={false} mostra le tendine del dipendente. */}
        <FiltriAssegnazioni filtri={filtri} onCambia={setFiltri} referente={false} />

        {/* Il messaggio compare solo se errore non è "" */}
        {errore && <p style={styles.errore}>{errore}</p>}

        {/* LA TABELLA dentro il riquadro di vetro.
            Il dipendente vede solo i suoi corsi: niente colonna "Dipendente",
            ma la colonna con il bottone "Segna come completato".
            La tabella ci darà l'id della riga cliccata. */}
        <div style={styles.riquadro}>
          <TabellaAssegnazioni
            assegnazioni={assegnazioni}
            mostraBottoneCompleta={true}
            onCompleta={completa}
            onDettaglio={setIdDettaglio}
          />
        </div>

      </div>
    </div>
  )
}

export default PaginaDipendente
