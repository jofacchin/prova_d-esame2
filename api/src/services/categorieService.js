import * as categorieRepository from '../repositories/categorieRepository.js';

export async function elenco() {
  const categorie = await categorieRepository.trovaTutte();
  return categorie.map((categoria) => ({
    id: categoria.categoria_id,
    descrizione: categoria.descrizione,
  }));
}
