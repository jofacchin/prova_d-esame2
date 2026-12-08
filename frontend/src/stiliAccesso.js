// ============================================================
// STILI IN COMUNE TRA LOGIN E REGISTRAZIONE
// Le due pagine hanno lo stesso aspetto (sfondo, riquadro di vetro,
// campi con icona), quindi gli stili li scriviamo una volta sola qui
// e li importiamo in entrambe con  import styles from "./stiliAccesso"
// (come stiliPagine.js per PaginaDipendente e PaginaResponsabile).
//
// In React lo stile "inline" è un oggetto JavaScript:
// le proprietà CSS si scrivono in camelCase (min-height → minHeight)
// e i valori sono stringhe ("100vh") o numeri (16 = 16px).
// ============================================================
import sfondoPermessi from "./assets/sfondoPermessi.jpg"

const styles = {
  // La pagina intera: occupa tutto lo schermo e mette al centro il riquadro.
  pagina: {
    minHeight: "100vh",          // alta almeno quanto la finestra
    width: "100%",
    display: "flex",             // flexbox per centrare...
    alignItems: "center",        // ...in verticale
    justifyContent: "center",    // ...e in orizzontale
    boxSizing: "border-box",
    padding: "24px 16px",        // un po' di margine se lo schermo è basso

    backgroundImage: `url(${sfondoPermessi})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
  },

  // Il Banner ha width: "100%", quindi lo chiudiamo in un contenitore
  // largo al massimo 400px, altrimenti occuperebbe tutta la pagina.
  contenitore: {
    width: "100%",
    maxWidth: "400px",
  },

  // Il form mette i suoi elementi uno sotto l'altro, distanziati di 16px.
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },

  titolo: {
    margin: 0,
    textAlign: "center",
  },

  // L'etichetta (es. "Email") sta sopra al campo.
  etichetta: {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
    fontWeight: 600,
  },

  // Riga che contiene icona + campo di testo (+ occhio per la password).
  rigaCampo: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "rgba(255, 255, 255, 0.7)",
    borderRadius: "8px",
    padding: "8px 12px",
  },

  // Il campo di testo vero e proprio: senza bordo, perché il bordo
  // "visivo" è quello della riga che lo contiene.
  campo: {
    flex: 1,                     // si allarga per occupare lo spazio libero
    minWidth: 0,                 // senza, in una riga stretta il campo "sborda"
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "16px",
    fontFamily: "inherit",
  },

  // Nome e cognome affiancati. flexWrap li manda a capo se non c'è spazio.
  rigaDoppia: {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
  },

  // Ogni metà della riga doppia: si dividono lo spazio a metà.
  meta: {
    flex: "1 1 140px",
  },

  // Il bottoncino con l'occhio: lo "spogliamo" dello stile da bottone.
  bottoneOcchio: {
    border: "none",
    background: "transparent",
    cursor: "pointer",
    padding: 0,
    display: "flex",
  },

  errore: {
    color: "#B91C1C",
    margin: 0,
  },

  successo: {
    color: "#166534",
    margin: 0,
    textAlign: "center",
    fontWeight: 600,
  },

  // La riga in fondo con il link all'altra pagina
  // ("Crea nuovo account" / "Hai già un account? Accedi").
  // I link sono sottolineati già da soli: qui scegliamo solo colore e posizione.
  rigaLink: {
    margin: 0,
    textAlign: "center",
  },

  link: {
    color: "#383e42",
    fontWeight: 600,
  },
}

export default styles
