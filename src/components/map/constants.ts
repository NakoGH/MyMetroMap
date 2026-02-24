/**
 * Constantes pour les cartes : mappings, niveaux de stations, configuration
 */

// Mapping des IDs vers les noms de stations
export const stationIdToName: Record<string, string> = {
  "ampere": "Ampère - Victor Hugo",
  "bellecour": "Bellecour",
  "brotteaux": "Brotteaux",
  "charpennes": "Charpennes Charles Hernu",
  "cordeliers": "Cordeliers",
  "croix_paquet": "Croix-Paquet",
  "croix_rousse": "Croix-Rousse",
  "cuire": "Cuire",
  "cusset": "Cusset",
  "debourg": "Debourg",
  "flachet": "Flachet - Alain Gilles",
  "foch": "Foch",
  "garibaldi": "Garibaldi",
  "gare_oullins": "Gare d'Oullins",
  "gare_vaise": "Gare de Vaise-G.Collomb",
  "gare_venissieux": "Gare de Vénissieux",
  "gorge_loup": "Gorge de Loup",
  "grange_blanche": "Grange Blanche",
  "gratte_ciel": "Gratte Ciel",
  "guichard": "Place Guichard",
  "guillotiere": "Guillotière Gabriel Péri",
  "henon": "Hénon",
  "hotel_de_ville": "Hôtel de Ville L. Pradel",
  "jean_jaures": "Place Jean Jaurès",
  "jean_mace": "Jean Macé",
  "la_soie": "Vaulx-en-Velin La Soie",
  "laennec": "Laennec",
  "laurent_bonnevay": "Laurent Bonnevay",
  "massena": "Masséna",
  "mermoz": "Mermoz - Pinel",
  "monplaisir": "Monplaisir Lumière",
  "oullins_centre": "Oullins Centre",
  "parilly": "Parilly",
  "part_dieu": "Gare Part-Dieu V.Merle",
  "perrache": "Perrache",
  "republique": "République Villeurbanne",
  "sans_souci": "Sans Souci",
  "saxe_gambetta": "Saxe - Gambetta",
  "st_genis_laval": "St-Genis-Laval Hôp. Sud",
  "stade_gerland": "Stade de Gerland Le LOU",
  "valmy": "Valmy",
  "vieux_lyon": "Vieux Lyon Cat. St-Jean"
};

// Mapping inverse : nom de station -> ID
export const stationNameToId: Record<string, string> = Object.fromEntries(
  Object.entries(stationIdToName).map(([id, name]) => [name, id])
);

// Classification des stations par niveau de zoom (zoom sémantique)
export const stationLevels: Record<string, number> = {
  // Niveau 1: Hubs majeurs - toujours visibles
  "Bellecour": 1,
  "Gare Part-Dieu V.Merle": 1,
  "Charpennes Charles Hernu": 1,
  "Saxe - Gambetta": 1,
  "Hôtel de Ville L. Pradel": 1,
  "Perrache": 1,
  "Guillotière Gabriel Péri": 1,
  "Vieux Lyon Cat. St-Jean": 1,
  
  // Niveau 2: Stations importantes - visibles à partir de zoom 0.8x
  "Cordeliers": 2,
  "Foch": 2,
  "Jean Macé": 2,
  "Place Guichard": 2,
  "Garibaldi": 2,
  "Sans Souci": 2,
  "Monplaisir Lumière": 2,
  "Grange Blanche": 2,
  "Laennec": 2,
  "Mermoz - Pinel": 2,
  "Parilly": 2,
  "Gare de Vénissieux": 2,
  "Debourg": 2,
  "Stade de Gerland Le LOU": 2,
  "Gare d'Oullins": 2,
  "Place Jean Jaurès": 2,
  "Brotteaux": 2,
  "Masséna": 2,
  "République Villeurbanne": 2,
  "Gratte Ciel": 2,
  "Flachet - Alain Gilles": 2,
  "Cusset": 2,
  "Vaulx-en-Velin La Soie": 2,
  "Laurent Bonnevay": 2,
  "Oullins Centre": 3,
  "St-Genis-Laval Hôp. Sud": 3,
  
  // Niveau 3: Stations secondaires - visibles à partir de zoom 2x
  "Ampère - Victor Hugo": 3,
  "Croix-Paquet": 3,
  "Croix-Rousse": 3,
  "Hénon": 3,
  "Cuire": 3,
  "Gare de Vaise-G.Collomb": 3,
  "Gorge de Loup": 3,
  "Valmy": 3,
};

// Configuration du zoom
export const ZOOM_CONFIG = {
  scaleExtent: [0.5, 8] as [number, number],
  labelThresholds: {
    level1: 0,     // Toujours visibles
    level2: 0.8,   // Visibles à partir de 0.8x
    level3: 2      // Visibles à partir de 2x
  },
  transitionDuration: 200
};

// Configuration des dimensions
export const MAP_DIMENSIONS = {
  width: 800,
  height: 600
};

// Styles par défaut pour les couches
export const DEFAULT_METRO_STYLE = {
  strokeWidth: {
    active: 6,
    inactive: 3
  },
  opacity: {
    active: 1,
    inactive: 0.4
  },
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const
};

export const DEFAULT_BUS_STYLE = {
  strokeWidth: {
    active: 3,
    inactive: 2
  },
  opacity: {
    active: 0.8,
    inactive: 0.3
  },
  dashArray: "5,5",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const
};
