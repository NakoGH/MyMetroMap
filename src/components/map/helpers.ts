/**
 * Fonctions utilitaires pour les cartes
 */

import type { UserProfile } from '../../types';
import type { GeoJsonFeature } from './types';
import { stationNameToId, stationLevels } from './constants';

const normalizedLookupCache = new WeakMap<Record<string, string>, Map<string, string>>();

const STATION_LABEL_ALIASES: Record<string, string> = {
  'vittonbelges': 'charpennes',
  'felixfaureviviermerle': 'part_dieu',
  'garibaldigambetta': 'saxe_gambetta',
  'domergaribaldi': 'garibaldi',
  'fosseauxours': 'guillotiere',
  'decomberousse': 'grange_blanche',
  'manufacturemontluc': 'sans_souci',
  'oullinsmairie': 'oullins_centre',
  'zola': 'republique',
  'feuillatalbertthomas': 'grange_blanche',
  'bellecouraponcet': 'bellecour',
  'bellecourstexupery': 'bellecour',
  'birhakeim': 'jean_mace',
  'abondance': 'part_dieu',
  'partdieujulesfavre': 'part_dieu',
  'universitejeanjaures': 'jean_jaures',
  'thibaudiere': 'saxe_gambetta',
  'lortet': 'jean_jaures',
  'garedoullins': 'gare_oullins',
  'partdieuservient': 'part_dieu',
  'tissot': 'jean_mace',
  'partdieuauditorium': 'part_dieu',
};

const normalizeLabel = (value: string): string => {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
};

const getNormalizedLookup = (nameToId: Record<string, string>): Map<string, string> => {
  const cached = normalizedLookupCache.get(nameToId);
  if (cached) return cached;

  const lookup = new Map<string, string>();
  for (const [label, id] of Object.entries(nameToId)) {
    lookup.set(normalizeLabel(label), id);
  }

  normalizedLookupCache.set(nameToId, lookup);
  return lookup;
};

export const resolveStationId = (
  label: string,
  nameToId: Record<string, string>
): string | undefined => {
  if (!label) return undefined;
  const direct = nameToId[label];
  if (direct) return direct;

  const normalized = normalizeLabel(label);
  const normalizedMatch = getNormalizedLookup(nameToId).get(normalized);
  if (normalizedMatch) return normalizedMatch;

  return STATION_LABEL_ALIASES[normalized];
};

/**
 * Retourne le niveau de zoom pour une station donnée
 */
export const getStationLevel = (stationName: string): number => {
  return stationLevels[stationName] || 3; // Par défaut niveau 3
};

/**
 * Vérifie si une LineString fait partie du chemin actif.
 * Accepte un nameToId optionnel pour supporter metro ET bus.
 */
export const isLinkInPath = (
  lineFeature: GeoJsonFeature,
  pathStations: string[],
  stations: GeoJsonFeature[],
  nameToId: Record<string, string> = stationNameToId
): boolean => {
  if (pathStations.length < 2) return true;
  
  const coords = lineFeature.geometry.coordinates as number[][];
  if (!coords || coords.length < 2) return false;
  
  const [startLon, startLat] = coords[0];
  const [endLon, endLat] = coords[coords.length - 1];
  
  const findStationByCoords = (lon: number, lat: number): GeoJsonFeature | undefined => {
    const tolerance = 0.0001;
    return stations.find((s) => {
      const [sLon, sLat] = s.geometry.coordinates as number[];
      return Math.abs(sLon - lon) < tolerance && Math.abs(sLat - lat) < tolerance;
    });
  };
  
  const startStation = findStationByCoords(startLon, startLat);
  const endStation = findStationByCoords(endLon, endLat);
  
  if (!startStation || !endStation) return false;
  
  const startStationId = resolveStationId(startStation.properties.station_label || '', nameToId);
  const endStationId = resolveStationId(endStation.properties.station_label || '', nameToId);
  
  if (!startStationId || !endStationId) return false;
  
  const index1 = pathStations.indexOf(startStationId);
  const index2 = pathStations.indexOf(endStationId);
  
  return index1 !== -1 && index2 !== -1 && Math.abs(index1 - index2) === 1;
};

/**
 * Détermine la couleur d'une ligne selon le profil utilisateur
 */
export const getLineColor = (
  lineFeature: GeoJsonFeature,
  isActive: boolean,
  userProfile: UserProfile,
  layerName: 'metro' | 'bus' = 'metro'
): string => {
  if (!isActive) return "#f9f9f9";
  
  if (userProfile.colorMode === 'custom') {
    return userProfile.lineColor;
  }
  
  const labels = Array.isArray(lineFeature.properties.lines)
    ? lineFeature.properties.lines
    : [];

  const isBusLabel = (label: string): boolean => /^C\d+/.test(label) || /^C\d+E$/.test(label);
  const target = labels.find((line) => {
    const label = String(line?.label ?? '');
    if (!label) return false;
    return layerName === 'bus' ? isBusLabel(label) : !isBusLabel(label);
  }) ?? labels[0];

  const colorCode = target?.color;
  return colorCode ? `#${colorCode}` : "#f9f9f9";
};

/**
 * Filtre les stations qui font partie du chemin.
 * Accepte un nameToId optionnel pour supporter metro ET bus.
 */
export const filterStationsInPath = (
  stations: GeoJsonFeature[],
  pathStations: string[],
  nameToId: Record<string, string> = stationNameToId
): GeoJsonFeature[] => {
  return stations.filter((station) => {
    const id = resolveStationId(station.properties.station_label || '', nameToId);
    return id && pathStations.includes(id);
  });
};

/**
 * Filtre les stations selon les lignes visibles.
 * Une station est conservée si elle correspond à une extrémité de segment
 * appartenant à au moins une ligne visible.
 */
export const filterStationsByLines = (
  stations: GeoJsonFeature[],
  visibleLines: string[],
  lines: GeoJsonFeature[],
  getFeatureLabels: (feature: GeoJsonFeature) => string[]
): GeoJsonFeature[] => {
  if (visibleLines.length === 0 || lines.length === 0) return [];

  const tolerance = 0.0001;
  const matchesCoords = (a: number[], b: number[]): boolean => {
    return Math.abs(a[0] - b[0]) < tolerance && Math.abs(a[1] - b[1]) < tolerance;
  };

  const linesWithVisibleLabels = lines.filter((line) => {
    const labels = getFeatureLabels(line);
    return labels.some((label) => visibleLines.includes(label));
  });

  if (linesWithVisibleLabels.length === 0) return [];

  return stations.filter((station) => {
    const stationCoords = station.geometry.coordinates as number[];
    if (stationCoords.length < 2) return false;

    return linesWithVisibleLabels.some((line) => {
      const coords = line.geometry.coordinates as number[][];
      if (!coords || coords.length < 2) return false;

      const start = coords[0];
      const end = coords[coords.length - 1];
      return matchesCoords(stationCoords, start) || matchesCoords(stationCoords, end);
    });
  });
};

/**
 * Sépare les features GeoJSON par type de géométrie
 */
export const separateFeaturesByType = (geoJsonData: any) => {
  const features = geoJsonData.features || [];
  
  return {
    lines: features.filter((f: any) => f.geometry.type === "LineString"),
    stations: features.filter((f: any) => f.geometry.type === "Point"),
    polygons: features.filter((f: any) => f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon")
  };
};

/**
 * Calcule les segments actifs sur un graphe GeoJSON (from/to) à partir d'un chemin de stations.
 * Permet de colorer correctement les tronçons intermédiaires (nœuds de routage inclus).
 */
export const getActiveSegmentTokensForPath = (
  lines: GeoJsonFeature[],
  stations: GeoJsonFeature[],
  pathStations: string[],
  nameToId: Record<string, string> = stationNameToId
): Set<string> => {
  const activeTokens = new Set<string>();
  if (pathStations.length < 2) return activeTokens;

  const getUndirectedToken = (from: string, to: string): string => {
    return from < to ? `edge:${from}::${to}` : `edge:${to}::${from}`;
  };

  const stationIdToNodeIds = new Map<string, string[]>();
  for (const station of stations) {
    const label = String(station.properties.station_label || '');
    const stationId = resolveStationId(label, nameToId);
    const nodeId = String(station.properties.id || '');
    if (!stationId || !nodeId) continue;

    const current = stationIdToNodeIds.get(stationId) ?? [];
    current.push(nodeId);
    stationIdToNodeIds.set(stationId, current);
  }

  type Neighbor = { node: string; token: string; idToken?: string };
  const adjacency = new Map<string, Neighbor[]>();

  for (const line of lines) {
    const from = String(line.properties.from || '');
    const to = String(line.properties.to || '');
    if (!from || !to) continue;

    const undirectedToken = getUndirectedToken(from, to);
    const rawId = String(line.properties.id || '');
    const idToken = rawId ? `id:${rawId}` : undefined;

    const fromNeighbors = adjacency.get(from) ?? [];
    fromNeighbors.push({ node: to, token: undirectedToken, idToken });
    adjacency.set(from, fromNeighbors);

    const toNeighbors = adjacency.get(to) ?? [];
    toNeighbors.push({ node: from, token: undirectedToken, idToken });
    adjacency.set(to, toNeighbors);
  }

  const findTokensBetweenNodes = (
    startNodes: string[],
    endNodes: string[]
  ): { tokens: string[]; terminal: string | undefined } => {
    if (startNodes.length === 0 || endNodes.length === 0) return { tokens: [], terminal: undefined };
    const targetSet = new Set(endNodes);
    const queue: string[] = [];
    const visited = new Set<string>();
    const previous = new Map<string, { node: string; token: string; idToken?: string }>();

    for (const node of startNodes) {
      if (!adjacency.has(node)) continue;
      queue.push(node);
      visited.add(node);
    }

    let target: string | undefined;

    while (queue.length > 0) {
      const current = queue.shift()!;
      if (targetSet.has(current)) {
        target = current;
        break;
      }

      for (const neighbor of adjacency.get(current) ?? []) {
        if (visited.has(neighbor.node)) continue;
        visited.add(neighbor.node);
        previous.set(neighbor.node, {
          node: current,
          token: neighbor.token,
          idToken: neighbor.idToken,
        });
        queue.push(neighbor.node);
      }
    }

    if (!target) return { tokens: [], terminal: undefined };

    const tokens: string[] = [];
    let cursor: string | undefined = target;
    while (cursor && !startNodes.includes(cursor)) {
      const step = previous.get(cursor);
      if (!step) break;
      if (step.idToken) tokens.push(step.idToken);
      tokens.push(step.token);
      cursor = step.node;
    }

    return { tokens, terminal: target };
  };

  // Remove IDs with no GeoJSON nodes: routing nodes (nœud_...) and foreign-network IDs
  // (e.g. metro IDs when rendering bus, or vice versa in multimodal paths).
  // The BFS adjacency graph still traverses through their positions in the GeoJSON.
  const resolvedPathStations = pathStations.filter(
    id => (stationIdToNodeIds.get(id) ?? []).length > 0
  );

  // previousTerminal tracks the exact node reached at the end of each BFS step.
  // Using it as the sole startNode for the next step forces traversal through
  // intra-station connections (segments between nodes of the same physical station),
  // preventing visual gaps when the data represents one station with multiple nodes.
  let previousTerminal: string | undefined = undefined;

  for (let i = 0; i < resolvedPathStations.length - 1; i++) {
    const fromStationId = resolvedPathStations[i];
    const toStationId = resolvedPathStations[i + 1];
    const allFromNodes = stationIdToNodeIds.get(fromStationId) ?? [];
    const endNodes = stationIdToNodeIds.get(toStationId) ?? [];

    // Prefer the terminal node from the previous step to ensure path continuity.
    // Fall back to all nodes for the station if the terminal is unavailable.
    const startNodes =
      previousTerminal !== undefined && allFromNodes.includes(previousTerminal)
        ? [previousTerminal]
        : allFromNodes;

    const { tokens, terminal } = findTokensBetweenNodes(startNodes, endNodes);

    if (tokens.length > 0) {
      for (const token of tokens) activeTokens.add(token);
      previousTerminal = terminal;
    } else if (startNodes.length < allFromNodes.length) {
      // Single-node BFS failed; retry with all nodes for this station.
      const retry = findTokensBetweenNodes(allFromNodes, endNodes);
      for (const token of retry.tokens) activeTokens.add(token);
      previousTerminal = retry.terminal;
    } else {
      previousTerminal = undefined;
    }
  }

  return activeTokens;
};

/**
 * Calcule la taille adaptative d'un élément en fonction du zoom
 */
export const getAdaptiveSize = (baseSize: number, zoomLevel: number): number => {
  return baseSize / Math.sqrt(zoomLevel);
};

/**
 * Détermine si un label doit être visible selon le niveau de zoom
 */
export const shouldShowLabel = (stationLevel: number, zoomLevel: number): boolean => {
  switch (stationLevel) {
    case 1:
      return true; // Toujours visible
    case 2:
      return zoomLevel > 0.8;
    case 3:
      return zoomLevel > 2;
    default:
      return false;
  }
};
