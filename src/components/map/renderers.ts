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
  filterStationsInPath,
  filterStationsByLines,
  getActiveSegmentTokensForPath,
  resolveStationId
} from './helpers';
import { stationNameToId, DEFAULT_METRO_STYLE } from './constants';

/**
 * Rend l'image de fond
 */
export interface BackgroundRenderOptions {
  opacity?: number;
  scale?: number;
  offsetX?: number;
  offsetY?: number;
}

export const renderBackground = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  backgroundUrl: string,
  width: number,
  height: number,
  options: BackgroundRenderOptions = {}
): void => {
  const opacity = Math.max(0, Math.min(1, options.opacity ?? 1));
  const scale = options.scale ?? 1;
  const currentOffsetX = options.offsetX ?? 0;
  const currentOffsetY = options.offsetY ?? 0;

  const backgroundGroup = g.append("g")
    .attr("class", "background-layer")
    .attr("transform", `translate(${currentOffsetX}, ${currentOffsetY}) scale(${scale})`);

  backgroundGroup.append("image")
    .attr("href", backgroundUrl)
    .attr("x", 0)
    .attr("y", 0)
    .attr("width", width)
    .attr("height", height)
    .attr("preserveAspectRatio", "xMidYMid slice")
    .style("opacity", opacity)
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
  const activeTokens = getActiveSegmentTokensForPath(lines, stations, pathStations, nameToId);

  const getSegmentTokens = (feature: GeoJsonFeature): string[] => {
    const tokens: string[] = [];
    const id = String(feature.properties.id || '');
    const from = String(feature.properties.from || '');
    const to = String(feature.properties.to || '');

    if (id) tokens.push(`id:${id}`);
    if (from && to) {
      tokens.push(from < to ? `edge:${from}::${to}` : `edge:${to}::${from}`);
    }

    return tokens;
  };

  const isSegmentActive = (feature: GeoJsonFeature): boolean => {
    if (pathStations.length < 2) return true;
    if (activeTokens.size > 0) {
      const tokens = getSegmentTokens(feature);
      if (tokens.some((token) => activeTokens.has(token))) return true;
    }

    // Fallback legacy for datasets without from/to metadata.
    return isLinkInPath(feature, pathStations, stations, nameToId);
  };
  
  linesGroup.selectAll("path")
    .data(lines)
    .enter()
    .append("path")
    .attr("class", `${layerName}-line zoom-line`)
    .attr("d", (d: any) => pathGenerator(d))
    .attr("fill", "none")
    .attr("stroke", (d: any) => {
      const isActive = isSegmentActive(d);
      return getLineColor(d, isActive, userProfile, layerName === 'bus' ? 'bus' : 'metro');
    })
    .attr("stroke-width", (d: any) => {
      const isActive = isSegmentActive(d);
      return isActive ? style.strokeWidth.active : style.strokeWidth.inactive;
    })
    .attr("data-base-stroke-width", (d: any) => {
      const isActive = isSegmentActive(d);
      return isActive ? style.strokeWidth.active : style.strokeWidth.inactive;
    })
    .attr("opacity", (d: any) => {
      const isActive = isSegmentActive(d);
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
  nameToId: Record<string, string> = stationNameToId,
  visibleLines?: string[],
  linesForSelection: GeoJsonFeature[] = [],
  getFeatureLabels: (feature: GeoJsonFeature) => string[] = (feature) =>
    Array.isArray(feature.properties.lines)
      ? feature.properties.lines
          .map((line) => line?.label)
          .filter((label): label is string => typeof label === 'string' && label.length > 0)
      : [],
  showStationLabels: boolean = true
): d3.Selection<SVGGElement, GeoJsonFeature, SVGGElement, unknown> => {
  const stationsGroup = g.append("g").attr("class", `${layerName}-stations-layer`);
  
  // Priorité: filtre par chemin, sinon filtre par lignes visibles, sinon toutes les stations.
  const displayedStations = pathStations.length > 0
    ? filterStationsInPath(stations, pathStations, nameToId)
    : visibleLines
      ? filterStationsByLines(stations, visibleLines, linesForSelection, getFeatureLabels)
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
  const baseRadius = isBus ? 2 : 4;
  const baseStrokeWidth = isBus ? 1 : 2;
  stationNodes.append("circle")
    .attr("class", "station-circle zoom-station-circle")
    .attr("r", baseRadius)
    .attr("data-base-radius", baseRadius)
    .attr("data-base-stroke-width", baseStrokeWidth)
    .attr("fill", "white")
    .attr("stroke", isBus ? "#999" : "#333")
    .attr("stroke-width", baseStrokeWidth);
  
  if (showStationLabels) {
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
      .attr("data-base-font-size", isBus ? 7 : 10)
      .attr("data-base-stroke-width", 3)
      .style("paint-order", "stroke")
      .style("stroke", "white")
      .style("stroke-width", "3px")
      .style("opacity", (d: any) => {
        if (isBus) return 0; // Labels bus masqués par défaut, visibles au zoom
        const level = getStationLevel(d.properties.station_label);
        return level === 1 ? 1 : 0; // Seul niveau 1 visible au démarrage
      });
  }
  
  return stationNodes;
};

/**
 * Ajoute les marqueurs utilisateur (domicile/travail).
 * Opère directement sur le groupe SVG via les coordonnées projetées,
 * indépendamment de la visibilité des couches métro ou bus.
 */
export const renderUserMarkers = (
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  allStations: GeoJsonFeature[],
  projection: d3.GeoProjection,
  userProfile: UserProfile
): void => {
  const sameStation = userProfile.domicile === userProfile.travail;

  const addMarker = (station: GeoJsonFeature, emoji: string, dy: number, className: string) => {
    const [lon, lat] = station.geometry.coordinates as number[];
    const projected = projection([lon, lat]);
    if (!projected) return;
    const [x, y] = projected;
    g.append("text")
      .text(emoji)
      .attr("x", x)
      .attr("y", y + dy)
      .attr("text-anchor", "middle")
      .attr("font-size", "18px")
      .attr("data-base-font-size", 18)
      .attr("class", `user-marker ${className}`);
  };

  for (const station of allStations) {
    const label = String(station.properties.station_label || '');
    const id = resolveStationId(label, stationNameToId);
    if (id === userProfile.domicile) addMarker(station, "🏠", -25, "home-marker");
    if (id === userProfile.travail) addMarker(station, "💼", sameStation ? -40 : -25, "work-marker");
  }
};

/**
 * Configure le zoom sémantique
 */
export const setupZoom = (
  svg: d3.Selection<SVGSVGElement, unknown, null, undefined>,
  g: d3.Selection<SVGGElement, unknown, null, undefined>,
  scaleExtent: [number, number],
  labelThresholds: { level1: number; level2: number; level3: number },
  transitionDuration: number,
  semantic: {
    lineStrokeWidth: { min: number; max: number };
    stationRadius: { min: number; max: number };
    stationStrokeWidth: { min: number; max: number };
    markerFontSize: { min: number; max: number };
    labelFontSize: { min: number; max: number };
    labelStrokeWidth: { min: number; max: number };
  }
): void => {
  const clamp = (value: number, min: number, max: number): number => {
    return Math.max(min, Math.min(max, value));
  };

  const zoom = d3.zoom<SVGSVGElement, unknown>()
    .scaleExtent(scaleExtent)
    .on("zoom", (event) => {
      const k = event.transform.k;
      g.attr("transform", event.transform);
      
      // Zoom sémantique: affichage conditionnel des labels
      g.selectAll(".station-label-level-1")
        .style("opacity", 1);
      
      g.selectAll(".station-label-level-2")
        .style("opacity", k > labelThresholds.level2 ? 1 : 0);
      
      g.selectAll(".station-label-level-3")
        .style("opacity", k > labelThresholds.level3 ? 1 : 0);
      
      // Taille adaptative des labels
      g.selectAll<SVGTextElement, unknown>(".station-label")
        .attr("font-size", function () {
          const baseFontSize = Number(this.getAttribute("data-base-font-size") ?? 10);
          return `${clamp(baseFontSize / k, semantic.labelFontSize.min, semantic.labelFontSize.max)}px`;
        })
        .style("stroke-width", function () {
          const baseStrokeWidth = Number(this.getAttribute("data-base-stroke-width") ?? 3);
          return `${clamp(baseStrokeWidth / k, semantic.labelStrokeWidth.min, semantic.labelStrokeWidth.max)}px`;
        });
      
      // Labels bus : visibles uniquement à fort zoom
      g.selectAll(".bus-station-label")
        .style("opacity", k > 3 ? 0.8 : 0);

      // True semantic zoom: épaisseur de lignes constante en pixels écran.
      g.selectAll<SVGPathElement, unknown>(".zoom-line")
        .attr("stroke-width", function () {
          const baseStrokeWidth = Number(this.getAttribute("data-base-stroke-width") ?? 1);
          return clamp(baseStrokeWidth / k, semantic.lineStrokeWidth.min, semantic.lineStrokeWidth.max);
        });

      // True semantic zoom: taille des stations constante en pixels écran.
      g.selectAll<SVGCircleElement, unknown>(".zoom-station-circle")
        .attr("r", function () {
          const baseRadius = Number(this.getAttribute("data-base-radius") ?? 2);
          return clamp(baseRadius / k, semantic.stationRadius.min, semantic.stationRadius.max);
        })
        .attr("stroke-width", function () {
          const baseStrokeWidth = Number(this.getAttribute("data-base-stroke-width") ?? 1);
          return clamp(baseStrokeWidth / k, semantic.stationStrokeWidth.min, semantic.stationStrokeWidth.max);
        });

      // True semantic zoom: icônes domicile/travail constantes en pixels écran.
      g.selectAll<SVGTextElement, unknown>(".user-marker")
        .attr("font-size", function () {
          const baseFontSize = Number(this.getAttribute("data-base-font-size") ?? 18);
          return `${clamp(baseFontSize / k, semantic.markerFontSize.min, semantic.markerFontSize.max)}px`;
        })
        .style("transition", `font-size ${transitionDuration}ms linear`);
    }
);
  
  svg.call(zoom as any);
};
