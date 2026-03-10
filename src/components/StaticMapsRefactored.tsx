/**
 * Composant de carte statique utilisant D3-geo
 * Version refactorisée avec modules séparés
 */

import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import fondMetro from '../assets/fond-metro.svg';

import type { StaticMapProps } from './map/types';
import { 
  MAP_DIMENSIONS, 
  ZOOM_CONFIG, 
  DEFAULT_METRO_STYLE,
  DEFAULT_BUS_STYLE,
  busStationNameToId 
} from './map/constants';
import { 
  separateFeaturesByType 
} from './map/helpers';
import {
  renderBackground,
  renderLines,
  renderStations,
  renderUserMarkers,
  setupZoom
} from './map/renderers';

/**
 * Composant principal de carte schématique D3
 */
const StaticMap: React.FC<StaticMapProps> = ({ 
  userProfile, 
  geoJsonData, 
  pathStations,
  busGeoJsonData 
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { width, height } = MAP_DIMENSIONS;

  useEffect(() => {
    if (!svgRef.current || !geoJsonData) return;
    
    // Initialisation du SVG
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Groupe principal (zoomable)
    const g = svg.append("g").attr("class", "main-group");

    // 1. FOND DE CARTE
    renderBackground(g, fondMetro, width, height);

    // 2. CONFIGURATION PROJECTION
    const projection = d3.geoMercator()
      .fitSize([width, height], geoJsonData);

    const pathGenerator = d3.geoPath().projection(projection);

    // 3. SÉPARATION DES DONNÉES MÉTRO
    const { lines: metroLines, stations: metroStations } = separateFeaturesByType(geoJsonData);

    // 4. RENDU DES LIGNES DE BUS (sous le métro, si activé)
    if (userProfile.showBusLines && busGeoJsonData) {
      const { lines: busLines, stations: busStations } = separateFeaturesByType(busGeoJsonData);

      renderLines(
        g,
        busLines,
        busStations,
        pathGenerator,
        pathStations,       // maintenant on passe le chemin réel
        userProfile,
        'bus',
        DEFAULT_BUS_STYLE,
        busStationNameToId  // mapping nom → ID bus
      );

      renderStations(
        g,
        busStations,
        projection,
        pathStations,       // maintenant on passe le chemin réel
        'bus',
        busStationNameToId  // mapping nom → ID bus
      );
    }

    // 5. RENDU DES LIGNES DE MÉTRO (par-dessus les bus)
    if (userProfile.showMetroLines !== false) {
      renderLines(
        g,
        metroLines,
        metroStations,
        pathGenerator,
        pathStations,
        userProfile,
        'metro',
        DEFAULT_METRO_STYLE
      );

      // 6. RENDU DES STATIONS DE MÉTRO
      const stationNodes = renderStations(
        g,
        metroStations,
        projection,
        pathStations,
        'metro'
      );

      // 7. MARQUEURS UTILISATEUR (Domicile/Travail)
      renderUserMarkers(stationNodes, userProfile);
    }

    // 8. CONFIGURATION DU ZOOM SÉMANTIQUE
    setupZoom(svg, g, ZOOM_CONFIG.scaleExtent, ZOOM_CONFIG.labelThresholds);

  }, [userProfile, geoJsonData, pathStations, busGeoJsonData]);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        backgroundColor: '#f9f9f9'
      }}
    >
      <svg 
        ref={svgRef} 
        width="100%" 
        height="100%" 
        viewBox={`0 0 ${width} ${height}`} 
        preserveAspectRatio="xMidYMid meet" 
      />
    </div>
  );
};

export default StaticMap;
