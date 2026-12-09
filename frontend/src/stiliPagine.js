// ============================================================
// STILI IN COMUNE tra le pagine (PaginaDipendente, PaginaReferente, PaginaCorsi, ...).
// Le due pagine hanno lo stesso aspetto: invece di copiare gli stessi
// stili in due file, li scriviamo UNA volta qui e li importiamo:
//   import styles from "./stiliPagine"
// Se cambi un colore qui, cambia in tutte e due le pagine.
// ============================================================

// L'immagine di sfondo: importandola, Vite ci dà nella variabile
// "sfondoTabella" l'indirizzo dell'immagine (il .jpg/.png è già incluso).
import sfondoTabella from "./assets/sfondo_tabella.png"

const styles = {
  // La pagina intera: immagine di sfondo che occupa tutto lo schermo.
  pagina: {
    minHeight: "100vh",
    boxSizing: "border-box",
    padding: "32px 24px",

    // Colore del testo: lo mettiamo sul contenitore più esterno e
    // tutti gli elementi dentro lo "ereditano" (titoli, contatori, tabella),
    // a meno che uno non abbia un suo color, come le pillole dello stato.
    color: "#ffffff",

    // Backtick ` ` (Option + 9), non apici ' ': solo così ${...}
    // viene sostituito con il valore della variabile.
    backgroundImage: `url(${sfondoTabella})`,
    backgroundSize: "cover",          // copre tutta la pagina senza deformarsi
    backgroundPosition: "center",     // centrata
    backgroundRepeat: "no-repeat",    // non ripetuta a mattonelle
    backgroundAttachment: "fixed",    // resta ferma quando scorri la tabella
  },

  // Contenitore centrale: largo al massimo 1000px e centrato
  // (margin "0 auto" = nessun margine sopra/sotto, automatico ai lati).
  contenitore: {
    maxWidth: "1000px",
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },

  // Barra in alto: titolo a sinistra, bottone "Esci" a destra.
  // justifyContent: "space-between" spinge i due elementi agli estremi.
  intestazione: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "16px",
  },

  titolo: {
    margin: 0,
    fontSize: "32px",
  },

  sottotitolo: {
    margin: "4px 0 0",
    opacity: 0.75,
  },

  // Riga di "contatori" (es. Da completare, Scaduti, Completati).
  // flexWrap: "wrap" li manda a capo se lo schermo è stretto.
  contatori: {
    display: "flex",
    gap: "16px",
    flexWrap: "wrap",
  },

  // Il singolo contatore: stesso effetto vetro del Login.
  contatore: {
    flex: "1 1 160px",           // cresce, si restringe, larghezza base 160px
    padding: "16px 20px",
    borderRadius: "12px",
    background: "rgba(255, 255, 255, 0.35)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.5)",
  },

  numeroContatore: {
    fontSize: "28px",
    fontWeight: 700,
  },

  // Il riquadro di vetro che contiene la tabella.
  riquadro: {
    padding: "8px",
    borderRadius: "16px",
    background: "rgba(255, 255, 255, 0.35)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    border: "1px solid rgba(255, 255, 255, 0.5)",
    overflowX: "auto",           // se la tabella è troppo larga, scorre di lato
  },

  errore: {
    margin: 0,
    padding: "12px 16px",
    borderRadius: "8px",
    background: "#ef968e",
    border: "1px solid #B91C1C",
  },
}

export default styles
