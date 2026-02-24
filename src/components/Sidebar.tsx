import { useState } from "react";
import type { UserProfile } from "../types";

const stationsList = [
    { "id": "ampere", "name": "Ampère - V.Hugo" },
    { "id": "bellecour", "name": "Bellecour" },
    { "id": "brotteaux", "name": "Brotteaux" },
    { "id": "charpennes", "name": "Charpennes" },
    { "id": "cordeliers", "name": "Cordeliers" },
    { "id": "croix_paquet", "name": "Croix-Paquet" },
    { "id": "croix_rousse", "name": "Croix-Rousse" },
    { "id": "cuire", "name": "Cuire" },
    { "id": "cusset", "name": "Cusset" },
    { "id": "debourg", "name": "Debourg" },
    { "id": "flachet", "name": "Flachet" },
    { "id": "foch", "name": "Foch" },
    { "id": "garibaldi", "name": "Garibaldi" },
    { "id": "gare_oullins", "name": "Gare d'Oullins" },
    { "id": "gare_vaise", "name": "Gare de Vaise" },
    { "id": "gare_venissieux", "name": "Gare de Vénissieux" },
    { "id": "gorge_loup", "name": "Gorge de Loup" },
    { "id": "grange_blanche", "name": "Grange Blanche" },
    { "id": "gratte_ciel", "name": "Gratte-Ciel" },
    { "id": "guichard", "name": "Place Guichard" },
    { "id": "guillotiere", "name": "Guillotière" },
    { "id": "henon", "name": "Hénon" },
    { "id": "hotel_de_ville", "name": "Hôtel de Ville" },
    { "id": "jean_jaures", "name": "Place Jean Jaurès" },
    { "id": "jean_mace", "name": "Jean Macé" },
    { "id": "la_soie", "name": "Vaulx-en-Velin La Soie" },
    { "id": "laennec", "name": "Laennec" },
    { "id": "laurent_bonnevay", "name": "Laurent Bonnevay" },
    { "id": "massena", "name": "Masséna" },
    { "id": "mermoz", "name": "Mermoz-Pinel" },
    { "id": "monplaisir", "name": "Monplaisir - Lumière" },
    { "id": "oullins_centre", "name": "Oullins Centre" },
    { "id": "parilly", "name": "Parilly" },
    { "id": "part_dieu", "name": "Part-Dieu" },
    { "id": "perrache", "name": "Perrache" },
    { "id": "republique", "name": "République" },
    { "id": "sans_souci", "name": "Sans Souci" },
    { "id": "saxe_gambetta", "name": "Saxe-Gambetta" },
    { "id": "st_genis_laval", "name": "St-Genis-Laval Hôp. Sud" },
    { "id": "stade_gerland", "name": "Stade de Gerland" },
    { "id": "valmy", "name": "Valmy" },
    { "id": "vieux_lyon", "name": "Vieux Lyon" }
]

export default function Sidebar({ userProfile, handleChange, handleDownload }: { userProfile: UserProfile; handleChange: (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void; handleDownload: () => void }) {
    const [searchDomicile, setSearchDomicile] = useState("");
    const [searchTravail, setSearchTravail] = useState("");

    const filteredStationsDomicile = stationsList.filter(station => 
        station.name.toLowerCase().includes(searchDomicile.toLowerCase())
    );

    const filteredStationsTravail = stationsList.filter(station => 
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

        {userProfile.mapType === 'geographique' && (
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
        )}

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