/**
 * Tests unitaires pour les helpers de carte
 * Exemple d'utilisation avec Jest/Vitest
 */

import { describe, it, expect } from 'vitest';
import {
  getStationLevel,
  isLinkInPath,
  getLineColor,
  filterStationsInPath,
  separateFeaturesByType,
  getAdaptiveSize,
  shouldShowLabel
} from './helpers';
import type { GeoJsonFeature, UserProfile } from './types';

describe('Map Helpers', () => {
  describe('getStationLevel', () => {
    it('retourne le niveau 1 pour les hubs majeurs', () => {
      expect(getStationLevel('Bellecour')).toBe(1);
      expect(getStationLevel('Gare Part-Dieu V.Merle')).toBe(1);
    });

    it('retourne le niveau 2 pour les stations importantes', () => {
      expect(getStationLevel('Cordeliers')).toBe(2);
      expect(getStationLevel('Foch')).toBe(2);
    });

    it('retourne le niveau 3 pour les stations secondaires', () => {
      expect(getStationLevel('Ampère - Victor Hugo')).toBe(3);
    });

    it('retourne 3 par défaut pour les stations inconnues', () => {
      expect(getStationLevel('Station Inconnue')).toBe(3);
    });
  });

  describe('filterStationsInPath', () => {
    const mockStations: GeoJsonFeature[] = [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.8325, 45.7565] },
        properties: { station_label: 'Bellecour' }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.8357, 45.7640] },
        properties: { station_label: 'Hôtel de Ville L. Pradel' }
      },
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [4.8265, 45.7495] },
        properties: { station_label: 'Perrache' }
      }
    ];

    it('filtre correctement les stations du chemin', () => {
      const pathStations = ['bellecour', 'hotel_de_ville'];
      const result = filterStationsInPath(mockStations, pathStations);
      
      expect(result).toHaveLength(2);
      expect(result[0].properties.station_label).toBe('Bellecour');
      expect(result[1].properties.station_label).toBe('Hôtel de Ville L. Pradel');
    });

    it('retourne un tableau vide si aucune station ne correspond', () => {
      const pathStations = ['non_existant'];
      const result = filterStationsInPath(mockStations, pathStations);
      
      expect(result).toHaveLength(0);
    });
  });

  describe('getLineColor', () => {
    const mockUserProfile: UserProfile = {
      profession: 'etudiant',
      domicile: 'bellecour',
      travail: 'part_dieu',
      mapType: 'schematisee',
      geometry: 'octilineaire',
      lineColor: '#FF0000',
      colorMode: 'custom',
      modeAffichage: 'mobile'
    };

    const mockFeature: GeoJsonFeature = {
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: [[4.8, 45.7], [4.9, 45.8]] },
      properties: {
        lines: [{ label: 'A', color: '0000FF' }]
      }
    };

    it('retourne la couleur grise pour les lignes inactives', () => {
      const color = getLineColor(mockFeature, false, mockUserProfile);
      expect(color).toBe('#f9f9f9');
    });

    it('retourne la couleur personnalisée en mode custom', () => {
      const color = getLineColor(mockFeature, true, mockUserProfile);
      expect(color).toBe('#FF0000');
    });

    it('retourne la couleur originale en mode original', () => {
      const profileOriginal = { ...mockUserProfile, colorMode: 'original' as const };
      const color = getLineColor(mockFeature, true, profileOriginal);
      expect(color).toBe('#0000FF');
    });
  });

  describe('separateFeaturesByType', () => {
    const mockGeoJson = {
      type: 'FeatureCollection',
      features: [
        { type: 'Feature', geometry: { type: 'Point', coordinates: [4, 45] }, properties: {} },
        { type: 'Feature', geometry: { type: 'LineString', coordinates: [[4, 45], [5, 46]] }, properties: {} },
        { type: 'Feature', geometry: { type: 'Point', coordinates: [5, 46] }, properties: {} },
        { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[4, 45], [5, 45], [5, 46], [4, 46], [4, 45]]] }, properties: {} }
      ]
    };

    it('sépare correctement les features par type', () => {
      const { lines, stations, polygons } = separateFeaturesByType(mockGeoJson);
      
      expect(lines).toHaveLength(1);
      expect(stations).toHaveLength(2);
      expect(polygons).toHaveLength(1);
    });
  });

  describe('getAdaptiveSize', () => {
    it('adapte la taille selon le niveau de zoom', () => {
      expect(getAdaptiveSize(10, 1)).toBe(10);
      expect(getAdaptiveSize(10, 4)).toBe(5);
      expect(getAdaptiveSize(10, 9)).toBe(10 / 3);
    });
  });

  describe('shouldShowLabel', () => {
    it('affiche toujours les labels de niveau 1', () => {
      expect(shouldShowLabel(1, 0.5)).toBe(true);
      expect(shouldShowLabel(1, 1)).toBe(true);
      expect(shouldShowLabel(1, 4)).toBe(true);
    });

    it('affiche les labels de niveau 2 au-dessus de 0.8x', () => {
      expect(shouldShowLabel(2, 0.7)).toBe(false);
      expect(shouldShowLabel(2, 0.9)).toBe(true);
      expect(shouldShowLabel(2, 2)).toBe(true);
    });

    it('affiche les labels de niveau 3 au-dessus de 2x', () => {
      expect(shouldShowLabel(3, 1)).toBe(false);
      expect(shouldShowLabel(3, 1.5)).toBe(false);
      expect(shouldShowLabel(3, 2.5)).toBe(true);
    });
  });
});
