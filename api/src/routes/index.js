import { Router } from 'express';
import utentiRoutes from './utentiRoutes.js';
import categorieRoutes from './categorieRoutes.js';
import assegnazioniRoutes from './assegnazioniRoutes.js';
import corsiRoutes from './corsiRoutes.js';
import statisticheRoutes from './statisticheRoutes.js';

const router = Router();

// server.js monta questo router su /api: ogni gruppo di rotte ha il suo prefisso
// (es. /api/assegnazioni-corsi/...). Ogni gruppo è fatto a livelli:
// routes -> controller -> service -> repository.
router.use('/utenti', utentiRoutes);
router.use('/categorie', categorieRoutes);
router.use('/assegnazioni-corsi', assegnazioniRoutes);
router.use('/corsi', corsiRoutes);
router.use('/statistiche', statisticheRoutes);

export default router;
