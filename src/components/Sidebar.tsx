import { useMemo, useState } from "react";
import type { DisplayMode, UserProfile } from "../types";
import { stationsList } from "../data/stations";
import busData from "../data/lyon_bus.json";
import {
  Sidebar as UISidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarSeparator,
} from "./ui/sidebar";
import { Button } from "./ui/button";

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

interface SidebarProps {
  userProfile: UserProfile;
  handleChange: (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => void;
  handleDownload: (format: 'png' | 'svg') => void;
  metroLineOptions: string[];
  busLineOptions: string[];
  onMetroVisibleLinesChange: (lines: string[]) => void;
  onBusVisibleLinesChange: (lines: string[]) => void;
}

export default function Sidebar({
  userProfile,
  handleChange,
  handleDownload,
  metroLineOptions,
  busLineOptions,
  onMetroVisibleLinesChange,
  onBusVisibleLinesChange,
}: SidebarProps) {
    const [searchDomicile, setSearchDomicile] = useState("");
    const [searchTravail, setSearchTravail] = useState("");
  const [exportFormat, setExportFormat] = useState<'png' | 'svg'>('svg');

    const handleMultiSelectChange = (
      e: React.ChangeEvent<HTMLSelectElement>,
      onChange: (lines: string[]) => void,
    ) => {
      const values = Array.from(e.target.selectedOptions).map((option) => option.value);
      onChange(values);
    };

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
      <UISidebar collapsible="none" className="w-80 border-r bg-sidebar" variant="floating">
        <SidebarHeader className="px-5 pt-5 pb-2">
          <h1 className="text-2xl font-bold">Mon Profil</h1>
        </SidebarHeader>

        <SidebarContent className="px-5 pb-4">
          <SidebarGroup className="p-0">

          <div className="mb-4">
            <label className="mb-1 block font-bold">Type de carte</label>
            <select name="mapType" onChange={handleChange} value={userProfile.mapType} className="w-full rounded border px-2 py-2">
              <option value="schematisee">Schématisée (Metro Map)</option>
              <option value="geographique">Géographique (Réel)</option>
            </select>
          </div>

          {userProfile.mapType === 'geographique' && (
            <div className="mb-4">
              <label className="mb-1 block font-bold">Fond de carte</label>
              <select name="basemap" onChange={handleChange} value={userProfile.basemap || 'cartodb-light'} className="w-full rounded border px-2 py-2">
                <option value="osm">OpenStreetMap</option>
                <option value="cartodb-light">CartoDB Clair</option>
                <option value="cartodb-dark">CartoDB Sombre</option>
                <option value="satellite">Satellite</option>
              </select>
            </div>
          )}

          <div className="mb-4"> 
            <h2 className="text-md font-bold">Modes de transport</h2>

            <div className="mb-4">
              <label className="mb-1 block font-bold">Mode d'affichage</label>
              <select
                name="displayMode"
                onChange={handleChange}
                value={userProfile.displayMode ?? 'full-network'}
                className="w-full rounded border px-2 py-2"
              >
                <option value={'path' satisfies DisplayMode}>Trajet calcule</option>
                <option value={'selected-lines' satisfies DisplayMode}>Lignes selectionnees (completes)</option>
                <option value={'full-network' satisfies DisplayMode}>Reseau complet (metro + bus)</option>
              </select>
              <p className="mt-1 text-xs text-muted-foreground">
                En mode reseau complet, les filtres ligne par ligne sont ignores.
              </p>
            </div>

            {userProfile.displayMode !== 'full-network' && (
              <div className="mb-4">
                <label className="flex cursor-pointer items-center">
                  <input 
                    type="checkbox" 
                    name="showMetroLines" 
                    checked={userProfile.showMetroLines !== false}
                    onChange={handleChange} 
                    className="ml-1 mr-2 h-4.5 w-4.5 cursor-pointer"
                    />
                  <span className="font-bold">Afficher les lignes de métro</span>
                </label>
              </div>
            )}

            {userProfile.showMetroLines !== false && userProfile.displayMode !== 'full-network' && (
              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold">Lignes metro visibles</label>
                <select
                  multiple
                  size={Math.min(6, Math.max(3, metroLineOptions.length))}
                  value={userProfile.metroVisibleLines ?? metroLineOptions}
                  onChange={(e) => handleMultiSelectChange(e, onMetroVisibleLinesChange)}
                  className="w-full rounded border px-2 py-2"
                >
                  {metroLineOptions.map((line) => (
                    <option key={line} value={line}>{line}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Ctrl/Cmd + clic pour sélectionner plusieurs lignes.</p>
              </div>
            )}

            {userProfile.displayMode !== 'full-network' && (
              <div className="mb-4">
                <label className="flex cursor-pointer items-center">
                  <input 
                    type="checkbox" 
                    name="showBusLines" 
                    checked={userProfile.showBusLines || false}
                    onChange={handleChange}
                    className="ml-1 mr-2 h-4.5 w-4.5 cursor-pointer"
                  />
                  <span className="font-bold">Afficher les lignes de bus</span>
                </label>
              </div>
            )}

            {userProfile.displayMode === 'full-network' && (
              <p className="mb-4 text-xs text-muted-foreground">
                En reseau complet, metro et bus sont affiches en entier.
              </p>
            )}

            <div className="mb-4">
              <label className="flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  name="showStationLabels"
                  checked={userProfile.showStationLabels !== false}
                  onChange={handleChange}
                  className="ml-1 mr-2 h-4.5 w-4.5 cursor-pointer"
                />
                <span className="font-bold">Afficher les labels de stations</span>
              </label>
            </div>

            {userProfile.showBusLines && userProfile.displayMode !== 'full-network' && (
              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold">Lignes bus visibles</label>
                <select
                  multiple
                  size={Math.min(10, Math.max(4, busLineOptions.length))}
                  value={userProfile.busVisibleLines ?? busLineOptions}
                  onChange={(e) => handleMultiSelectChange(e, onBusVisibleLinesChange)}
                  className="w-full rounded border px-2 py-2"
                >
                  {busLineOptions.map((line) => (
                    <option key={line} value={line}>{line}</option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Ctrl/Cmd + clic pour sélectionner plusieurs lignes.</p>
              </div>
            )}
          </div>

          <div className="mb-4">
            <label className="mb-1 block font-bold">Mode itinéraire</label>
            <select name="pathfindingMode" onChange={handleChange} value={userProfile.pathfindingMode ?? 'metro'} className="w-full rounded border px-2 py-2">
              <option value="metro">🚇 Métro uniquement</option>
              <option value="bus">🚌 Bus uniquement</option>
              <option value="multimodal">🔀 Multimodal (Métro + Bus)</option>
            </select>
          </div>

          { userProfile.mapType === 'schematisee' ? (

            <div className="mb-4">
              <label className="mb-1 block font-bold">Géométrie</label>
              <select name="geometry" onChange={handleChange} value={userProfile.geometry} className="w-full rounded border px-2 py-2">
                <option value="octilineaire">Octilinéaire</option>
                <option value="concentrique">Concentrique</option>
                <option value="rectiligne">Rectiligne</option>
              </select>
            </div>
          ) : ( null )}

          <div className="mb-4">
              <label className="mb-1 block font-bold">Domicile</label>
              <input 
                  type="text" 
                  placeholder="🔍 Rechercher une station..." 
                  value={searchDomicile}
                  onChange={(e) => setSearchDomicile(e.target.value)}
                  className="mb-1 w-full rounded border px-2 py-2"
              />
              <select 
                  name="domicile" 
                  onChange={(e) => {
                      handleChange(e);
                      setSearchDomicile("");
                  }} 
                  value={userProfile.domicile} 
                  className="w-full rounded border px-2 py-2"
              >
                  {filteredStationsDomicile.map(station => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                  ))}
              </select>
          </div>

          <div className="mb-4">
              <label className="mb-1 block font-bold">Travail</label>
              <input 
                  type="text" 
                  placeholder="🔍 Rechercher une station..." 
                  value={searchTravail}
                  onChange={(e) => setSearchTravail(e.target.value)}
                  className="mb-1 w-full rounded border px-2 py-2"
              />
              <select 
                  name="travail" 
                  onChange={(e) => {
                      handleChange(e);
                      setSearchTravail("");
                  }} 
                  value={userProfile.travail} 
                  className="w-full rounded border px-2 py-2"
              >
                  {filteredStationsTravail.map(station => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                  ))}
              </select>
          </div>

          <SidebarSeparator className="my-4" />

          <div className="mb-4">
              <label className="mb-1 block font-bold">Mode couleur du tracé</label>
              <select name="colorMode" onChange={handleChange} value={userProfile.colorMode} className="w-full rounded border px-2 py-2">
                <option value="custom">Couleur personnalisée</option>
                <option value="original">Couleurs originales des lignes</option>
              </select>
          </div>

          {userProfile.colorMode === 'custom' && (
            <div className="mb-4">
                <label className="mb-1 block font-bold">Couleur personnalisée</label>
                <input type="color" name="lineColor" onChange={handleChange} value={userProfile.lineColor} className="h-10 w-full" />
            </div>
          )}

          <div>
            <label htmlFor="">Inactive color lignes</label>
            <select name="inactiveLineColor" id="" className="w-full rounded border px-2 py-2">
              <option value="#f9f9f9">#f9f9f9</option>
              <option value="#e0e0e0">#e0e0e0</option>
            </select>
          </div>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-5 pt-2">
          <div className="flex w-full flex-col gap-2">
            <select
              value={exportFormat}
              onChange={(e) => setExportFormat(e.target.value as 'png' | 'svg')}
              className="w-full rounded border px-2 py-2"
            >
              <option value="svg">SVG</option>
              <option value="png">PNG</option>
            </select>
            <Button onClick={() => handleDownload(exportFormat)} className="w-full">
              📸 Exporter la carte
            </Button>
          </div>
        </SidebarFooter>
      </UISidebar>
  );
}