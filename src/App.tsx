import React, { useState, useEffect, type ChangeEvent, useRef, useCallback } from 'react';
import LeafletMap from './components/LeafletMap';
import StaticMap from './components/StaticMaps';
import Sidebar from './components/Sidebar';
import Legend from './components/Legend';
import Header from './components/Header';
import { SidebarProvider } from './components/ui/sidebar';

import { findShortestPath } from './pathfinding';

import rawData from './data/lyon_metro.json';
import dataOcti from './data/lyon_all_octi.json';
import dataRecti from './data/lyon_metro_orthln.json';
import dataCurvi from './data/lyon_metro_orth.json';
import busData from './data/lyon_bus.json';
import busTopoData from './data/lyonbus_filtre_topo.json';

import type { DisplayMode, UserProfile } from './types';
import { toPng, toSvg } from 'html-to-image';
import { downloadDataUrl, exportSvgElement } from './utils';

type ExportFormat = 'png' | 'svg';
type BackgroundTransformPatch = Partial<Pick<
  UserProfile,
  'customBackgroundOpacity' | 'customBackgroundScale' | 'customBackgroundOffsetX' | 'customBackgroundOffsetY' | 'customBackgroundLocked'
>>;

const extractMetroLineOptions = (): string[] => {
  const allLines = (rawData.links as Array<{ line?: string }>)
    .map((link) => link.line)
    .filter((line): line is string => typeof line === 'string' && line.length > 0);

  return Array.from(new Set(allLines)).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
};

const extractBusLineOptions = (): string[] => {
  const lineFeatures = (busTopoData?.features ?? []).filter((feature: any) => feature?.geometry?.type === 'LineString');

  const labels = lineFeatures
    .flatMap((feature: any) => (Array.isArray(feature?.properties?.lines) ? feature.properties.lines : []))
    .map((line: any) => line?.label)
    .filter((label: unknown): label is string => typeof label === 'string' && label.length > 0);

  return Array.from(new Set(labels)).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }));
};

const METRO_LINE_OPTIONS = extractMetroLineOptions();
const BUS_LINE_OPTIONS = extractBusLineOptions();

const STORAGE_KEY = 'metro-map-user-profile';

const loadProfileFromStorage = (): Partial<UserProfile> => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? (JSON.parse(stored) as Partial<UserProfile>) : {};
  } catch {
    return {};
  }
};

const normalizeProfile = (profile: Partial<UserProfile>): Partial<UserProfile> => {
  const normalizeNumber = (value: unknown, fallback: number): number => {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string') {
      const parsed = Number(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    return fallback;
  };

  return {
    ...profile,
    customBackgroundOpacity: normalizeNumber(profile.customBackgroundOpacity, 1),
    customBackgroundScale: normalizeNumber(profile.customBackgroundScale, 1),
    customBackgroundOffsetX: normalizeNumber(profile.customBackgroundOffsetX, 0),
    customBackgroundOffsetY: normalizeNumber(profile.customBackgroundOffsetY, 0),
    customBackgroundLocked:
      typeof profile.customBackgroundLocked === 'boolean' ? profile.customBackgroundLocked : false,
  };
};

const DEFAULT_PROFILE: UserProfile = {
  profession: 'etudiant',
  domicile: 'vieux_lyon',
  travail: 'cordeliers',
  mapType: 'schematisee',
  geometry: 'octilineaire',
  lineColor: '',
  colorMode: 'original',
  modeAffichage: 'mobile',
  basemap: 'cartodb-light',
  showMetroLines: true,
  showBusLines: true,
  showStationLabels: false,
  metroVisibleLines: ['A', 'B'],
  busVisibleLines: ['C5', 'C6', 'C8'],
  displayMode: 'selected-lines',
  pathfindingMode: 'metro',
  customBackgroundOpacity: 1,
  customBackgroundScale: 1,
  customBackgroundOffsetX: 0,
  customBackgroundOffsetY: 0,
  customBackgroundLocked: false,
};

const App: React.FC = () => {
  const [userProfile, setUserProfile] = useState<UserProfile>(() => ({
    ...DEFAULT_PROFILE,
    ...normalizeProfile(loadProfileFromStorage()),
  }));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(userProfile));
  }, [userProfile]);

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get('share');
    if (!slug) return;
    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    fetch(`${apiUrl}/maps/${slug}`)
      .then((r) => r.json())
      .then(({ success, data }) => {
        if (success) {
          setUserProfile({ ...DEFAULT_PROFILE, ...normalizeProfile(data.userProfile ?? {}) });
        }
      })
      .catch((err) => console.error('Failed to load shared map:', err));
  }, []);


  // 2. FONCTION POUR SÉLECTIONNER LE BON FICHIER
  const getActiveData = () => {
    switch (userProfile.geometry) {
      case 'octilineaire': return dataOcti;
      case 'concentrique': return dataCurvi;
      case 'rectiligne': return dataRecti;
      default: return dataOcti;
    }
  };

  // Crée une référence pour le conteneur de la carte (le div qui entoure <MapCanvas>)
const mapContainerRef = useRef<HTMLDivElement>(null);
  const staticMapSvgRef = useRef<SVGSVGElement | null>(null);

  const handleStaticSvgReady = useCallback((svg: SVGSVGElement | null) => {
    staticMapSvgRef.current = svg;
  }, []);

  const handleDownload = useCallback(async (format: ExportFormat) => {
  if (mapContainerRef.current === null) {
    return;
  }

    const baseFilename = `ma-carte-lyon-${userProfile.profession}`;

    try {
      if (format === 'svg' && userProfile.mapType === 'schematisee' && staticMapSvgRef.current) {
        exportSvgElement(staticMapSvgRef.current, `${baseFilename}.svg`);
        return;
      }

      if (format === 'svg') {
        const svgDataUrl = await toSvg(mapContainerRef.current, {
          cacheBust: true,
          backgroundColor: '#fff'
        });

        downloadDataUrl(svgDataUrl, `${baseFilename}.svg`);
        return;
      }

      const pngDataUrl = await toPng(mapContainerRef.current, {
        cacheBust: true,
        backgroundColor: '#fff'
      });

      downloadDataUrl(pngDataUrl, `${baseFilename}.png`);
    } catch (err) {
      console.log(err);
    }
  }, [userProfile.mapType, userProfile.profession]);


  const handleChange = (e: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    
    setUserProfile(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleChangeUserProfile = (profile: UserProfile) => {
    setUserProfile(profile);
  };

  const handleMetroVisibleLinesChange = useCallback((lines: string[]) => {
    setUserProfile((prev) => ({
      ...prev,
      metroVisibleLines: lines,
    }));
  }, []);

  const handleBusVisibleLinesChange = useCallback((lines: string[]) => {
    setUserProfile((prev) => ({
      ...prev,
      busVisibleLines: lines,
    }));
  }, []);

  const handleCustomBackgroundUpload = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.append('background', file);

    const apiUrl = import.meta.env.VITE_API_URL ?? '/api';
    const response = await fetch(`${apiUrl}/maps/upload-background`, {
      method: 'POST',
      body: formData,
    });

    const payload = await response.json();
    if (!response.ok || !payload.success) {
      throw new Error(payload.error ?? 'Upload du fond impossible');
    }

    setUserProfile((prev) => ({
      ...prev,
      customBackgroundUrl: payload.imageUrl,
      customBackgroundOffsetX: 0,
      customBackgroundOffsetY: 0,
      customBackgroundScale: 1,
      customBackgroundLocked: false,
    }));
  }, []);

  const handleBackgroundTransformChange = useCallback((patch: BackgroundTransformPatch) => {
    setUserProfile((prev) => ({
      ...prev,
      ...patch,
    }));
  }, []);

  const handleCustomBackgroundReset = useCallback(() => {
    setUserProfile((prev) => ({
      ...prev,
      customBackgroundUrl: undefined,
      customBackgroundOpacity: 1,
      customBackgroundScale: 1,
      customBackgroundOffsetX: 0,
      customBackgroundOffsetY: 0,
      customBackgroundLocked: false,
    }));
  }, []);

  const pathStations = findShortestPath(
    userProfile.domicile,
    userProfile.travail,
    rawData.links as any,
    (busData as any).links ?? [],
    userProfile.pathfindingMode ?? 'metro'
  );

  const displayMode: DisplayMode = userProfile.displayMode ?? 'full-network';
  const hasPath = pathStations.length > 1;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <Header 
        handleChangeUserProfil={handleChangeUserProfile} 
        currentUserProfile={userProfile}
      />

      <SidebarProvider className="min-h-0 flex-1 font-sans">
        <Sidebar 
          userProfile={userProfile} 
          handleChange={handleChange} 
          metroLineOptions={METRO_LINE_OPTIONS}
          busLineOptions={BUS_LINE_OPTIONS}
          onMetroVisibleLinesChange={handleMetroVisibleLinesChange}
          onBusVisibleLinesChange={handleBusVisibleLinesChange}
          onCustomBackgroundUpload={handleCustomBackgroundUpload}
          onBackgroundTransformChange={handleBackgroundTransformChange}
          onCustomBackgroundReset={handleCustomBackgroundReset}
          handleDownload={handleDownload} 
          />

        {/* MAP AREA */}
        <div ref={mapContainerRef} className="relative z-0 h-full min-h-0 flex-1 bg-white">
          <Legend userProfile={userProfile} hasPath={hasPath} displayMode={displayMode} />
          {userProfile.mapType === 'geographique' ? (
            // --- MODE LEAFLET (Carte réelle) ---
              <LeafletMap 
                userProfile={userProfile} 
                pathStations={pathStations}
                busData={busData as any}
                busGeoJsonData={busTopoData}
                />
          ) : (
            // --- MODE D3 (Schématique / Artistique) ---
              <StaticMap 
                userProfile={userProfile} 
                geoJsonData={getActiveData()}
                pathStations={pathStations}
                busGeoJsonData={userProfile.geometry === 'octilineaire' ? undefined : busTopoData}
                onSvgReady={handleStaticSvgReady}
                />
          )}

        </div>
      </SidebarProvider>
    </div>
  );
};

export default App;