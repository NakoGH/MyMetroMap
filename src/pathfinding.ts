// src/pathfinding.ts
import type { Link, PathfindingMode } from './types';
import { TRANSFER_LINKS } from './data/transfers';

// ── Types ──────────────────────────────────────────────────────────────────

/** Entrée dans la liste d'adjacence */
interface Edge {
  neighbor: string;
  weight: number;
  mode: 'metro' | 'bus' | 'transfer';
  line?: string; // nom de la ligne (ex: "A", "C14")
}

/** Graphe : "StationID" → liste de voisins */
type AdjacencyList = Record<string, Edge[]>;

/** Résultat enrichi du pathfinding */
export interface PathResult {
  /** Liste ordonnée d'IDs de stations */
  path: string[];
  /** Coût total du chemin */
  cost: number;
  /** Détail par segment : mode utilisé pour chaque transition */
  segments: { from: string; to: string; mode: 'metro' | 'bus' | 'transfer'; line?: string }[];
}

// ── Construction du graphe ─────────────────────────────────────────────────

/**
 * Ajoute les arêtes d'un ensemble de liens dans le graphe (bidirectionnel).
 */
const addLinksToGraph = (
  graph: AdjacencyList,
  links: Link[],
  mode: 'metro' | 'bus',
  defaultWeight = 1
): void => {
  for (const link of links) {
    if (!graph[link.source]) graph[link.source] = [];
    if (!graph[link.target]) graph[link.target] = [];

    const weight = link.weight ?? defaultWeight;
    const line = link.line;

    graph[link.source].push({ neighbor: link.target, weight, mode, line });
    graph[link.target].push({ neighbor: link.source, weight, mode, line });
  }
};

/**
 * Ajoute les correspondances métro ↔ bus comme arêtes de transfert.
 */
const addTransfersToGraph = (graph: AdjacencyList): void => {
  for (const transfer of TRANSFER_LINKS) {
    const { metroStationId, busStationId, weight } = transfer;

    // Ne crée la correspondance que si les deux nœuds existent dans le graphe
    if (!graph[metroStationId] || !graph[busStationId]) continue;

    graph[metroStationId].push({
      neighbor: busStationId,
      weight,
      mode: 'transfer',
      line: 'correspondance',
    });
    graph[busStationId].push({
      neighbor: metroStationId,
      weight,
      mode: 'transfer',
      line: 'correspondance',
    });
  }
};

/**
 * Construit le graphe selon le mode de pathfinding choisi.
 */
const buildGraph = (
  metroLinks: Link[],
  busLinks: Link[],
  mode: PathfindingMode
): AdjacencyList => {
  const graph: AdjacencyList = {};

  if (mode === 'metro' || mode === 'multimodal') {
    addLinksToGraph(graph, metroLinks, 'metro', 1);
  }

  if (mode === 'bus' || mode === 'multimodal') {
    addLinksToGraph(graph, busLinks, 'bus', 1);
  }

  if (mode === 'multimodal') {
    addTransfersToGraph(graph);
  }

  return graph;
};

// ── Dijkstra ───────────────────────────────────────────────────────────────

/**
 * Algorithme de Dijkstra avec résultat enrichi (chemin + coût + segments).
 *
 * Compatibilité ascendante : `findShortestPath` renvoie toujours `string[]`.
 */
const dijkstra = (
  startNode: string,
  endNode: string,
  graph: AdjacencyList
): PathResult => {
  const EMPTY: PathResult = { path: [], cost: Infinity, segments: [] };

  if (startNode === endNode) {
    return { path: [startNode], cost: 0, segments: [] };
  }

  // Initialisation
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const previousEdge: Record<string, Edge | null> = {};
  const visited = new Set<string>();

  // File de priorité naïve (suffisante pour < 1 000 nœuds)
  const queue: string[] = [];

  for (const node in graph) {
    distances[node] = node === startNode ? 0 : Infinity;
    previous[node] = null;
    previousEdge[node] = null;
    queue.push(node);
  }

  // Vérifier que startNode et endNode existent dans le graphe
  if (!(startNode in graph)) return EMPTY;
  if (!(endNode in graph)) return EMPTY;

  while (queue.length > 0) {
    // Tri pour simuler une PriorityQueue
    queue.sort((a, b) => distances[a] - distances[b]);
    const currentNode = queue.shift()!;

    if (distances[currentNode] === Infinity) break;
    if (currentNode === endNode) break;
    if (visited.has(currentNode)) continue;
    visited.add(currentNode);

    for (const edge of graph[currentNode] || []) {
      const alt = distances[currentNode] + edge.weight;
      if (alt < (distances[edge.neighbor] ?? Infinity)) {
        distances[edge.neighbor] = alt;
        previous[edge.neighbor] = currentNode;
        previousEdge[edge.neighbor] = edge;
      }
    }
  }

  // Pas de chemin trouvé
  if (distances[endNode] === undefined || distances[endNode] === Infinity) {
    return EMPTY;
  }

  // Backtracking
  const path: string[] = [];
  const segments: PathResult['segments'] = [];
  let u: string | null = endNode;

  while (u !== null) {
    path.unshift(u);
    const prev:any = previous[u];
    if (prev !== null) {
      const edge = previousEdge[u]!;
      segments.unshift({ from: prev, to: u, mode: edge.mode, line: edge.line });
    }
    u = prev;
  }

  return { path, cost: distances[endNode], segments };
};

// ── API publique ───────────────────────────────────────────────────────────

/**
 * Recherche du plus court chemin — signature rétro-compatible.
 * @param startNode  ID de la station de départ
 * @param endNode    ID de la station d'arrivée
 * @param metroLinks Liens du réseau métro (rawData.links)
 * @param busLinks   Liens du réseau bus (busData.links), vide par défaut
 * @param mode       Mode de recherche ('metro' | 'bus' | 'multimodal')
 * @returns          Liste d'IDs de stations constituant le chemin
 */
export const findShortestPath = (
  startNode: string,
  endNode: string,
  metroLinks: Link[],
  busLinks: Link[] = [],
  mode: PathfindingMode = 'metro'
): string[] => {
  const graph = buildGraph(metroLinks, busLinks, mode);
  return dijkstra(startNode, endNode, graph).path;
};

/**
 * Recherche enrichie — renvoie chemin, coût et détail des segments.
 */
export const findShortestPathDetailed = (
  startNode: string,
  endNode: string,
  metroLinks: Link[],
  busLinks: Link[] = [],
  mode: PathfindingMode = 'metro'
): PathResult => {
  const graph = buildGraph(metroLinks, busLinks, mode);
  return dijkstra(startNode, endNode, graph);
};