import * as statisticheService from '../services/statisticheService.js';

// I filtri arrivano tutti nella query string (req.query).
export async function academy(req, res) {
  res.json(await statisticheService.riepilogo(req.query));
}
