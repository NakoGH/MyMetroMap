/**
 * Fonctions utilitaires pour les cartes
 */

import type { UserProfile } from '../../types';
import type { GeoJsonFeature } from './types';
import { stationNameToId, stationLevels } from './constants';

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
  
  const startStationId = nameToId[startStation.properties.station_label || ''];
  const endStationId = nameToId[endStation.properties.station_label || ''];
  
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
  userProfile: UserProfile
): string => {
  if (!isActive) return "#f9f9f9";
  
  if (userProfile.colorMode === 'custom') {
    return userProfile.lineColor;
  }
  
  const colorCode = lineFeature.properties.lines?.[0]?.color;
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
    const id = nameToId[station.properties.station_label || ''];
    return id && pathStations.includes(id);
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
