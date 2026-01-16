import type { UserProfile } from "../types";

export default function Sidebar({ userProfile, handleChange, handleDownload }: { userProfile: UserProfile; handleChange: (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void; handleDownload: () => void }) {
    return (
      <div style={{ width: '320px', padding: '20px', background: '#f8f9fa', height: '100vh', boxSizing: 'border-box' }}>
        <h2 style={{color: '#333'}}>Mon Profil TCL</h2>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Type de carte</label>
          <select name="mapType" onChange={handleChange} value={userProfile.mapType} style={{width:'100%', padding:'8px'}}>
            <option value="schematisee">Schématisée (Metro Map)</option>
            <option value="geographique">Géographique (Réel)</option>
          </select>
        </div>

        <div style={{marginBottom: '15px'}}>
          <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Géométrie</label>
          <select name="geometry" onChange={handleChange} value={userProfile.geometry} style={{width:'100%', padding:'8px'}}>
            <option value="topographique">Octilinéaire (Standard)</option>
            <option value="curviligne">Curviligne (Organique)</option>
            <option value="rectiligne">Rectiligne (Circuit / 8-bit)</option>
          </select>
        </div>

        <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Domicile</label>
            <select name="domicile" onChange={handleChange} value={userProfile.domicile} style={{width:'100%', padding:'8px'}}>
                <option value="vieux_lyon">Vieux Lyon</option>
                <option value="bellecour">Bellecour</option>
                <option value="croix_rousse">Croix-Rousse</option>
                <option value="cuire">Cuire</option>
            </select>
        </div>

        <hr style={{border:'0', borderTop:'1px solid #ddd', margin:'20px 0'}}/>

        <div style={{marginBottom: '15px'}}>
            <label style={{display:'block', marginBottom:'5px', fontWeight:'bold'}}>Couleur Lignes</label>
            <input type="color" name="lineColor" onChange={handleChange} value={userProfile.lineColor} style={{width:'100%', height:'40px'}} />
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