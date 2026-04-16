/**
 * Constantes pour les cartes : mappings, niveaux de stations, configuration
 *
 * Les données de stations sont centralisées dans src/data/stations.ts.
 * Ce module les ré-exporte pour rétrocompatibilité avec les imports existants.
 */

export { stationIdToName, stationNameToId, stationLevels } from '../../data/stations';

import busRawData from '../../data/lyon_bus.json';

/**
 * Mapping nom de station bus → ID interne bus
 * (ex: "Duchère Balmont" → "duchere_balmont_764")
 */
export const busStationNameToId: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const s of (busRawData as any).stations) {
    if (!map[s.name]) map[s.name] = s.id;
  }
  return map;
})();

// Configuration du zoom
export const ZOOM_CONFIG = {
  scaleExtent: [0.5, 8] as [number, number],
  labelThresholds: {
    level1: 0,     // Toujours visibles
    level2: 0.8,   // Visibles à partir de 0.8x
    level3: 2      // Visibles à partir de 2x
  },
  transitionDuration: 200,
  semantic: {
    lineStrokeWidth: {
      min: 1,
      max: 8
    },
    stationRadius: {
      min: 1,
      max: 6
    },
    stationStrokeWidth: {
      min: 0.5,
      max: 3
    },
    markerFontSize: {
      min: 10,
      max: 20
    },
    labelFontSize: {
      min: 5,
      max: 12
    },
    labelStrokeWidth: {
      min: 0.5,
      max: 4
    }
  }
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
