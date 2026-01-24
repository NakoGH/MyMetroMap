import React, { useState, type ChangeEvent, useRef, useCallback } from 'react';
// import MapCanvas from './components/MapCanvas';
// import MapCanvas from './components/mapcanvasbis';
import LeafletMap from './components/LeafletMap';
import StaticMap from './components/StaticMaps';
import Sidebar from './components/Sidebar';

import { findShortestPath } from './pathfinding';

import rawData from './data/lyon_metro.json'; // Nécessaire pour passer les liens à la fonction
import dataOcti from './data/lyon_metro_octi.json';
import dataRecti from './data/lyon_metro_orthln.json';
import dataCurvi from './data/lyon_metro_orth.json';


import type { UserProfile } from './types';
import { toPng } from 'html-to-image';

const App: React.FC = () => {
  // Initialisation typée
  const [userProfile, setUserProfile] = useState<UserProfile>({
    profession: 'etudiant',
    domicile: 'vieux_lyon',
    travail: 'cordeliers',
    mapType: 'schematisee',
    geometry: 'octilineaire',
    lineColor: '#e60042',    colorMode: 'custom',    modeAffichage: 'mobile',
    basemap: 'cartodb-light'
  });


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

const handleDownload = useCallback(() => {
  if (mapContainerRef.current === null) {
    return;
  }

  toPng(mapContainerRef.current, { cacheBust: true, backgroundColor: '#fff' })
    .then((dataUrl) => {
      const link = document.createElement('a');
      link.download = `ma-carte-lyon-${userProfile.profession}.png`;
      link.href = dataUrl;
      link.click();
    })
    .catch((err) => {
      console.log(err);
    });
}, [mapContainerRef, userProfile]);


  const handleChange = (e: ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
    const { name, value } = e.target;
    setUserProfile(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div style={{ display: 'flex', fontFamily: 'Arial, sans-serif' }}>
      <Sidebar 
        userProfile={userProfile} 
        handleChange={handleChange} 
        handleDownload={handleDownload} 
      />

      {/* MAP AREA */}
      <div ref={mapContainerRef} style={{ flex: 1, padding: '20px', background: '#fff', position: 'relative' }}>
        
        {userProfile.mapType === 'geographique' ? (
          // --- MODE LEAFLET (Carte réelle) ---
          <LeafletMap 
              userProfile={userProfile} 
              // On calcule le chemin ici pour le passer au composant Leaflet
              pathStations={findShortestPath(userProfile.domicile, userProfile.travail, rawData.links as any)}
          />
        ) : (
          // --- MODE D3 (Schématique / Artistique) ---
          <StaticMap 
            userProfile={userProfile} 
            geoJsonData={getActiveData()}
            pathStations={findShortestPath(userProfile.domicile, userProfile.travail, rawData.links as any)}
          />
        )}

      </div>

    </div>
  );
};

export default App;