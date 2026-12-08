// ============================================================
// PAGINA DI REGISTRAZIONE
// Ci si arriva dal link "Crea nuovo account" del Login.
// È costruita come Login.jsx: stesso sfondo, stesso Banner di vetro,
// stessi campi con l'icona. Cambiano i campi e l'indirizzo della fetch.
//
// Backend: POST /api/utenti/register
//   manda:    { nome, cognome, email, password }
//   risposta: 201 { id, nome, cognome, email, ruolo }
//             400 { errore } se un dato non va bene
//             409 { errore: "Email già registrata" }
// Il ruolo NON lo mandiamo: il backend crea sempre un "Dipendente"
// (sarebbe pericoloso lasciar scegliere al browser di essere Responsabile).
// La registrazione NON restituisce il token: dopo, si fa il login.
// ============================================================


// ============================================================
// PASSO 1 – GLI IMPORT
// ============================================================
import { useState } from "react"
import { Link } from "react-router-dom"   // per i link "Accedi" / "Vai al login"
import { User, Mail, Lock, Eye, EyeOff, UserPlus } from "lucide-react"
import Banner from "./Banner"
import Bottoni from "./Bottoni"

// Gli stessi stili del Login (sono in comune, in stiliAccesso.js).
import styles from "./stiliAccesso"


// Lo stesso minimo che controlla il backend (utentiService.js).
const LUNGHEZZA_MINIMA_PASSWORD = 8


function Registrazione() {

  // ============================================================
  // PASSO 2 – LO STATO
  // Un pezzo di stato per ogni campo (campi controllati, come nel Login).
  // conferma è la password scritta una seconda volta: serve solo
  // nel browser, al backend non la mandiamo.
  // ============================================================
  const [nome, setNome] = useState("")
  const [cognome, setCognome] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [conferma, setConferma] = useState("")
  const [mostraPassword, setMostraPassword] = useState(false)

  const [errore, setErrore] = useState("")              // "" = nessun errore
  const [caricamento, setCaricamento] = useState(false) // true mentre aspettiamo il backend
  const [registrato, setRegistrato] = useState(false)   // true = account creato


  // ============================================================
  // PASSO 3 – COSA SUCCEDE QUANDO SI PREME "CREA ACCOUNT"
  // ============================================================
  async function gestisciInvio(evento) {
    evento.preventDefault()   // niente ricaricamento della pagina

    // ---- Controlli veloci nel browser ----
    // Danno subito un messaggio chiaro; il backend li rifà comunque.
    if (nome.trim() === "" || cognome.trim() === "" || email.trim() === "" || password === "") {
      setErrore("Compila tutti i campi")
      return
    }
    if (password.length < LUNGHEZZA_MINIMA_PASSWORD) {
      setErrore(`La password deve avere almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri`)
      return
    }
    // Questo controllo esiste SOLO qui: il backend non sa nulla della conferma.
    if (password !== conferma) {
      setErrore("Le due password non coincidono")
      return
    }

    setErrore("")
    setCaricamento(true)

    try {
      // ---- La fetch ----
      // Come nel Login: POST, Content-Type JSON e body.
      // Niente Authorization: per registrarsi non serve il token
      // (non ce l'hai ancora!).
      const risposta = await fetch("/api/utenti/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: nome.trim(),
          cognome: cognome.trim(),
          email: email.trim(),
          password,           // la password NON si "trimma": gli spazi possono farne parte
        }),
      })

      const dati = await risposta.json()

      // 400 (dati non validi) o 409 (email già usata):
      // mostriamo il messaggio del backend così com'è.
      if (!risposta.ok) {
        setErrore(dati.errore ?? "Errore durante la registrazione")
        return
      }

      // ---- 201: account creato ----
      // Svuotiamo le password (non servono più) e mostriamo il messaggio.
      setPassword("")
      setConferma("")
      setRegistrato(true)
    } catch {
      setErrore("Il server non risponde. Hai avviato il backend?")
    } finally {
      setCaricamento(false)
    }
  }


  // ============================================================
  // PASSO 4 – IL CONTENUTO DEL RIQUADRO
  // Due casi, scelti con  condizione ? A : B :
  //   registrato è true  → messaggio di conferma + link al login
  //   registrato è false → il form
  // ============================================================
  const contenuto = registrato ? (

    <div style={styles.form}>
      <h2 style={styles.titolo}>Account creato</h2>
      <p style={styles.successo}>
        Benvenuto/a {nome}! Ora puoi accedere con la tua email e la tua password.
      </p>
      <p style={styles.rigaLink}>
        <Link to="/" style={styles.link}>Vai al login</Link>
      </p>
    </div>

  ) : (

    <form style={styles.form} onSubmit={gestisciInvio}>

      <h2 style={styles.titolo}>Crea un account</h2>

      {/* NOME E COGNOME affiancati (rigaDoppia).
          Ogni label ha due stili uniti con ...: quello dell'etichetta
          e "meta", che le fa dividere lo spazio a metà. */}
      <div style={styles.rigaDoppia}>
        <label style={{ ...styles.etichetta, ...styles.meta }}>
          Nome
          <div style={styles.rigaCampo}>
            <User size={18} />
            <input
              style={styles.campo}
              type="text"
              placeholder="Mario"
              autoComplete="given-name"
              maxLength={50}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
          </div>
        </label>

        <label style={{ ...styles.etichetta, ...styles.meta }}>
          Cognome
          <div style={styles.rigaCampo}>
            <User size={18} />
            <input
              style={styles.campo}
              type="text"
              placeholder="Rossi"
              autoComplete="family-name"
              maxLength={50}
              value={cognome}
              onChange={(e) => setCognome(e.target.value)}
            />
          </div>
        </label>
      </div>

      {/* EMAIL: sarà quella da usare nel login */}
      <label style={styles.etichetta}>
        Email
        <div style={styles.rigaCampo}>
          <Mail size={18} />
          <input
            style={styles.campo}
            type="email"
            placeholder="nome.cognome@azienda.example"
            autoComplete="email"
            maxLength={100}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      </label>

      {/* PASSWORD con l'occhio, come nel Login.
          autoComplete="new-password" dice al browser che è una password
          NUOVA: così può proporre di generarne una sicura. */}
      <label style={styles.etichetta}>
        Password
        <div style={styles.rigaCampo}>
          <Lock size={18} />
          <input
            style={styles.campo}
            type={mostraPassword ? "text" : "password"}
            placeholder={`Almeno ${LUNGHEZZA_MINIMA_PASSWORD} caratteri`}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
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

      {/* CONFERMA PASSWORD: usa lo stesso mostraPassword,
          così l'occhio mostra/nasconde entrambi i campi. */}
      <label style={styles.etichetta}>
        Conferma password
        <div style={styles.rigaCampo}>
          <Lock size={18} />
          <input
            style={styles.campo}
            type={mostraPassword ? "text" : "password"}
            placeholder="Riscrivi la password"
            autoComplete="new-password"
            value={conferma}
            onChange={(e) => setConferma(e.target.value)}
          />
        </div>
      </label>

      {errore && <p style={styles.errore}>{errore}</p>}

      {/* Bottone senza type → dentro un form è "submit" (come "Accedi") */}
      <Bottoni
        testo={caricamento ? "Creazione in corso..." : <><UserPlus size={18} /> Crea account</>}
        variante="abbinato"
        dimensione="medio"
      />

      {/* Per chi ha già un account: link di ritorno al Login */}
      <p style={styles.rigaLink}>
        Hai già un account?{" "}
        <Link to="/" style={styles.link}>Accedi</Link>
      </p>
    </form>

  )


  // ============================================================
  // PASSO 5 – IL RETURN (identico al Login)
  // ============================================================
  return (
    <div style={styles.pagina}>
      <div style={styles.contenitore}>
        <Banner testo={contenuto} variante="logIn" />
      </div>
    </div>
  )
}

export default Registrazione
