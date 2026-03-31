import type { UserProfile } from "../types";

export const persona1: UserProfile = {
    profession: 'etudiant',
    domicile: 'valmy',
    travail: 'vieux_lyon',
    mapType: 'schematisee',
    geometry: 'octilineaire',
    lineColor: '#e60042',
    colorMode: 'custom',
    modeAffichage: 'mobile',
    basemap: 'cartodb-light',
    showMetroLines: true,
    showBusLines: false,
    pathfindingMode: 'metro'
};

export const persona2: UserProfile = {
    profession: 'etudiant',
    domicile: 'parilly',
    travail: 'vieux_lyon',
    mapType: 'geographique',
    geometry: 'octilineaire',
    lineColor: '#e60042',
    colorMode: 'custom',
    modeAffichage: 'mobile',
    basemap: 'cartodb-light',
    showMetroLines: true,
    showBusLines: false,
    pathfindingMode: 'metro'
};

export const persona3: UserProfile = {
    profession: 'travailleur',
    domicile: 'stade_gerland',
    travail: 'cordeliers',
    mapType: 'geographique',
    geometry: 'octilineaire',
    lineColor: '#007acc',
    colorMode: 'custom',
    modeAffichage: 'mobile',
    basemap: 'cartodb-light',
    showMetroLines: true,
    showBusLines: true,
    pathfindingMode: 'multimodal'
};

export const personas = {
    1: persona1,
    2: persona2,
    3: persona3
};

export type PersonaId = keyof typeof personas;
