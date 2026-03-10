import { useMemo, useState } from "react";
import type { UserProfile } from "../types";
import { stationsList } from "../data/stations";
import busData from "../data/lyon_bus.json";

/** Bus stations extraites du JSON, dédupliquées par ID */
const busStationsList: { id: string; name: string }[] = (() => {
  const seen = new Set<string>();
  const list: { id: string; name: string }[] = [];
  for (const s of (busData as any).stations) {
    if (!seen.has(s.id)) {
      seen.add(s.id);
      list.push({ id: s.id, name: s.name });
    }
  }
  return list.sort((a, b) => a.name.localeCompare(b.name));
})();

/** Combinaison des deux réseaux, préfixée pour distinguer */
const allStationsList = [
  ...stationsList.map(s => ({ id: s.id, name: `🚇 ${s.name}`, network: 'metro' as const })),
  ...busStationsList.map(s => ({ id: s.id, name: `🚌 ${s.name}`, network: 'bus' as const })),
];

export default function Sidebar({ userProfile, handleChange, handleDownload }: { userProfile: UserProfile; handleChange: (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void; handleDownload: () => void }) {
    const [searchDomicile, setSearchDomicile] = useState("");
    const [searchTravail, setSearchTravail] = useState("");

    // Sélection dynamique de la liste de stations selon le mode de pathfinding
    const activeStations = useMemo(() => {
      const mode = userProfile.pathfindingMode ?? 'metro';
      if (mode === 'metro') return stationsList.map(s => ({ ...s, network: 'metro' as const }));
      if (mode === 'bus') return busStationsList.map(s => ({ ...s, network: 'bus' as const }));
      return allStationsList; // multimodal
    }, [userProfile.pathfindingMode]);

    const filteredStationsDomicile = activeStations.filter(station => 
        station.name.toLowerCase().includes(searchDomicile.toLowerCase())
    );

    const filteredStationsTravail = activeStations.filter(station => 
        station.name.toLowerCase().includes(searchTravail.toLowerCase())
    );

    return (
      <div style={{ width: '320px', padding: '20px', background: '#f8f9fa', height: '100vh', boxSizing: 'border-box', borderRadius: '0 10px 10px 0', boxShadow: '2px 0 5px rgba(0,0,0,0.1)', overflowY: 'auto', marginLeft: '20px' }}>
        <h1 className="text-2xl font-bold mb-5">Mon Profil</h1>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Type de carte</label>
          <select name="mapType" onChange={handleChange} value={userProfile.mapType} style={{width:'100%', padding:'8px'}}>
            <option value="schematisee">Schématisée (Metro Map)</option>
            <option value="geographique">Géographique (Réel)</option>
          </select>
        </div>

        {userProfile.mapType === 'geographique' && (
          <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Fond de carte</label>
            <select name="basemap" onChange={handleChange} value={userProfile.basemap || 'cartodb-light'} style={{width:'100%', padding:'8px'}}>
              <option value="osm">OpenStreetMap</option>
              <option value="cartodb-light">CartoDB Clair</option>
              <option value="cartodb-dark">CartoDB Sombre</option>
              <option value="satellite">Satellite</option>
            </select>
          </div>
        )}

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'flex', alignItems:'center', cursor:'pointer'}}>
            <input 
              type="checkbox" 
              name="showMetroLines" 
              checked={userProfile.showMetroLines !== false}
              onChange={handleChange}
              style={{marginRight: '8px', cursor:'pointer', width: '18px', height: '18px'}}
            />
            <span style={{fontWeight:'bold'}}>Afficher les lignes de métro</span>
          </label>
        </div>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'flex', alignItems:'center', cursor:'pointer'}}>
            <input 
              type="checkbox" 
              name="showBusLines" 
              checked={userProfile.showBusLines || false}
              onChange={handleChange}
              style={{marginRight: '8px', cursor:'pointer', width: '18px', height: '18px'}}
            />
            <span style={{fontWeight:'bold'}}>Afficher les lignes de bus</span>
          </label>
        </div>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Mode itinéraire</label>
          <select name="pathfindingMode" onChange={handleChange} value={userProfile.pathfindingMode ?? 'metro'} style={{width:'100%', padding:'8px'}}>
            <option value="metro">🚇 Métro uniquement</option>
            <option value="bus">🚌 Bus uniquement</option>
            <option value="multimodal">🔀 Multimodal (Métro + Bus)</option>
          </select>
        </div>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'block', marginBottom:'5px', fontWeight:'bold', }}>Géométrie</label>
          <select name="geometry" onChange={handleChange} value={userProfile.geometry} style={{width:'100%', padding:'8px'}} disabled={userProfile.mapType === "geographique"}>
            <option value="octilineaire">Octilinéaire</option>
            <option value="concentrique">Concentrique</option>
            <option value="rectiligne">Rectiligne</option>
          </select>
        </div>

        <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Domicile</label>
            <input 
                type="text" 
                placeholder="🔍 Rechercher une station..." 
                value={searchDomicile}
                onChange={(e) => setSearchDomicile(e.target.value)}
                style={{width:'100%', padding:'8px', marginBottom:'5px', boxSizing:'border-box'}}
            />
            <select 
                name="domicile" 
                onChange={(e) => {
                    handleChange(e);
                    setSearchDomicile("");
                }} 
                value={userProfile.domicile} 
                style={{width:'100%', padding:'8px'}}
            >
                {filteredStationsDomicile.map(station => (
                    <option key={station.id} value={station.id}>{station.name}</option>
                ))}
            </select>
        </div>

        <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Travail</label>
            <input 
                type="text" 
                placeholder="🔍 Rechercher une station..." 
                value={searchTravail}
                onChange={(e) => setSearchTravail(e.target.value)}
                style={{width:'100%', padding:'8px', marginBottom:'5px', boxSizing:'border-box'}}
            />
            <select 
                name="travail" 
                onChange={(e) => {
                    handleChange(e);
                    setSearchTravail("");
                }} 
                value={userProfile.travail} 
                style={{width:'100%', padding:'8px'}}
            >
                {filteredStationsTravail.map(station => (
                    <option key={station.id} value={station.id}>{station.name}</option>
                ))}
            </select>
        </div>

        <hr style={{border:'0', borderTop:'1px solid #ddd', margin:'20px 0'}}/>

        <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Mode couleur du tracé</label>
            <select name="colorMode" onChange={handleChange} value={userProfile.colorMode} style={{width:'100%', padding:'8px'}}>
              <option value="custom">Couleur personnalisée</option>
              <option value="original">Couleurs originales des lignes</option>
            </select>
        </div>

        {userProfile.colorMode === 'custom' && (
          <div style={{marginBottom: '15px'}}>
              <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Couleur personnalisée</label>
              <input type="color" name="lineColor" onChange={handleChange} value={userProfile.lineColor} style={{width:'100%', height:'40px'}} />
          </div>
        )}

        <div>
          <label htmlFor="">Inactive color lignes</label>
          <select name="inactiveLineColor" id="">
            <option value="#f9f9f9">#f9f9f9</option>
            <option value="#e0e0e0">#e0e0e0</option>
          </select>
        </div>
        
        <button 
          onClick={handleDownload}
          style={{
            marginTop: '20px', 
            width: '100%', 
            padding: '10px', 
            background: '#333', 
            color: '#fff', 
            border: 'none', 
            cursor: 'pointer'
          }}
        >
          📸 Télécharger ma carte
        </button>
      </div>
  );
}