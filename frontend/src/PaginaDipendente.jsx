// ============================================================
// PASSO 1 – GLI IMPORT
// ============================================================
import { useState, useEffect } from "react"        // stato + "fai qualcosa quando la pagina si apre"
import { useNavigate } from "react-router-dom"     // per tornare al login se serve
import TabellaRichieste from "./TabellaRichieste"  // la tabella in comune con il responsabile


import FormNuovaRichiesta from "./FormNuovaRichiesta"  // il form che compare con "Nuova richiesta"
import { LogOut, Plus } from "lucide-react"         // icone dei bottoni "Esci" e "Nuova richiesta"
import Bottoni from "./Bottoni"                    // il tuo bottone, per "Esci" e "Nuova richiesta"

// LO STILE DELLA PAGINA
// Gli stili sono in stiliPagine.js, in comune con PaginaResponsabile:
// le due pagine hanno lo stesso aspetto, così li scriviamo una volta sola
// (dentro c'è anche lo sfondo verde che avevi scelto).
import styles from "./stiliPagine"


function PaginaDipendente() {

  // ============================================================
  // PASSO 2 – LO STATO
  // richieste parte da [] (array vuoto), non da null:
  // TabellaRichieste fa richieste.map(...), che su [] funziona
  // (non disegna righe) mentre su null andrebbe in errore.
  // ============================================================
  const [richieste, setRichieste] = useState([])   // le richieste arrivate dal backend
  const [errore, setErrore] = useState("")         // messaggio d'errore ("" = nessuno)
  // false = form nascosto. Il bottone "Nuova richiesta" lo mette a true,
  // "Annulla" (dentro il form) lo rimette a false.
  const [mostraForm, setMostraForm] = useState(false)
  const navigate = useNavigate()                   // funzione per cambiare pagina


  // ============================================================
  // PASSO 3 – useEffect: CARICARE I DATI QUANDO LA PAGINA SI APRE
  // Il [] alla fine vuol dire "esegui solo la prima volta".
  // Senza [], l'effetto ripartirebbe a ogni ridisegno: setRichieste
  // provoca un ridisegno → nuova fetch → nuovo ridisegno → all'infinito.
  //
  // La funzione passata a useEffect NON può essere async,
  // quindi dentro ne creiamo una (caricaRichieste) e la chiamiamo subito.
  // ============================================================
  useEffect(() => {

    async function caricaRichieste() {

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
        // e ti restituisce SOLO le tue richieste.
        const risposta = await fetch("/api/richieste", {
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
          setErrore("Impossibile caricare le richieste")
          return
        }

        // ---- PASSO 7 – SALVARE I DATI ----
        // .json() trasforma il testo della risposta in un array di oggetti
        // { id, dataInizio, dataFine, stato, categoria, motivazione, ... }.
        // setRichieste aggiorna lo stato → React ridisegna → la tabella si riempie.
        const dati = await risposta.json()
        setRichieste(dati)
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaRichieste()   // la chiamiamo subito
  }, [])
  // NOTA: in sviluppo vedrai DUE chiamate GET /api/richieste nel terminale
  // del backend. È normale: lo StrictMode (main.jsx) esegue gli effetti
  // due volte apposta per scovare i bug. Dopo "npm run build" è una sola.


  // ---- QUANDO IL BACKEND HA CREATO LA RICHIESTA ----
  // FormNuovaRichiesta la chiama passandoci la richiesta appena salvata.
  // [nuova, ...richieste] crea un NUOVO array: prima la nuova, poi tutte
  // le vecchie (i ... "spargono" gli elementi del vecchio array).
  // Non usiamo richieste.push(nuova): React si accorge del cambiamento
  // solo se gli passiamo un array nuovo, non lo stesso modificato.
  // Anche il contatore "In attesa" sale da solo, perché è calcolato da richieste.
  function aggiungiRichiesta(nuova) {
    setRichieste([nuova, ...richieste])
    setMostraForm(false)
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
  const inAttesa = richieste.filter((r) => r.stato === "In attesa").length
  const approvate = richieste.filter((r) => r.stato === "Approvato").length
  const rifiutate = richieste.filter((r) => r.stato === "Rifiutato").length


  // ============================================================
  // PASSO 8 – IL RETURN
  // Il return può restituire UN SOLO elemento "padre":
  // per questo mettiamo tutto dentro un <div>.
  // Ogni elemento riceve il suo stile con  style={styles.nomeChiave}
  // ============================================================
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        {/* INTESTAZIONE: titolo a sinistra, "Esci" a destra */}
        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Le mie richieste</h1>
            <p style={styles.sottotitolo}>I tuoi permessi e il loro stato</p>
          </div>

          {/* I due bottoni stanno in un <div> con display flex: così
              l'intestazione ha ancora due soli figli (titolo e bottoni)
              e space-between li tiene ai due lati, invece di mettere
              "Nuova richiesta" in mezzo. */}
          <div style={{ display: "flex", gap: "12px" }}>
            {/* () => setMostraForm(true) è una funzione che verrà eseguita
                AL CLICK. Scrivere onClick={setMostraForm(true)} la
                eseguirebbe subito, mentre React disegna la pagina. */}
            <Bottoni
              testo={<><Plus size={18} /> Nuova richiesta</>}
              onClick={() => setMostraForm(true)}
              type="button"
              variante="primario"
              dimensione="piccolo"
            />

            {/* Il tuo componente Bottoni: onClick={esci} esegue esci() al click.
                variante e dimensione cambiali tu come preferisci. */}
            <Bottoni
              testo={<><LogOut size={18} /> Esci</>}
              onClick={esci}
              type="button"
              variante="abbinato"
              dimensione="piccolo"
            />
          </div>
        </header>

        {/* IL FORM: compare solo se mostraForm è true (come per errore qui sotto).
            Gli passiamo due funzioni: cosa fare quando la richiesta è creata
            e cosa fare quando si clicca "Annulla". */}
        {mostraForm && (
          <FormNuovaRichiesta
            onCreata={aggiungiRichiesta}
            onAnnulla={() => setMostraForm(false)}
          />
        )}

        {/* CONTATORI */}
        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{inAttesa}</div>
            In attesa
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{approvate}</div>
            Approvate
          </div>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{rifiutate}</div>
            Rifiutate
          </div>
        </div>

        {/* Il messaggio compare solo se errore non è "" */}
        {errore && <p style={styles.errore}>{errore}</p>}

        {/* LA TABELLA dentro il riquadro di vetro.
            Il dipendente vede solo le sue richieste: niente colonna
            "Dipendente" e niente bottoni per approvare. */}
        <div style={styles.riquadro}>
          <TabellaRichieste richieste={richieste} />
        </div>

      </div>
    </div>
  )
}

export default PaginaDipendente
