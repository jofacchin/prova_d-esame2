const base = {
  width:"100%",
  textAlign: "left",
  padding: "16px 20px",
  boxSizing: "border-box",
  fontFamily: "inherit",
  borderRadius: "6px",
  cursor: "pointer",
}
const varianti = {
  info: { background: "#a1b7e9", color: "#1C1F1A" , border: "1px solid #1D4ED8" },
  attenzione: { background: "#f6c196", color: "#1C1F1A" , border: "1px solid #fa660a"},
  successo: { background: "#9ceaae", color: "#1C1F1A", border: "1px solid #166354" },
  errore: { background: "#ef968e", color: "#1C1F1A",border: "1px solid #B91C1C" },
  logIn: {
    background: "rgba(255, 255, 255, 0.2)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    color: "#1C1F1A",
    border: "1px solid rgba(255, 255, 255, 0.4)",
  },
}


function Banner({testo, variante = "info"}){
return<div style={{ ...base, ...varianti[variante],}}>
   
    {testo}

</div>


}
 export default Banner