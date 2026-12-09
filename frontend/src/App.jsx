import { Routes, Route } from 'react-router-dom';
import Login from './Login.jsx';
import Registrazione from './Registrazione.jsx';
import PaginaDipendente from './PaginaDipendente.jsx';
import PaginaReferente from './PaginaReferente.jsx';
import PaginaCorsi from './PaginaCorsi.jsx';
import PaginaDipendenti from './PaginaDipendenti.jsx';
import PaginaStatistiche from './PaginaStatistiche.jsx';
import RottaProtetta from './RottaProtetta.jsx';


// Le pagine riservate sono avvolte da <RottaProtetta ruolo="...">:
// senza login, con il token scaduto o con il ruolo sbagliato si torna al login.
// Login e registrazione restano aperte a tutti.
function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/registrazione" element={<Registrazione />} />

      <Route path="/dipendente" element={
        <RottaProtetta ruolo="Dipendente"><PaginaDipendente /></RottaProtetta>
      } />

      <Route path="/referente" element={
        <RottaProtetta ruolo="Referente"><PaginaReferente /></RottaProtetta>
      } />
      <Route path="/referente/corsi" element={
        <RottaProtetta ruolo="Referente"><PaginaCorsi /></RottaProtetta>
      } />
      <Route path="/referente/dipendenti" element={
        <RottaProtetta ruolo="Referente"><PaginaDipendenti /></RottaProtetta>
      } />
      <Route path="/referente/statistiche" element={
        <RottaProtetta ruolo="Referente"><PaginaStatistiche /></RottaProtetta>
      } />
    </Routes>
  );
}

export default App;
