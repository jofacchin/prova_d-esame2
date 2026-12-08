import { Router } from 'express';
import * as categorieController from '../controllers/categorieController.js';
import { autentica } from '../middlewares/autenticazione.js';

const router = Router();

router.get('/', autentica, categorieController.elenco);

export default router;
