import React, { useMemo } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, Marker, GeoJSON } from 'react-leaflet';
import L from 'leaflet';
import type { UserProfile, NetworkData, Link, DisplayMode } from '../types';
import rawData from '../data/lyon_metro.json';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

const data: NetworkData = rawData as unknown as NetworkData;

interface LeafletMapProps {
  userProfile: UserProfile;
  pathStations: string[];
  busData?: NetworkData;
  busGeoJsonData?: any; // GeoJSON FeatureCollection des lignes de bus
}

const LeafletMap: React.FC<LeafletMapProps> = ({ userProfile, pathStations, busData, busGeoJsonData }) => {
  const displayMode: DisplayMode = userProfile.displayMode ?? 'full-network';
  const isPathMode = displayMode === 'path';
  const isSelectedLinesMode = displayMode === 'selected-lines';
  const isFullNetworkMode = displayMode === 'full-network';

  const isMetroNetworkVisible = isFullNetworkMode ? true : userProfile.showMetroLines !== false;
  const isBusNetworkVisible = isFullNetworkMode ? true : userProfile.showBusLines === true;

  const visibleMetroLines = isFullNetworkMode ? undefined : userProfile.metroVisibleLines;
  const visibleBusLines = isFullNetworkMode ? undefined : userProfile.busVisibleLines;
  const showStationLabels = userProfile.showStationLabels !== false;

  const hasVisibleMetroLines = !visibleMetroLines || visibleMetroLines.length > 0;
  const hasVisibleBusLines = !visibleBusLines || visibleBusLines.length > 0;

  const isMetroLineVisible = (line: string) => {
    if (!visibleMetroLines) return true;
    return visibleMetroLines.includes(line);
  };

  const isBusLineVisible = (label?: string) => {
    if (!visibleBusLines) return true;
    if (!label) return true;
    return visibleBusLines.includes(label);
  };
  
  // Fonction utilitaire pour savoir si un lien est actif (même logique que D3)
  const isLinkActive = (link: Link) => {
    if (!isPathMode) return true;
    if (pathStations.length < 2) return true;
    const sIndex = pathStations.indexOf(link.source);
    const tIndex = pathStations.indexOf(link.target);
    return sIndex !== -1 && tIndex !== -1 && Math.abs(sIndex - tIndex) === 1;
  };

  const displayedMetroStations = useMemo(() => {
    if (!isMetroNetworkVisible || !hasVisibleMetroLines) return [];

    if (isPathMode) {
      return data.stations.filter((station) => pathStations.includes(station.id));
    }

    if (isFullNetworkMode) {
      return data.stations;
    }

    if (isSelectedLinesMode) {
      const selectedLines = new Set(visibleMetroLines ?? []);
      return data.stations.filter((station) =>
        Array.isArray(station.lines) && station.lines.some((line) => selectedLines.has(line))
      );
    }

    return data.stations;
  }, [hasVisibleMetroLines, isFullNetworkMode, isMetroNetworkVisible, isPathMode, isSelectedLinesMode, pathStations, visibleMetroLines]);

  // ── Mapping GeoJSON hex Point id → bus network node ID ────────────────
  const geoIdToBusId = useMemo(() => {
    if (!busGeoJsonData || !busData) return new Map<string, string>();
    const map = new Map<string, string>();

    // suffix numérique → station ID  (ex: "764" → "duchere_balmont_764")
    const suffixToStationId: Record<string, string> = {};
    const seen = new Set<string>();
    for (const s of busData.stations) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      const parts = s.id.split('_');
      suffixToStationId[parts[parts.length - 1]] = s.id;
    }

    const points = (busGeoJsonData.features || []).filter((f: any) => f.geometry.type === 'Point');
    for (const p of points) {
      const hexId: string = p.properties.id;
      if (p.properties.station_id) {
        // Station étiquetée → station_id suffix
        const busId = suffixToStationId[p.properties.station_id];
        if (busId) map.set(hexId, busId);
      } else {
        // Nœud de routage → derniers 8 caractères hex → nœud_SUFFIX_SUFFIX
        const suffix = hexId.slice(-8);
        map.set(hexId, `n\u0153ud_${suffix}_${suffix}`);
      }
    }
    return map;
  }, [busGeoJsonData, busData]);

  // ── Set des IDs de features GeoJSON actives (sur le chemin) ───────────
  const activeBusFeatureIds = useMemo(() => {
    if (!isPathMode || !busGeoJsonData || pathStations.length < 2) return new Set<string>();
    const activeSet = new Set<string>();
    for (const f of busGeoJsonData.features || []) {
      if (f.geometry.type !== 'LineString') continue;
      const fromBusId = geoIdToBusId.get(f.properties.from);
      const toBusId = geoIdToBusId.get(f.properties.to);
      if (!fromBusId || !toBusId) continue;
      const idx1 = pathStations.indexOf(fromBusId);
      const idx2 = pathStations.indexOf(toBusId);
      if (idx1 !== -1 && idx2 !== -1 && Math.abs(idx1 - idx2) === 1) {
        activeSet.add(f.properties.id);
      }
    }
    return activeSet;
  }, [busGeoJsonData, geoIdToBusId, isPathMode, pathStations]);

  // Configuration des fonds de carte
  const getBasemapConfig = () => {
    switch (userProfile.basemap) {
      case 'osm':
        return {
          url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        };
      case 'cartodb-dark':
        return {
          url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
        };
      case 'satellite':
        return {
          url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          attribution: '&copy; <a href="https://www.esri.com/">Esri</a>'
        };
      case 'cartodb-light':
      default:
        return {
          url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/">CARTO</a>'
        };
    }
  };

  const basemapConfig = getBasemapConfig();

  return (
    <MapContainer 
      center={[45.7565, 4.8325]} // Centre sur Lyon Bellecour)(
      zoom={13} 
      style={{ height: "100%", width: "100%"}}
    >
      {/* 1. LE FOND DE CARTE */}
      <TileLayer
        attribution={basemapConfig.attribution}
        url={basemapConfig.url}
      />

      {/* 2. LES LIGNES DE MÉTRO */}
      {isMetroNetworkVisible && hasVisibleMetroLines && data.links
        .filter((link) => isMetroLineVisible(link.line))
        .map((link, i) => {
        const source = data.stations.find(s => s.id === link.source);
        const target = data.stations.find(s => s.id === link.target);

        if (!source || !target) return null;

        const active = isLinkActive(link);

        return (
          <Polyline
            key={i}
            positions={[
              [source.coords.geo.lat, source.coords.geo.lon],
              [target.coords.geo.lat, target.coords.geo.lon]
            ]}
            pathOptions={{
              color: active 
                ? (userProfile.colorMode === 'custom' ? userProfile.lineColor : link.color) 
                : '#999',
              weight: active ? 6 : 3,
              opacity: active ? 1 : 0.4
            }}
          />
        );
      })}

      {/* 2b. LIGNES DE BUS (GeoJSON complet + highlighting chemin) */}
      {isBusNetworkVisible && hasVisibleBusLines && busGeoJsonData && (
        <GeoJSON
          key={`bus-geojson-${activeBusFeatureIds.size}-${pathStations.length}-${userProfile.colorMode}-${userProfile.lineColor}`}
          data={busGeoJsonData}
          style={(feature) => {
            if (feature?.geometry.type === 'LineString') {
              const hasPath = isPathMode && pathStations.length >= 2;
              const featureId = feature.properties?.id as string;
              const isActive = hasPath && activeBusFeatureIds.has(featureId);
              const color = feature.properties?.lines?.[0]?.color;
              const lineLabel = feature.properties?.lines?.[0]?.label as string | undefined;

              if (!isBusLineVisible(lineLabel)) {
                return {
                  color: '#000000',
                  weight: 0,
                  opacity: 0,
                };
              }

              if (isActive) {
                return {
                  color: userProfile.colorMode === 'custom'
                    ? userProfile.lineColor
                    : (color ? `#${color}` : '#778186'),
                  weight: 5,
                  opacity: 0.9,
                };
              }

              if (!hasPath) {
                return {
                  color: userProfile.colorMode === 'custom'
                    ? userProfile.lineColor
                    : (color ? `#${color}` : '#778186'),
                  weight: 3,
                  opacity: 0.75,
                };
              }

              // Lignes inactives / pas de chemin
              return {
                color: hasPath ? '#ccc' : (color ? `#${color}` : '#778186'),
                weight: 2,
                opacity: hasPath ? 0.25 : 0.5,
                dashArray: '5, 5',
              };
            }
            // Points : style invisible, rendu via pointToLayer
            return { opacity: 0, fillOpacity: 0, weight: 0 };
          }}
          pointToLayer={(_feature, latlng) => {
            return L.circleMarker(latlng, {
              radius: hasVisibleBusLines && isPathMode ? 3 : 0,
              color: '#778186',
              weight: 1,
              fillColor: '#fff',
              fillOpacity: hasVisibleBusLines && isPathMode ? 0.8 : 0,
            });
          }}
          onEachFeature={(feature, layer) => {
            if (showStationLabels && feature.geometry.type === 'Point' && feature.properties?.station_label) {
              layer.bindTooltip(
                feature.properties.station_label,
                { direction: 'top', offset: [0, -5], opacity: 0.9 }
              );
            }
          }}
        />
      )}

      {/* 3. LES STATIONS DE MÉTRO */}
      {isMetroNetworkVisible && hasVisibleMetroLines && displayedMetroStations
        .map((station) => (
        <CircleMarker
          key={station.id}
          center={[station.coords.geo.lat, station.coords.geo.lon]}
          radius={4}
          pathOptions={{
            color: 'black',
            weight: 1,
            fillColor: 'white',
            fillOpacity: 1
          }}
        >
          {showStationLabels && (
            <Tooltip direction="top" offset={[0, -5]} opacity={1}>
              {station.name}
            </Tooltip>
          )}
        </CircleMarker>
      ))}

      {/* 3b. STATIONS DE BUS SUR LE CHEMIN */}
      {isPathMode && isBusNetworkVisible && hasVisibleBusLines && busData && busData.stations
        .filter(s => pathStations.includes(s.id))
        .map((station) => (
        <CircleMarker
          key={`bus-path-station-${station.id}`}
          center={[station.coords.geo.lat, station.coords.geo.lon]}
          radius={4}
          pathOptions={{
            color: '#778186',
            weight: 1,
            fillColor: 'white',
            fillOpacity: 1
          }}
        >
          {showStationLabels && (
            <Tooltip direction="top" offset={[0, -5]} opacity={1}>
              🚌 {station.name}
            </Tooltip>
          )}
        </CircleMarker>
      ))}

      {/* 4. MARQUEURS SPÉCIAUX (DOMICILE / TRAVAIL) */}
      {isPathMode && data.stations
        .filter(s => s.id === userProfile.domicile || s.id === userProfile.travail)
        .map(s => (
          <Marker 
            key={`marker-${s.id}`} 
            position={[s.coords.geo.lat, s.coords.geo.lon]}
          >
             <Tooltip permanent direction="bottom">
               {s.id === userProfile.domicile ? "Domicile 🏠" : "Travail 💼"}
             </Tooltip>
          </Marker>
      ))}

      {/* 4b. MARQUEURS BUS (DOMICILE / TRAVAIL si station bus) */}
      {isPathMode && busData && busData.stations
        .filter(s => s.id === userProfile.domicile || s.id === userProfile.travail)
        .map(s => (
          <Marker 
            key={`bus-marker-${s.id}`} 
            position={[s.coords.geo.lat, s.coords.geo.lon]}
          >
             <Tooltip permanent direction="bottom">
               {s.id === userProfile.domicile ? "Domicile 🏠" : "Travail 💼"}
             </Tooltip>
          </Marker>
      ))}

    </MapContainer>
  );
};

export default LeafletMap;