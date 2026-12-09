import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './Login.jsx';
import Registrazione from './Registrazione.jsx';
import Banner from './Banner.jsx';
import Bottoni from './Bottoni.jsx';
import PaginaDipendente from './PaginaDipendente.jsx';
import PaginaReferente from './PaginaReferente.jsx';
import PaginaCorsi from './PaginaCorsi.jsx';





function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/registrazione" element={<Registrazione />} />
      <Route path="/dipendente"   element={<PaginaDipendente />} />
      <Route path="/referente" element={<PaginaReferente />} />
      <Route path="/referente/corsi" element={<PaginaCorsi />} />
     

    </Routes>
  );
}

export default App;
