// src/pathfinding.ts
import type { Link } from './types';

// Type pour notre graphe : "StationID" -> liste de voisins
type AdjacencyList = Record<string, { neighbor: string; weight: number }[]>;

/**
 * Etape 1 : Convertit la liste brute des liens (Links) en un Graphe navigable.
 * Gère le fait que le métro va dans les deux sens (non-orienté).
 */
const buildGraph = (links: Link[]): AdjacencyList => {
  const graph: AdjacencyList = {};

  links.forEach((link) => {
    // Initialisation si n'existe pas
    if (!graph[link.source]) graph[link.source] = [];
    if (!graph[link.target]) graph[link.target] = [];

    // Poids par défaut = 1 (on compte les stations). 
    // Plus tard, tu pourras mettre 'link.time' ici pour le temps réel.
    const weight = 1;

    // Ajout des connexions dans les DEUX sens (A vers B et B vers A)
    graph[link.source].push({ neighbor: link.target, weight });
    graph[link.target].push({ neighbor: link.source, weight });
  });

  return graph;
};

/**
 * Etape 2 : L'algorithme de Dijkstra
 * Retourne un tableau d'IDs de stations : ['vieux_lyon', 'bellecour', 'cordeliers']
 */
export const findShortestPath = (
  startNode: string,
  endNode: string,
  links: Link[]
): string[] => {
  // Cas limite : Si départ = arrivée
  if (startNode === endNode) return [startNode];

  const graph = buildGraph(links);
  
  // Initialisation
  const distances: Record<string, number> = {};
  const previous: Record<string, string | null> = {};
  const queue: string[] = [];

  // On remplit tout avec l'infini sauf le départ
  for (const node in graph) {
    if (node === startNode) {
      distances[node] = 0;
      queue.push(node);
    } else {
      distances[node] = Infinity;
      queue.push(node);
    }
    previous[node] = null;
  }

  // Boucle principale
  while (queue.length > 0) {
    // On trie la queue pour traiter le nœud le plus proche (façon simple de faire une PriorityQueue)
    queue.sort((a, b) => distances[a] - distances[b]);
    const currentNode = queue.shift(); // Prend le premier (le plus proche)

    // Si on arrive à la fin ou si le reste est inaccessible
    if (!currentNode || distances[currentNode] === Infinity) break;
    if (currentNode === endNode) break;

    // On explore les voisins
    const neighbors = graph[currentNode] || [];
    for (const { neighbor, weight } of neighbors) {
      const alt = distances[currentNode] + weight;
      if (alt < distances[neighbor]) {
        distances[neighbor] = alt;
        previous[neighbor] = currentNode;
      }
    }
  }

  // Reconstruction du chemin (Backtracking)
  const path: string[] = [];
  let u: string | null = endNode;
  
  // Si on n'a pas atteint la destination (pas de chemin), on renvoie vide
  if (distances[endNode] === Infinity) return [];

  while (u !== null) {
    path.unshift(u); // Ajoute au début du tableau
    u = previous[u];
  }

  return path; // ex: ['vieux_lyon', 'bellecour', 'cordeliers']
};