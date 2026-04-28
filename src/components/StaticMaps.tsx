/**
 * Composant de carte statique utilisant D3-geo
**/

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
  busGeoJsonData,
  onSvgReady,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const { width, height } = MAP_DIMENSIONS;

  useEffect(() => {
    onSvgReady?.(svgRef.current);
    return () => onSvgReady?.(null);
  }, [onSvgReady]);

  useEffect(() => {
    if (!svgRef.current || !geoJsonData) return;
    
    // Initialisation du SVG
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    // Groupe principal (zoomable)
    const g = svg.append("g").attr("class", "main-group");

    // 1. FOND DE CARTE
    renderBackground(
      g,
      userProfile.customBackgroundUrl || fondMetro,
      width,
      height,
      {
        opacity: userProfile.customBackgroundOpacity ?? 1,
        scale: userProfile.customBackgroundScale ?? 1,
        offsetX: userProfile.customBackgroundOffsetX ?? 0,
        offsetY: userProfile.customBackgroundOffsetY ?? 0,
      }
    );

    // 2. CONFIGURATION PROJECTION
    const projection = d3.geoMercator()
      .fitSize([width, height], geoJsonData);

    const pathGenerator = d3.geoPath().projection(projection);

    // 3. SÉPARATION DES DONNÉES MÉTRO
    const { lines: rawLines, stations: rawStations } = separateFeaturesByType(geoJsonData);

    const getFeatureLabels = (feature: any): string[] => {
      const directLabels = Array.isArray(feature?.properties?.lines)
        ? feature.properties.lines
            .map((line: any) => line?.label)
            .filter((label: unknown): label is string => typeof label === 'string' && label.length > 0)
        : [];

      if (directLabels.length > 0) return directLabels;

      if (typeof feature?.properties?.dbg_lines === 'string' && feature.properties.dbg_lines.length > 0) {
        return feature.properties.dbg_lines
          .split(',')
          .map((label: string) => label.trim())
          .filter((label: string) => label.length > 0);
      }

      return [];
    };

    const isMetroLabel = (label: string): boolean => {
      const normalized = label.trim().toUpperCase();
      return /^(A|B|C|D|F|F1|F2)$/.test(normalized);
    };
    const isBusLabel = (label: string) => !isMetroLabel(label);
    const getMetroLabelsOnly = (feature: any): string[] => {
      return getFeatureLabels(feature).filter((label) => isMetroLabel(label));
    };

    const isMergedOctiData = userProfile.geometry === 'octilineaire';
    const displayMode = userProfile.displayMode ?? 'full-network';
    const isPathMode = displayMode === 'path';
    const isFullNetworkMode = displayMode === 'full-network';

    const isMetroNetworkVisible = isFullNetworkMode ? true : userProfile.showMetroLines !== false;
    const isBusNetworkVisible = isFullNetworkMode ? true : userProfile.showBusLines === true;

    const visibleMetroLines = isFullNetworkMode ? undefined : userProfile.metroVisibleLines;
    const visibleBusLines = isFullNetworkMode ? undefined : userProfile.busVisibleLines;
    const effectivePathStations = isPathMode ? pathStations : [];

    const hasVisibleMetroLines = !visibleMetroLines || visibleMetroLines.length > 0;
    const hasVisibleBusLines = !visibleBusLines || visibleBusLines.length > 0;
    const showStationLabels = userProfile.showStationLabels !== false;

    const isVisibleBySelection = (labels: string[], visibleLines?: string[]) => {
      if (!visibleLines) return true;
      if (labels.length === 0) return true;
      return labels.some((label) => visibleLines.includes(label));
    };

    const busLinesFromMain = isMergedOctiData
      ? rawLines.filter((line: any) => getFeatureLabels(line).some((label) => isBusLabel(label)))
      : [];

    const metroLines = isMergedOctiData
      ? rawLines.filter((line: any) => getMetroLabelsOnly(line).length > 0)
      : rawLines;

    const filteredMetroLines = metroLines.filter((line: any) =>
      isVisibleBySelection(getFeatureLabels(line), visibleMetroLines)
    );

    const filteredBusLinesFromMain = busLinesFromMain.filter((line: any) =>
      isVisibleBySelection(getFeatureLabels(line), visibleBusLines)
    );

    const metroStations = rawStations;

    // 4. RENDU DES LIGNES DE BUS (sous le métro, si activé)
    if (isBusNetworkVisible && hasVisibleBusLines) {
      const sourceBusData = isMergedOctiData ? geoJsonData : busGeoJsonData;
      if (!sourceBusData) {
        // Pas de source bus disponible dans ce mode.
      } else {
        const { lines: unfilteredBusLines, stations: busStations } = isMergedOctiData
          ? { lines: filteredBusLinesFromMain, stations: rawStations }
          : separateFeaturesByType(sourceBusData);

        const busLines = unfilteredBusLines.filter((line: any) =>
          isVisibleBySelection(getFeatureLabels(line), visibleBusLines)
        );

        if (busLines.length > 0) {
          renderLines(
            g,
            busLines,
            busStations,
            pathGenerator,
            effectivePathStations,
            userProfile,
            'bus',
            DEFAULT_BUS_STYLE,
            busStationNameToId  // mapping nom → ID bus
          );

          renderStations(
            g,
            busStations,
            projection,
            effectivePathStations,
            'bus',
            busStationNameToId,  // mapping nom → ID bus
            visibleBusLines,
            busLines,
            getFeatureLabels,
            showStationLabels
          );
        }
      }
    }

    // 5. RENDU DES LIGNES DE MÉTRO (par-dessus les bus)
    if (isMetroNetworkVisible && hasVisibleMetroLines && filteredMetroLines.length > 0) {
      renderLines(
        g,
        filteredMetroLines,
        metroStations,
        pathGenerator,
        effectivePathStations,
        userProfile,
        'metro',
        DEFAULT_METRO_STYLE
      );

      // 6. RENDU DES STATIONS DE MÉTRO
      renderStations(
        g,
        metroStations,
        projection,
        effectivePathStations,
        'metro',
        undefined,
        visibleMetroLines,
        filteredMetroLines,
        getFeatureLabels,
        showStationLabels
      );
    }

    // 7. MARQUEURS UTILISATEUR (Domicile/Travail)
    // Rendu indépendant des couches visibles : fonctionne même si le métro est masqué.
    if (isPathMode) {
      renderUserMarkers(g, rawStations, projection, userProfile);
    }

    // 8. CONFIGURATION DU ZOOM SÉMANTIQUE
    setupZoom(
      svg,
      g,
      ZOOM_CONFIG.scaleExtent,
      ZOOM_CONFIG.labelThresholds,
      ZOOM_CONFIG.transitionDuration,
      ZOOM_CONFIG.semantic
    );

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
