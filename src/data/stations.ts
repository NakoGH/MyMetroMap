/**
 * Source unique de données pour toutes les stations du réseau TCL Lyon.
 *
 * - id          : identifiant interne (utilisé dans UserProfile, pathfinding, etc.)
 * - shortName   : nom court affiché dans la Sidebar et les sélecteurs
 * - fullName    : nom complet tel qu'il apparaît dans les fichiers GeoJSON (station_label)
 * - level       : niveau de zoom sémantique (1 = hub majeur, 2 = important, 3 = secondaire)
 */

export interface StationEntry {
  id: string;
  shortName: string;
  fullName: string;
  level: 1 | 2 | 3;
}

export const stations: StationEntry[] = [
  { id: "ampere",           shortName: "Ampère - V.Hugo",          fullName: "Ampère - Victor Hugo",       level: 3 },
  { id: "bellecour",        shortName: "Bellecour",                 fullName: "Bellecour",                  level: 1 },
  { id: "brotteaux",        shortName: "Brotteaux",                 fullName: "Brotteaux",                  level: 2 },
  { id: "charpennes",       shortName: "Charpennes",                fullName: "Charpennes Charles Hernu",   level: 1 },
  { id: "cordeliers",       shortName: "Cordeliers",                fullName: "Cordeliers",                 level: 2 },
  { id: "croix_paquet",     shortName: "Croix-Paquet",              fullName: "Croix-Paquet",               level: 3 },
  { id: "croix_rousse",     shortName: "Croix-Rousse",              fullName: "Croix-Rousse",               level: 3 },
  { id: "cuire",            shortName: "Cuire",                     fullName: "Cuire",                      level: 3 },
  { id: "cusset",           shortName: "Cusset",                    fullName: "Cusset",                     level: 2 },
  { id: "debourg",          shortName: "Debourg",                   fullName: "Debourg",                    level: 2 },
  { id: "flachet",          shortName: "Flachet",                   fullName: "Flachet - Alain Gilles",     level: 2 },
  { id: "foch",             shortName: "Foch",                      fullName: "Foch",                       level: 2 },
  { id: "garibaldi",        shortName: "Garibaldi",                 fullName: "Garibaldi",                  level: 2 },
  { id: "gare_oullins",     shortName: "Gare d'Oullins",           fullName: "Gare d'Oullins",             level: 2 },
  { id: "gare_vaise",       shortName: "Gare de Vaise",             fullName: "Gare de Vaise-G.Collomb",    level: 3 },
  { id: "gare_venissieux",  shortName: "Gare de Vénissieux",        fullName: "Gare de Vénissieux",         level: 2 },
  { id: "gorge_loup",       shortName: "Gorge de Loup",             fullName: "Gorge de Loup",              level: 3 },
  { id: "grange_blanche",   shortName: "Grange Blanche",            fullName: "Grange Blanche",             level: 2 },
  { id: "gratte_ciel",      shortName: "Gratte-Ciel",               fullName: "Gratte Ciel",                level: 2 },
  { id: "guichard",         shortName: "Place Guichard",            fullName: "Place Guichard",             level: 2 },
  { id: "guillotiere",      shortName: "Guillotière",               fullName: "Guillotière Gabriel Péri",   level: 1 },
  { id: "henon",            shortName: "Hénon",                     fullName: "Hénon",                      level: 3 },
  { id: "hotel_de_ville",   shortName: "Hôtel de Ville",            fullName: "Hôtel de Ville L. Pradel",   level: 1 },
  { id: "jean_jaures",      shortName: "Place Jean Jaurès",         fullName: "Place Jean Jaurès",          level: 2 },
  { id: "jean_mace",        shortName: "Jean Macé",                 fullName: "Jean Macé",                  level: 2 },
  { id: "la_soie",          shortName: "Vaulx-en-Velin La Soie",    fullName: "Vaulx-en-Velin La Soie",     level: 2 },
  { id: "laennec",          shortName: "Laennec",                   fullName: "Laennec",                    level: 2 },
  { id: "laurent_bonnevay", shortName: "Laurent Bonnevay",          fullName: "Laurent Bonnevay",           level: 2 },
  { id: "massena",          shortName: "Masséna",                   fullName: "Masséna",                    level: 2 },
  { id: "mermoz",           shortName: "Mermoz-Pinel",              fullName: "Mermoz - Pinel",             level: 2 },
  { id: "monplaisir",       shortName: "Monplaisir - Lumière",      fullName: "Monplaisir Lumière",         level: 2 },
  { id: "oullins_centre",   shortName: "Oullins Centre",            fullName: "Oullins Centre",             level: 3 },
  { id: "parilly",          shortName: "Parilly",                   fullName: "Parilly",                    level: 2 },
  { id: "part_dieu",        shortName: "Part-Dieu",                 fullName: "Gare Part-Dieu V.Merle",     level: 1 },
  { id: "perrache",         shortName: "Perrache",                  fullName: "Perrache",                   level: 1 },
  { id: "republique",       shortName: "République",                fullName: "République Villeurbanne",    level: 2 },
  { id: "sans_souci",       shortName: "Sans Souci",                fullName: "Sans Souci",                 level: 2 },
  { id: "saxe_gambetta",    shortName: "Saxe-Gambetta",             fullName: "Saxe - Gambetta",            level: 1 },
  { id: "st_genis_laval",   shortName: "St-Genis-Laval Hôp. Sud",  fullName: "St-Genis-Laval Hôp. Sud",   level: 3 },
  { id: "stade_gerland",    shortName: "Stade de Gerland",          fullName: "Stade de Gerland Le LOU",    level: 2 },
  { id: "valmy",            shortName: "Valmy",                     fullName: "Valmy",                      level: 3 },
  { id: "vieux_lyon",       shortName: "Vieux Lyon",                fullName: "Vieux Lyon Cat. St-Jean",    level: 1 },
];

// ── Dérivations utilisées dans le reste du projet ──────────────────────────

/** Liste pour les sélecteurs de la Sidebar ({id, name} pour rétrocompatibilité) */
export const stationsList = stations.map(s => ({ id: s.id, name: s.shortName }));

/** Mapping id → nom complet GeoJSON (utilisé par les renderers D3) */
export const stationIdToName: Record<string, string> = Object.fromEntries(
  stations.map(s => [s.id, s.fullName])
);

/** Mapping inverse : nom complet GeoJSON → id */
export const stationNameToId: Record<string, string> = Object.fromEntries(
  stations.map(s => [s.fullName, s.id])
);

/** Niveaux de zoom sémantique par nom complet GeoJSON */
export const stationLevels: Record<string, number> = Object.fromEntries(
  stations.map(s => [s.fullName, s.level])
);
