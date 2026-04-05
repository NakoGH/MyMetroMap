/**
 * Types et interfaces pour les composants de carte
 */

import type { UserProfile } from '../../types';

export interface StaticMapProps {
  userProfile: UserProfile;
  geoJsonData: any;
  pathStations: string[];
  busGeoJsonData?: any;
  onSvgReady?: (svg: SVGSVGElement | null) => void;
}

export interface LayerConfig {
  name: string;
  geoJsonData: any;
  visible: boolean;
  style: LayerStyle;
}

export interface LayerStyle {
  strokeWidth: {
    active: number;
    inactive: number;
  };
  opacity: {
    active: number;
    inactive: number;
  };
  strokeColor?: string;
  dashArray?: string;
}

export interface GeoJsonFeature {
  type: string;
  geometry: {
    type: string;
    coordinates: number[] | number[][];
  };
  properties: {
    station_label?: string;
    lines?: Array<{
      label: string;
      color: string;
    }>;
    [key: string]: any;
  };
}

export interface ZoomConfig {
  scaleExtent: [number, number];
  labelThresholds: {
    level1: number;
    level2: number;
    level3: number;
  };
}
