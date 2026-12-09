// ============================================================
// Questa pagina è uguale a PaginaDipendente.jsx: guarda lì
// i commenti passo per passo. Qui sono segnate solo le DIFFERENZE.
// ============================================================
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import TabellaRichieste from "./TabellaRichieste"
import Bottoni from "./Bottoni"
import { LogOut, Plus, BookOpen } from "lucide-react"   // icone di "Esci", "Nuova assegnazione" e "Catalogo corsi"
// DIFFERENZA: solo il referente ha il form per assegnare (o modificare) un corso.
import FormAssegnazione from "./FormAssegnazione"
// DIFFERENZA: le tendine per filtrare le assegnazioni.
import FiltriAssegnazioni from "./FiltriAssegnazioni"

// DIFFERENZA: nessuna. Gli stili sono in stiliPagine.js, in comune
// con PaginaDipendente (lo sfondo verde che avevi scelto è lì).
import styles from "./stiliPagine"


function PaginaReferente() {

  // PASSO 2 – LO STATO (uguale al dipendente)
  // Si chiama "assegnazioni" e non "corsi": ogni riga è un corso dato a un
  // dipendente, con il suo stato. I "corsi" sono il catalogo (/api/corsi).
  const [assegnazioni, setAssegnazioni] = useState([])
  const [errore, setErrore] = useState("")
  // false = form nascosto. Il bottone "Nuova assegnazione" lo mette a true,
  // "Annulla" (dentro il form) lo rimette a false.
  const [mostraForm, setMostraForm] = useState(false)
  // null = il form crea una NUOVA assegnazione.
  // Una riga della tabella = il form MODIFICA quella riga.
  const [daModificare, setDaModificare] = useState(null)
  // I filtri scelti nelle tendine. "" = nessun filtro su quel campo.
  // All'inizio sono tutti vuoti: si vedono tutte le assegnazioni.
  const [filtri, setFiltri] = useState({ utenteId: "", corsoId: "", categoriaId: "", stato: "" })
  const navigate = useNavigate()


  // PASSO 3 – useEffect
  // DIFFERENZA: alla fine c'è [filtri] invece di []. Vuol dire "esegui la
  // prima volta E ogni volta che filtri cambia": quando si sceglie un
  // filtro, la fetch riparte da sola con il nuovo indirizzo.
  useEffect(() => {

    async function caricaAssegnazioni() {

      // PASSO 4 – IL TOKEN (uguale)
      const token = localStorage.getItem("token")
      if (!token) {
        navigate("/")
        return
      }

      try {
        // PASSO 5 – LA FETCH
        // DIFFERENZA: l'indirizzo è lo stesso del dipendente, ma il backend
        // legge dal token che sei un referente e restituisce le assegnazioni
        // di TUTTI i dipendenti.
        //
        // I FILTRI NELL'INDIRIZZO (la "query string", dopo il ?):
        // URLSearchParams trasforma un oggetto in testo per l'indirizzo,
        //   { stato: "Scaduto", categoriaId: "2" } → "stato=Scaduto&categoriaId=2"
        // e si occupa da solo dei caratteri speciali (spazi, accenti...).
        // Prima togliamo i filtri vuoti: Object.entries trasforma l'oggetto
        // in coppie [nome, valore], filter tiene quelle con un valore.
        const filtriScelti = Object.entries(filtri).filter(([, valore]) => valore !== "")
        const query = new URLSearchParams(filtriScelti).toString()
        const indirizzo = query ? `/api/assegnazioni-corsi?${query}` : "/api/assegnazioni-corsi"

        const risposta = await fetch(indirizzo, {
          headers: { Authorization: `Bearer ${token}` },
        })

        // PASSO 6 – CONTROLLARE LA RISPOSTA (uguale)
        if (risposta.status === 401) {
          localStorage.removeItem("token")
          navigate("/")
          return
        }
        if (!risposta.ok) {
          setErrore("Impossibile caricare le assegnazioni")
          return
        }

        // PASSO 7 – SALVARE I DATI (uguale)
        const dati = await risposta.json()
        setAssegnazioni(dati)
        setErrore("")
      } catch {
        setErrore("Il server non risponde. Hai avviato il backend?")
      }
    }

    caricaAssegnazioni()
  }, [filtri])


  // ============================================================
  // ANNULLA (solo nel referente)
  // È la stessa struttura di completa() nel dipendente: cambia solo
  // l'ultima parte dell'indirizzo, "annulla" invece di "completa".
  //   id → quale assegnazione (ce lo passa la tabella)
  // ============================================================
  async function annulla(id) {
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
      // L'id va DENTRO l'indirizzo: es. /api/assegnazioni-corsi/7/annulla.
      // Non serve un body: al backend basta sapere quale assegnazione
      // (dall'indirizzo) e chi la annulla (dal token).
      const risposta = await fetch(`/api/assegnazioni-corsi/${id}/annulla`, {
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
        // es. 409 "L'assegnazione è già chiusa (stato Completato)" se nel
        // frattempo il dipendente l'ha completata, oppure 404 se non esiste.
        const dati = await risposta.json()
        setErrore(dati.errore ?? "Operazione non riuscita")
        return
      }

      // ---- 3. AGGIORNARE LA TABELLA ----
      // Il backend risponde con l'assegnazione aggiornata (stato "Annullato"):
      // sostituiamo solo quella riga, con map, come in completa().
      const aggiornata = await risposta.json()
      setAssegnazioni((vecchie) =>
        vecchie.map((a) => (a.id === id ? aggiornata : a))
      )
      // I contatori qui sotto si aggiornano da soli: sono calcolati
      // da "assegnazioni" a ogni ridisegno.
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    }
  }


  // ============================================================
  // ELIMINA (solo nel referente)
  // DELETE /api/assegnazioni-corsi/:id → 204 No Content: il backend
  // non manda nessun body, quindi qui NON facciamo risposta.json().
  // ============================================================
  async function elimina(id) {
    // window.confirm mostra la finestra del browser con OK / Annulla
    // e restituisce true solo se si clicca OK. Eliminare non si può
    // disfare, quindi chiediamo conferma.
    if (!window.confirm("Eliminare definitivamente questa assegnazione?")) return

    const token = localStorage.getItem("token")
    if (!token) {
      navigate("/")
      return
    }

    setErrore("")

    try {
      const risposta = await fetch(`/api/assegnazioni-corsi/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (risposta.status === 401) {
        localStorage.removeItem("token")
        navigate("/")
        return
      }
      if (!risposta.ok) {
        // Qui il body c'è: è il messaggio d'errore (es. 404).
        const dati = await risposta.json()
        setErrore(dati.errore ?? "Operazione non riuscita")
        return
      }

      // filter tiene tutte le righe TRANNE quella eliminata
      // e restituisce un array nuovo, come vuole React.
      setAssegnazioni((vecchie) => vecchie.filter((a) => a.id !== id))
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    }
  }


  // ---- APRIRE IL FORM ----
  // Nuova: nessuna riga da modificare. Modifica: la riga cliccata.
  // In tutti e due i casi il form compare.
  function apriNuova() {
    setDaModificare(null)
    setMostraForm(true)
  }

  function apriModifica(assegnazione) {
    setDaModificare(assegnazione)
    setMostraForm(true)
  }

  function chiudiForm() {
    setMostraForm(false)
    setDaModificare(null)
  }


  // ---- QUANDO IL BACKEND HA SALVATO L'ASSEGNAZIONE ----
  // FormAssegnazione la chiama passandoci l'assegnazione salvata.
  // Nuova: [salvata, ...assegnazioni] crea un NUOVO array con lei in cima
  //   (i ... "spargono" gli elementi del vecchio array).
  // Modifica: con map sostituiamo solo la riga con lo stesso id, come in annulla().
  // Non usiamo push né modifichiamo l'array "a mano": React si accorge del
  // cambiamento solo se gli passiamo un array nuovo.
  function salvaAssegnazione(salvata) {
    if (daModificare) {
      setAssegnazioni((vecchie) =>
        vecchie.map((a) => (a.id === salvata.id ? salvata : a))
      )
    } else {
      setAssegnazioni((vecchie) => [salvata, ...vecchie])
    }
    chiudiForm()
  }


  // ESCI (uguale al dipendente)
  function esci() {
    localStorage.removeItem("token")
    navigate("/")
  }

  // CONTATORI (come nel dipendente, più gli annullati)
  const assegnati  = assegnazioni.filter((a) => a.stato === "Assegnato").length
  const completati = assegnazioni.filter((a) => a.stato === "Completato").length
  const scaduti    = assegnazioni.filter((a) => a.stato === "Scaduto").length
  const annullati  = assegnazioni.filter((a) => a.stato === "Annullato").length


  // PASSO 8 – IL RETURN
  // DIFFERENZE: il titolo e le due props della tabella:
  //   mostraDipendente    → colonna con nome e cognome del dipendente
  //   mostraBottoniReferente → colonna "Azioni" con Modifica, Annulla ed Elimina
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>

        <header style={styles.intestazione}>
          <div>
            <h1 style={styles.titolo}>Tutte le assegnazioni</h1>
            <p style={styles.sottotitolo}>I corsi assegnati ai dipendenti e il loro stato</p>
          </div>
          {/* I due bottoni stanno in un <div> con display flex: così
              l'intestazione ha ancora due soli figli (titolo e bottoni)
              e space-between li tiene ai due lati. */}
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {/* Porta alla pagina del catalogo (Route "/referente/corsi" in App.jsx). */}
            <Bottoni
              testo={<><BookOpen size={18} /> Catalogo corsi</>}
              onClick={() => navigate("/referente/corsi")}
              type="button"
              variante="fantasmino"
              dimensione="piccolo"
            />

            {/* () => setMostraForm(true) è una funzione che verrà eseguita
                AL CLICK. Scrivere onClick={setMostraForm(true)} la
                eseguirebbe subito, mentre React disegna la pagina. */}
            <Bottoni
              testo={<><Plus size={18} /> Nuova assegnazione</>}
              onClick={apriNuova}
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

        {/* IL FORM: compare solo se mostraForm è true.
            assegnazione → null per una nuova, la riga per una modifica.
            key: React riusa un componente già sullo schermo e il suo stato
            NON riparte. Se si clicca "Modifica" su un'altra riga con il form
            già aperto, i campi resterebbero quelli vecchi. Cambiando key
            (l'id della riga, oppure "nuova") React crea un form nuovo,
            con i campi riempiti dalla riga giusta. */}
        {mostraForm && (
          <FormAssegnazione
            key={daModificare ? daModificare.id : "nuova"}
            assegnazione={daModificare}
            onSalvata={salvaAssegnazione}
            onAnnulla={chiudiForm}
          />
        )}

        <div style={styles.contatori}>
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{assegnati}</div>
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
          <div style={styles.contatore}>
            <div style={styles.numeroContatore}>{annullati}</div>
            Annullati
          </div>
        </div>

        {/* I FILTRI: gli passiamo i filtri attuali e la funzione per
            cambiarli. setFiltri cambia lo stato → l'useEffect riparte
            → nuova fetch → la tabella mostra solo le righe filtrate. */}
        <FiltriAssegnazioni filtri={filtri} onCambia={setFiltri} />

        {errore && <p style={styles.errore}>{errore}</p>}

        <div style={styles.riquadro}>
          <TabellaRichieste
            richieste={assegnazioni}
            mostraDipendente={true}
            mostraBottoniReferente={true}
            // Passiamo alla tabella le funzioni da chiamare al click:
            // la tabella ci darà l'id della riga cliccata (la riga intera
            // per onModifica).
            onModifica={apriModifica}
            onAnnulla={annulla}
            onElimina={elimina}
          />
        </div>

      </div>
    </div>
  )
}

export default PaginaReferente
