// Colore di ogni materia (uguale all'accent di LessonCard)
const variantec = {
  led: "#7C5CFC",
  matematica: "#0284C7",
  religione: "#EA580C",
  inglese: "#059669",
  sed: "#D97706",
  italiano: "#E11D48",
  informatica: "#0891B2",
  cnc: "#166534",
  cad: "#DB2777",
}

const base = {
  fontFamily: "inherit",
  borderRadius: "12px",
  border: "1px solid transparent",
  cursor: "pointer",
}

// Funzione: riceve il colore della materia e restituisce gli stili delle varianti
const getVarianti = (colore) => ({
  primario: { background: colore, color: "#fff" },
  secondario: { background: "#fff", color: colore },
  fantasma: { background: "transparent", color: colore, border: `1px solid ${colore}` },
  pericolo: { background: "#a92f28", color: "#fff" },
  abbinato: {background:"#d16c0e", color:"#ffff"},
  fantasmino: { background: "transparent", color: "#ea580c", border: "1px solid #ea580c" },
})

const dimensioni ={
   piccolo: {padding:"6px 20px",fontSize: "18px",fontWeight: 250},
   medio: {padding:"20px 38px",fontSize: "18px",fontWeight: 600},
   grande: {padding:"20px 44px",fontSize: "30px",fontWeight: 700},
   lunghezzaPiena:{padding:"20px 150px", fontSize:"18px", fontWeight:600},
}

// onClick → la funzione da eseguire al click (es. esci). Se non la passi
//           vale undefined e il bottone non fa nulla da solo.
// type    → "button" per un bottone normale. Se non lo passi, dentro un
//           <form> il bottone invia il form (è così che funziona "Accedi").
function Bottoni({ testo, variante = "primario", dimensione = "medio", materia, onClick, type }) {
  // se la materia non c'è (o non esiste) uso il verde di default
  const colore = variantec[materia] ?? "#475c30"
  const varianti = getVarianti(colore)

  return <button type={type} onClick={onClick} style={{ ...base, ...varianti[variante], ...dimensioni[dimensione] }}>
      {testo}
    </button>
 
}

export default Bottoni

