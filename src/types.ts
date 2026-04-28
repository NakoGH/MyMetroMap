// src/types.ts

// Structure des coordonnées (la "double vérité")
export interface Coordinates {
  geo: { lat: number; lon: number };
  schematic: { x: number; y: number };
}

// Une Station (Nœud)
export interface Station extends d3.SimulationNodeDatum {
    id: string;
    name: string;
    lines: string[];
    importance: number; // 1 = Hub, 2 = Station normale
    coords: Coordinates;
    label_anchor?: "top" | "bottom" | "left" | "right" | "top-right";
    x?: number;
    y?: number;
}

// Un Tronçon (Lien)
export interface Link {
  source: string; // ID de la station source
  target: string; // ID de la station cible
  line: string;   // Nom de la ligne (ex: "A", "D")
  color?: string; // Couleur hex optionnelle dans le JSON
  id?: string;    // ID généré dynamiquement (ex: "bellecour-ampere")
  mode?: 'metro' | 'bus' | 'transfer'; // Type de réseau
  weight?: number; // Poids pour le pathfinding (défaut = 1)
}

// Mode de recherche d'itinéraire
export type PathfindingMode = 'metro' | 'bus' | 'multimodal';
export type DisplayMode = 'path' | 'selected-lines' | 'full-network';

// Le format global du JSON
export interface NetworkData {
  stations: Station[];
  links: Link[];
}

// Le Profil Utilisateur (Vocabulaire fermé)
export interface UserProfile {
  profession: 'etudiant' | 'travailleur' | 'touriste' | 'chomeur' | 'retraite';
  domicile: string; // ID station
  travail: string;  // ID station
  mapType: 'schematisee' | 'geographique';
  geometry: 'droites' | 'concentrique' | 'topographique' | 'rectiligne' | 'octilineaire';
  lineColor: string;
  colorMode: 'custom' | 'original'; // Mode couleur : personnalisée ou originale des lignes
  modeAffichage: 'mobile' | 'print';
  basemap?: 'osm' | 'cartodb-light' | 'cartodb-dark' | 'satellite';
  showMetroLines?: boolean; // Afficher ou non les lignes de métro
  showBusLines?: boolean; // Afficher ou non les lignes de bus
  showStationLabels?: boolean; // Afficher ou non les labels de stations
  metroVisibleLines?: string[]; // Lignes metro visibles (ex: ['A', 'B'])
  busVisibleLines?: string[]; // Lignes bus visibles (ex: ['C1', 'C2'])
  displayMode?: DisplayMode; // Mode d'affichage: trajet, lignes sélectionnées, ou réseau complet
  pathfindingMode?: PathfindingMode; // Mode de pathfinding : métro seul, bus seul, ou multimodal
  customBackgroundUrl?: string; // URL du fond personnalisé uploadé
  customBackgroundOpacity?: number; // Opacité du fond personnalisé (0-1)
  customBackgroundScale?: number; // Zoom du fond personnalisé
  customBackgroundOffsetX?: number; // Décalage horizontal en px
  customBackgroundOffsetY?: number; // Décalage vertical en px
  customBackgroundLocked?: boolean; // Verrouillage de la position du fond personnalisé
}