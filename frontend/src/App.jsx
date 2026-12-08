import { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import Login from './Login.jsx';
import Registrazione from './Registrazione.jsx';
import Banner from './Banner.jsx';
import Bottoni from './Bottoni.jsx';
import PaginaDipendente from './PaginaDipendente.jsx';
import PaginaResponsabile from './PaginaResponsabile.jsx';





function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/registrazione" element={<Registrazione />} />
      <Route path="/dipendente"   element={<PaginaDipendente />} />
      <Route path="/responsabile" element={<PaginaResponsabile />} />
     

    </Routes>
  );
}

export default App;
