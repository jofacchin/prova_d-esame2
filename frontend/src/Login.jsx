// ============================================================
// PASSO 1 – GLI IMPORT
// Prima di tutto importiamo ciò che ci serve da altri file.
// ============================================================

// useState è un "hook" di React: serve a creare una variabile che,
// quando cambia, fa ridisegnare il componente sullo schermo.
import { useState } from "react"
// Link è il componente di React Router per i collegamenti a un'altra pagina.
import { useNavigate, Link } from "react-router-dom"

// Icone già pronte dalla libreria lucide-react.
// Ogni icona è un componente: si usa come <Mail />, <Lock /> ecc.
import { Mail, Lock, Eye, EyeOff, LogIn } from "lucide-react"

// I nostri componenti, scritti negli altri file della cartella src/.
import Banner from "./Banner"   // il riquadro con l'effetto vetro (variante "logIn")
import Bottoni from "./Bottoni" // il bottone "Accedi"

// ============================================================
// PASSO 2 – GLI STILI
// Gli stili sono in stiliAccesso.js, in comune con Registrazione.jsx:
// le due pagine hanno lo stesso aspetto, così li scriviamo una volta sola
// (dentro c'è anche l'immagine di sfondo).
// ============================================================
import styles from "./stiliAccesso"


// ============================================================
// PASSO 3 – IL COMPONENTE
// Un componente React è una funzione che restituisce JSX,
// cioè l'HTML che vogliamo mostrare.
// ============================================================
function Login() {

  // ----------------------------------------------------------
  // PASSO 3a – LO STATO
  // useState restituisce due cose: [valore, funzioneCheLoCambia].
  // Il valore tra parentesi è quello iniziale.
  // ----------------------------------------------------------
  const [email, setEmail] = useState("")                    // testo scritto nel campo email
  const [password, setPassword] = useState("")              // testo scritto nel campo password
  const [mostraPassword, setMostraPassword] = useState(false) // true = password visibile
  const [errore, setErrore] = useState("")                  // messaggio d'errore ("" = nessuno)
  const [caricamento, setCaricamento] = useState(false)     // true mentre aspettiamo il backend

  // useNavigate è un hook di React Router: restituisce la funzione
  // "navigate", che serve a cambiare pagina dal codice
  // (come se l'utente scrivesse un nuovo indirizzo nella barra).
  // Gli hook (useState, useNavigate, ...) si chiamano SEMPRE qui,
  // nel corpo del componente, mai dentro un if o un'altra funzione.
  const navigate = useNavigate()


  // ----------------------------------------------------------
  // PASSO 3b – COSA SUCCEDE QUANDO SI PREME "ACCEDI"
  // Questa funzione viene chiamata quando il form viene inviato.
  //
  // È "async" perché dentro usiamo "await": la richiesta al backend
  // richiede un po' di tempo e con await aspettiamo la risposta
  // senza bloccare la pagina.
  // ----------------------------------------------------------
  async function gestisciInvio(evento) {
    // Di base il browser, all'invio di un form, ricarica la pagina.
    // In React non lo vogliamo: preventDefault() blocca il ricaricamento.
    evento.preventDefault()

    // Controllo semplice: i due campi non devono essere vuoti.
    // trim() toglie gli spazi all'inizio e alla fine.
    // (Il backend controlla comunque tutto: questo serve solo a
    // non fare una richiesta inutile.)
    if (email.trim() === "" || password === "") {
      setErrore("Inserisci email e password")
      return // ci fermiamo qui
    }

    // Se arriviamo qui, i campi sono compilati: togliamo l'errore
    // e diciamo che stiamo caricando (il bottone mostrerà "Accesso in corso...").
    setErrore("")
    setCaricamento(true)

    // try / catch: se qualcosa va storto dentro "try"
    // (per esempio il backend è spento) si salta subito nel "catch".
    try {
      // ---- 1. MANDIAMO LA RICHIESTA ----
      // Il percorso è relativo ("/api/..."): il proxy di Vite
      // (vite.config.js) lo gira al backend su http://localhost:3000.
      const risposta = await fetch("/api/utenti/login", {
        method: "POST",                                    // il login è una POST
        headers: { "Content-Type": "application/json" },   // diciamo che mandiamo JSON
        body: JSON.stringify({ email, password }),         // l'oggetto diventa testo JSON
      })

      // ---- 2. LEGGIAMO LA RISPOSTA ----
      // Il corpo arriva come testo JSON: .json() lo trasforma in oggetto.
      // Se va bene:   { token, utente: { id, email, ruolo } }
      // Se va male:   { errore: "Credenziali non valide" }
      const dati = await risposta.json()

      // ---- 3. CONTROLLIAMO IL CODICE HTTP ----
      // risposta.ok è true se il codice è tra 200 e 299.
      // Attenzione: fetch NON va nel catch per un 401 o un 400,
      // quindi l'errore del backend dobbiamo controllarlo noi.
      if (!risposta.ok) {
        setErrore(dati.errore ?? "Errore durante il login")
        return
      }

      // ---- 4. LOGIN RIUSCITO ----
      // Salviamo il token nel localStorage del browser: resta salvato
      // anche se si ricarica la pagina. Servirà nelle prossime richieste,
      // nell'intestazione  Authorization: Bearer <token>.
      localStorage.setItem("token", dati.token)

      setPassword("") // la password non ci serve più: la togliamo dalla memoria

      // ---- 5. ANDIAMO ALLA PAGINA GIUSTA ----
      // Questo blocco sta QUI, dentro gestisciInvio, perché solo qui
      // esiste la variabile "dati" e solo qui sappiamo che il login è riuscito.
      // Il backend ci ha detto il ruolo: lo usiamo per scegliere la pagina.
      // (Gli indirizzi sono quelli scritti nelle <Route> di App.jsx.)
      // Passo 10: nel frontend va cambiato questo confronto.
      // Il backend ora manda ruolo "Referente"
      // anche un referente finirebbe sulla pagina del dipendente. Diventa:
      //   if (dati.utente.ruolo === "Referente") {
      //     navigate("/referente")
      // e in App.jsx si aggiunge la <Route path="/referente" ...> con la sua pagina.
      if (dati.utente.ruolo === "Referente") {
        navigate("/referente")
      } else {
        navigate("/dipendente")
      }
    } catch {
      // Arriviamo qui se il backend non risponde (spento, rete assente...).
      setErrore("Il server non risponde. Hai avviato il backend?")
    } finally {
      // "finally" viene eseguito SEMPRE, sia dopo try sia dopo catch
      // (anche dopo un return): il caricamento è finito.
      setCaricamento(false)
    }
  }


  // ----------------------------------------------------------
  // PASSO 3c – IL CONTENUTO DEL RIQUADRO
  // Lo prepariamo in una variabile per tenere il return più leggibile.
  //
  // Un "campo controllato" è un <input> legato allo stato:
  //   value={email}                       → il campo mostra lo stato
  //   onChange={(e) => setEmail(...)}     → a ogni tasto aggiorniamo lo stato
  // e.target è l'input, e.target.value è il testo che contiene.
  // ----------------------------------------------------------
  const contenuto = (
    // onSubmit scatta sia premendo il bottone sia premendo Invio in un campo.
    <form style={styles.form} onSubmit={gestisciInvio}>

      <h2 style={styles.titolo}>Accedi</h2>

      {/* CAMPO 1: EMAIL
          Il backend fa il login con l'email (non con uno username),
          quindi il campo "username" è l'email.
          type="email" fa apparire la tastiera giusta sul telefono. */}
      <label style={styles.etichetta}>
        Email
        <div style={styles.rigaCampo}>
          <Mail size={18} />
          <input
            style={styles.campo}
            type="email"
            placeholder="nome.cognome@azienda.example"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </label>

      {/* CAMPO 2: PASSWORD
          type="password" nasconde i caratteri con i pallini.
          Se mostraPassword è true usiamo type="text", così si vede.
          La sintassi  condizione ? A : B  vuol dire "se vero A, altrimenti B". */}
      <label style={styles.etichetta}>
        Password
        <div style={styles.rigaCampo}>
          <Lock size={18} />
          <input
            style={styles.campo}
            type={mostraPassword ? "text" : "password"}
            placeholder="La tua password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />

          {/* Bottone con l'occhio: inverte mostraPassword (true ↔ false).
              type="button" è importante: senza, dentro un form, un bottone
              invia il form! */}
          <button
            type="button"
            style={styles.bottoneOcchio}
            onClick={() => setMostraPassword(!mostraPassword)}
            aria-label={mostraPassword ? "Nascondi password" : "Mostra password"}
          >
            {mostraPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </label>

      {/* Messaggio d'errore: in JSX  condizione && <elemento>
          mostra l'elemento solo se la condizione è vera.
          Se errore è "" (stringa vuota) non viene mostrato nulla. */}
      {errore && <p style={styles.errore}>{errore}</p>}

      {/* BOTTONE "ACCEDI"
          Bottoni crea un <button> senza type: dentro un form il tipo
          predefinito è "submit", quindi cliccandolo parte onSubmit del form.
          Le props sono quelle che Bottoni conosce:
            testo      → la scritta
            variante   → primario | secondario | fantasma | pericolo
            dimensione → piccolo | medio | grande | lunghezzaPiena
          Mentre aspettiamo il backend la scritta cambia, così l'utente
          capisce che la richiesta è partita. */}
      <Bottoni
        testo={caricamento ? "Accesso in corso..." : <><LogIn size={18} /> Accedi</>}
        variante="abbinato"
        dimensione="medio"
      />

      {/* LINK ALLA REGISTRAZIONE
          Non è un bottone ma un link: non fa un'azione qui, porta a
          un'altra pagina. <Link to="..."> cambia pagina senza ricaricare
          il sito (come navigate) e funziona anche "Apri in una nuova scheda".
          L'indirizzo è quello scritto nella <Route> di App.jsx. */}
      <p style={styles.rigaLink}>
        <Link to="/registrazione" style={styles.link}>Crea nuovo account</Link>
      </p>
    </form>
  )


  // ----------------------------------------------------------
  // PASSO 3d – IL RETURN
  // Banner mostra quello che riceve nella prop "testo".
  // Una prop può contenere anche JSX, non solo una stringa:
  // per questo gli passiamo tutto il form con testo={contenuto}.
  //
  // NOTA: la versione di prima era
  //   <Banner {<Bottoni .../>} variante="logIn"/>
  // ed era sbagliata per due motivi:
  //   1. tra le graffe dopo il nome del componente serve un nome di prop
  //      (testo={...}), non si può mettere un valore "sciolto";
  //   2. le props si separano con uno spazio, non con la virgola.
  //
  // Qui mostriamo sempre il form: dopo il login non serve più
  // un messaggio di benvenuto, perché navigate() porta a un'altra pagina.
  // ----------------------------------------------------------
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>
        <Banner testo={contenuto} variante="logIn" />
      </div>
    </div>
  )
}

// PASSO 4 – L'EXPORT
// "export default" permette agli altri file di fare  import Login from "./Login"
export default Login
