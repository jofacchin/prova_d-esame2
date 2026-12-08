import express from 'express';
import { config } from './src/config/env.js';
import { logChiamate } from './src/middlewares/logChiamate.js';
import { rottaNonTrovata, gestioneErrori } from './src/middlewares/gestioneErrori.js';
import rotte from './src/routes/index.js';

const app = express();

app.use(logChiamate);
app.use(express.json());
app.use('/api', rotte);
app.use(rottaNonTrovata);
app.use(gestioneErrori);

app.listen(config.port, () => {
  console.log(`API su http://localhost:${config.port}`);
});
