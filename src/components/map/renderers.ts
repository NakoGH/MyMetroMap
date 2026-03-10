/**
 * Fonctions de rendu pour les couches de la carte
 */

import * as d3 from 'd3';
import type { UserProfile } from '../../types';
import type { GeoJsonFeature, LayerStyle } from './types';
import { 
  getLineColor, 
  isLinkInPath, 
  getStationLevel, 
  filterStationsInPath 
} from './helpers';
import { stationIdToName, stationNameToId, busStationNameToId, DEFAULT_METRO_STYLE } from './constants';

/**
 * Rend l'image de fond
 */
export const renderBackground = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  backgroundUrl: string,
  width: number,
  height: number
): void => {
  g.append("image")
    .attr("href", backgroundUrl)
    .attr("x", 0)
    .attr("y", 0)
    .attr("width", width)
    .attr("height", height)
    .attr("preserveAspectRatio", "xMidYMid slice")
    .style("pointer-events", "none");
};

/**
 * Rend une couche de lignes (métro, bus, etc.)
 */
export const renderLines = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  lines: GeoJsonFeature[],
  stations: GeoJsonFeature[],
  pathGenerator: d3.GeoPath,
  pathStations: string[],
  userProfile: UserProfile,
  layerName: string = 'metro',
  style: LayerStyle = DEFAULT_METRO_STYLE,
  nameToId: Record<string, string> = stationNameToId
): void => {
  const linesGroup = g.append("g").attr("class", `${layerName}-lines-layer`);
  
  linesGroup.selectAll("path")
    .data(lines)
    .enter()
    .append("path")
    .attr("d", (d: any) => pathGenerator(d))
    .attr("fill", "none")
    .attr("stroke", (d: any) => {
      const isActive = isLinkInPath(d, pathStations, stations, nameToId);
      return getLineColor(d, isActive, userProfile);
    })
    .attr("stroke-width", (d: any) => {
      const isActive = isLinkInPath(d, pathStations, stations, nameToId);
      return isActive ? style.strokeWidth.active : style.strokeWidth.inactive;
    })
    .attr("opacity", (d: any) => {
      const isActive = isLinkInPath(d, pathStations, stations, nameToId);
      return isActive ? style.opacity.active : style.opacity.inactive;
    })
    .attr("stroke-linecap", "round")
    .attr("stroke-linejoin", "round")
    .attr("stroke-dasharray", style.dashArray || null);
};

/**
 * Rend les stations (cercles et labels)
 */
export const renderStations = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  stations: GeoJsonFeature[],
  projection: d3.GeoProjection,
  pathStations: string[],
  layerName: string = 'metro',
  nameToId: Record<string, string> = stationNameToId
): d3.Selection<SVGGElement, GeoJsonFeature, SVGGElement, unknown> => {
  const stationsGroup = g.append("g").attr("class", `${layerName}-stations-layer`);
  
  // Pour les bus (pas de path), afficher toutes les stations ; pour le métro, filtrer
  const displayedStations = pathStations.length > 0
    ? filterStationsInPath(stations, pathStations, nameToId)
    : stations;
  
  const stationNodes = stationsGroup.selectAll("g")
    .data(displayedStations)
    .enter()
    .append("g")
    .attr("class", "station-node")
    .attr("transform", (d: any) => {
      const [lon, lat] = d.geometry.coordinates;
      const projected = projection([lon, lat]);
      if (!projected) return `translate(0, 0)`;
      const [x, y] = projected;
      return `translate(${x}, ${y})`;
    });
  
  // Cercle de la station (plus petit pour les bus)
  const isBus = layerName === 'bus';
  stationNodes.append("circle")
    .attr("r", isBus ? 2 : 4)
    .attr("fill", "white")
    .attr("stroke", isBus ? "#999" : "#333")
    .attr("stroke-width", isBus ? 1 : 2);
  
  // Label de la station
  stationNodes.append("text")
    .attr("class", (d: any) => {
      if (isBus) return `station-label bus-station-label`;
      const level = getStationLevel(d.properties.station_label);
      return `station-label station-label-level-${level}`;
    })
    .text((d: any) => d.properties.station_label)
    .attr("dy", -10)
    .attr("text-anchor", "middle")
    .attr("font-size", isBus ? "7px" : "10px")
    .attr("font-family", "Arial, sans-serif")
    .attr("font-weight", isBus ? "normal" : "bold")
    .style("paint-order", "stroke")
    .style("stroke", "white")
    .style("stroke-width", "3px")
    .style("opacity", (d: any) => {
      if (isBus) return 0; // Labels bus masqués par défaut, visibles au zoom
      const level = getStationLevel(d.properties.station_label);
      return level === 1 ? 1 : 0; // Seul niveau 1 visible au démarrage
    });
  
  return stationNodes;
};

/**
 * Ajoute les marqueurs utilisateur (domicile/travail)
 */
export const renderUserMarkers = (
  stationNodes: d3.Selection<SVGGElement, GeoJsonFeature, SVGGElement, unknown>,
  userProfile: UserProfile
): void => {
  const domicileName = stationIdToName[userProfile.domicile];
  const travailName = stationIdToName[userProfile.travail];
  
  // Icône Domicile 🏠
  if (domicileName) {
    stationNodes.filter((d: any) => d.properties.station_label === domicileName)
      .append("text")
      .text("🏠")
      .attr("dy", -25)
      .attr("text-anchor", "middle")
      .attr("font-size", "18px")
      .attr("class", "user-marker home-marker");
  }
  
  // Icône Travail 💼
  if (travailName) {
    stationNodes.filter((d: any) => d.properties.station_label === travailName)
      .append("text")
      .text("💼")
      .attr("dy", domicileName === travailName ? -40 : -25)
      .attr("text-anchor", "middle")
      .attr("font-size", "18px")
      .attr("class", "user-marker work-marker");
  }
};

/**
 * Configure le zoom sémantique
 */
export const setupZoom = (
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  scaleExtent: [number, number],
  labelThresholds: { level1: number; level2: number; level3: number }
): void => {
  const zoom = d3.zoom<SVGSVGElement, unknown>()
    .scaleExtent(scaleExtent)
    .on("zoom", (event) => {
      const k = event.transform.k;
      g.attr("transform", event.transform);
      
      // Zoom sémantique: affichage conditionnel des labels
      g.selectAll(".station-label-level-1")
        .transition()
        .duration(200)
        .style("opacity", 1);
      
      g.selectAll(".station-label-level-2")
        .transition()
        .duration(200)
        .style("opacity", k > labelThresholds.level2 ? 1 : 0);
      
      g.selectAll(".station-label-level-3")
        .transition()
        .duration(200)
        .style("opacity", k > labelThresholds.level3 ? 1 : 0);
      
      // Taille adaptative des labels
      g.selectAll(".station-label")
        .attr("font-size", `${10 / Math.sqrt(k)}px`);
      
      // Labels bus : visibles uniquement à fort zoom
      g.selectAll(".bus-station-label")
        .transition()
        .duration(200)
        .style("opacity", k > 3 ? 0.8 : 0)
        .attr("font-size", `${7 / Math.sqrt(k)}px`);
    }
);
  
  svg.call(zoom as any);
};
