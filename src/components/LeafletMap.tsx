import React from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip, Marker, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { UserProfile, NetworkData, Link } from '../types';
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
  
  // Fonction utilitaire pour savoir si un lien est actif (même logique que D3)
  const isLinkActive = (link: Link) => {
    if (pathStations.length < 2) return true;
    const sIndex = pathStations.indexOf(link.source);
    const tIndex = pathStations.indexOf(link.target);
    return sIndex !== -1 && tIndex !== -1 && Math.abs(sIndex - tIndex) === 1;
  };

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
      style={{ height: "100%", width: "100%", borderRadius: '8px' }}
    >
      {/* 1. LE FOND DE CARTE */}
      <TileLayer
        attribution={basemapConfig.attribution}
        url={basemapConfig.url}
      />

      {/* 2. LES LIGNES DE MÉTRO */}
      {userProfile.showMetroLines !== false && data.links.map((link, i) => {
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

      {/* 2b. LIGNES DE BUS VIA GEOJSON (si activées et données topo disponibles) */}
      {userProfile.showBusLines && busGeoJsonData && (
        <GeoJSON
          key="bus-geojson"
          data={busGeoJsonData}
          style={(feature) => {
            if (feature?.geometry.type === 'LineString') {
              const color = feature.properties?.lines?.[0]?.color;
              return {
                color: color ? `#${color}` : '#778186',
                weight: 2,
                opacity: 0.5,
                dashArray: '5, 5',
              };
            }
            // Points : style invisible, rendu via pointToLayer
            return { opacity: 0, fillOpacity: 0 };
          }}
          pointToLayer={(_feature, latlng) => {
            return L.circleMarker(latlng, {
              radius: 2,
              color: '#778186',
              weight: 1,
              fillColor: '#778186',
              fillOpacity: 0.7,
            });
          }}
          onEachFeature={(feature, layer) => {
            if (feature.geometry.type === 'Point' && feature.properties?.station_label) {
              layer.bindTooltip(
                feature.properties.station_label,
                { direction: 'top', offset: [0, -5], opacity: 0.9 }
              );
            }
          }}
        />
      )}

      {/* 2c. LIGNES DE BUS LEGACY (fallback si pas de GeoJSON) */}
      {userProfile.showBusLines && !busGeoJsonData && busData && busData.links.map((link, i) => {
        const source = busData.stations.find(s => s.id === link.source);
        const target = busData.stations.find(s => s.id === link.target);

        if (!source || !target) return null;

        return (
          <Polyline
            key={`bus-${i}`}
            positions={[
              [source.coords.geo.lat, source.coords.geo.lon],
              [target.coords.geo.lat, target.coords.geo.lon]
            ]}
            pathOptions={{
              color: link.color || '#778186',
              weight: 2,
              opacity: 0.6,
              dashArray: '5, 5' // Lignes en pointillés pour différencier des lignes de métro
            }}
          />
        );
      })}

      {/* 3. LES STATIONS DE MÉTRO */}
      {userProfile.showMetroLines !== false && data.stations
        .filter(s => pathStations.includes(s.id))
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
          {/* Tooltip au survol */}
          <Tooltip direction="top" offset={[0, -5]} opacity={1}>
            {station.name}
          </Tooltip>
        </CircleMarker>
      ))}

      {/* 3b. STATIONS DE BUS LEGACY (fallback si pas de GeoJSON) */}
      {userProfile.showBusLines && !busGeoJsonData && busData && busData.stations.map((station) => (
        <CircleMarker
          key={`bus-station-${station.id}`}
          center={[station.coords.geo.lat, station.coords.geo.lon]}
          radius={2}
          pathOptions={{
            color: '#778186',
            weight: 1,
            fillColor: '#778186',
            fillOpacity: 0.7
          }}
        >
          <Tooltip direction="top" offset={[0, -5]} opacity={0.9}>
            {station.name}<br/>
            <small>Bus: {station.lines.join(', ')}</small>
          </Tooltip>
        </CircleMarker>
      ))}

      {/* 4. MARQUEURS SPÉCIAUX (DOMICILE / TRAVAIL) */}
      {userProfile.showMetroLines !== false && data.stations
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

    </MapContainer>
  );
};

export default LeafletMap;