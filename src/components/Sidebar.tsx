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
  onCustomBackgroundUpload: (file: File) => Promise<void>;
  onBackgroundTransformChange: (patch: Partial<Pick<UserProfile, 'customBackgroundOpacity' | 'customBackgroundScale' | 'customBackgroundOffsetX' | 'customBackgroundOffsetY' | 'customBackgroundLocked'>>) => void;
  onCustomBackgroundReset: () => void;
}

export default function Sidebar({
  userProfile,
  handleChange,
  handleDownload,
  metroLineOptions,
  busLineOptions,
  onMetroVisibleLinesChange,
  onBusVisibleLinesChange,
  onCustomBackgroundUpload,
  onBackgroundTransformChange,
  onCustomBackgroundReset,
}: SidebarProps) {
    const [searchDomicile, setSearchDomicile] = useState("");
    const [searchTravail, setSearchTravail] = useState("");
  const [backgroundUploadError, setBackgroundUploadError] = useState<string | null>(null);
  const [isUploadingBackground, setIsUploadingBackground] = useState(false);
  const [exportFormat, setExportFormat] = useState<'png' | 'svg'>('svg');

    const nudgeBackground = (deltaX: number, deltaY: number) => {
      if (userProfile.customBackgroundLocked) return;

      onBackgroundTransformChange({
        customBackgroundOffsetX: (userProfile.customBackgroundOffsetX ?? 0) + deltaX,
        customBackgroundOffsetY: (userProfile.customBackgroundOffsetY ?? 0) + deltaY,
      });
    };

    const handleBackgroundFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      setBackgroundUploadError(null);
      setIsUploadingBackground(true);
      try {
        await onCustomBackgroundUpload(file);
      } catch (error) {
        setBackgroundUploadError(error instanceof Error ? error.message : "Erreur d'upload du fond");
      } finally {
        setIsUploadingBackground(false);
        e.target.value = '';
      }
    };

    const toggleLineSelection = (
      line: string,
      selectedLines: string[],
      allOptions: string[],
      onChange: (lines: string[]) => void,
    ) => {
      const next = selectedLines.includes(line)
        ? selectedLines.filter((item) => item !== line)
        : [...selectedLines, line];

      // Keep the order stable to avoid visual jumps between renders.
      onChange(allOptions.filter((option) => next.includes(option)));
    };

    const setAllLinesSelection = (
      shouldSelectAll: boolean,
      allOptions: string[],
      onChange: (lines: string[]) => void,
    ) => {
      onChange(shouldSelectAll ? allOptions : []);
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

    const currentDomicileStation = activeStations.find((station) => station.id === userProfile.domicile);
    const currentTravailStation = activeStations.find((station) => station.id === userProfile.travail);

    const domicileOptions = filteredStationsDomicile.some((station) => station.id === userProfile.domicile)
      ? filteredStationsDomicile
      : currentDomicileStation
        ? [currentDomicileStation, ...filteredStationsDomicile]
        : filteredStationsDomicile;

    const travailOptions = filteredStationsTravail.some((station) => station.id === userProfile.travail)
      ? filteredStationsTravail
      : currentTravailStation
        ? [currentTravailStation, ...filteredStationsTravail]
        : filteredStationsTravail;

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

          {userProfile.mapType === 'schematisee' && (
            <details
              className="mb-4 rounded border"
              open={Boolean(userProfile.customBackgroundUrl || isUploadingBackground || backgroundUploadError)}
            >
              <summary className="cursor-pointer select-none px-3 py-2 font-bold">Fond personnalisé</summary>
              <div className="space-y-2 border-t p-3">
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleBackgroundFileChange}
                  className="w-full text-sm"
                />
                {isUploadingBackground && (
                  <p className="mt-1 text-xs text-muted-foreground">Upload en cours...</p>
                )}
                {backgroundUploadError && (
                  <p className="mt-1 text-xs text-red-600">{backgroundUploadError}</p>
                )}

                {userProfile.customBackgroundUrl && (
                  <div className="mt-3 space-y-2">
                  <label className="flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      checked={userProfile.customBackgroundLocked === true}
                      onChange={(e) => onBackgroundTransformChange({ customBackgroundLocked: e.target.checked })}
                      className="ml-1 mr-2 h-4.5 w-4.5 cursor-pointer"
                    />
                    <span className="text-sm font-semibold">Fixer la position</span>
                  </label>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Zoom du fond ({(userProfile.customBackgroundScale ?? 1).toFixed(2)}x)</label>
                    <input
                      type="range"
                      min={0.5}
                      max={2}
                      step={0.05}
                      value={userProfile.customBackgroundScale ?? 1}
                      onChange={(e) => onBackgroundTransformChange({ customBackgroundScale: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold">Opacité ({Math.round((userProfile.customBackgroundOpacity ?? 1) * 100)}%)</label>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={userProfile.customBackgroundOpacity ?? 1}
                      onChange={(e) => onBackgroundTransformChange({ customBackgroundOpacity: Number(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Déplacement par flèches (pas de 10px).</p>
                    <div className="grid grid-cols-3 gap-1">
                      <div />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => nudgeBackground(0, -10)}
                        disabled={userProfile.customBackgroundLocked === true}
                        aria-label="Déplacer vers le haut"
                      >
                        ↑
                      </Button>
                      <div />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => nudgeBackground(-10, 0)}
                        disabled={userProfile.customBackgroundLocked === true}
                        aria-label="Déplacer vers la gauche"
                      >
                        ←
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          onBackgroundTransformChange({
                            customBackgroundOffsetX: 0,
                            customBackgroundOffsetY: 0,
                          })
                        }
                      >
                        Centre
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => nudgeBackground(10, 0)}
                        disabled={userProfile.customBackgroundLocked === true}
                        aria-label="Déplacer vers la droite"
                      >
                        →
                      </Button>
                      <div />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => nudgeBackground(0, 10)}
                        disabled={userProfile.customBackgroundLocked === true}
                        aria-label="Déplacer vers le bas"
                      >
                        ↓
                      </Button>
                      <div />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Position actuelle: X {Math.round(userProfile.customBackgroundOffsetX ?? 0)}, Y {Math.round(userProfile.customBackgroundOffsetY ?? 0)}
                  </p>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        onBackgroundTransformChange({
                          customBackgroundOffsetX: 0,
                          customBackgroundOffsetY: 0,
                          customBackgroundScale: 1,
                          customBackgroundLocked: false,
                        })
                      }
                    >
                      Réinitialiser position
                    </Button>
                    <Button type="button" variant="destructive" className="w-full" onClick={onCustomBackgroundReset}>
                      Supprimer le fond
                    </Button>
                  </div>
                  </div>
                )}
              </div>
            </details>
          )}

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
                {domicileOptions.map(station => (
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
                    {travailOptions.map(station => (
                      <option key={station.id} value={station.id}>{station.name}</option>
                  ))}
              </select>
          </div>

          <div className="mb-4">
            <label className="mb-1 block font-bold">Mode itinéraire</label>
            <select name="pathfindingMode" onChange={handleChange} value={userProfile.pathfindingMode ?? 'metro'} className="w-full rounded border px-2 py-2">
              <option value="metro">🚇 Métro uniquement</option>
              <option value="bus">🚌 Bus uniquement</option>
              <option value="multimodal">🔀 Multimodal (Métro + Bus)</option>
            </select>
          </div>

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
                <details className="w-full rounded border">
                  <summary className="cursor-pointer select-none px-2 py-2 text-sm">
                    Choisir les lignes ({(userProfile.metroVisibleLines ?? metroLineOptions).length}/{metroLineOptions.length})
                  </summary>
                  <div className="max-h-48 space-y-1 overflow-auto border-t px-2 py-2">
                    <label className="mb-2 flex cursor-pointer items-center gap-2 border-b pb-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={(userProfile.metroVisibleLines ?? metroLineOptions).length === metroLineOptions.length}
                        onChange={(e) =>
                          setAllLinesSelection(
                            e.target.checked,
                            metroLineOptions,
                            onMetroVisibleLinesChange,
                          )
                        }
                      />
                      <span>Tout sélectionner</span>
                    </label>
                    {metroLineOptions.map((line) => {
                      const selectedMetroLines = userProfile.metroVisibleLines ?? metroLineOptions;
                      const checked = selectedMetroLines.includes(line);
                      return (
                        <label key={line} className="flex cursor-pointer items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleLineSelection(
                                line,
                                selectedMetroLines,
                                metroLineOptions,
                                onMetroVisibleLinesChange,
                              )
                            }
                          />
                          <span>{line}</span>
                        </label>
                      );
                    })}
                  </div>
                </details>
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

            {userProfile.showBusLines && userProfile.displayMode !== 'full-network' && (
              <div className="mb-4">
                <label className="mb-1 block text-sm font-semibold">Lignes bus visibles</label>
                <details className="w-full rounded border">
                  <summary className="cursor-pointer select-none px-2 py-2 text-sm">
                    Choisir les lignes ({(userProfile.busVisibleLines ?? busLineOptions).length}/{busLineOptions.length})
                  </summary>
                  <div className="max-h-56 space-y-1 overflow-auto border-t px-2 py-2">
                    <label className="mb-2 flex cursor-pointer items-center gap-2 border-b pb-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        checked={(userProfile.busVisibleLines ?? busLineOptions).length === busLineOptions.length}
                        onChange={(e) =>
                          setAllLinesSelection(
                            e.target.checked,
                            busLineOptions,
                            onBusVisibleLinesChange,
                          )
                        }
                      />
                      <span>Tout sélectionner</span>
                    </label>
                    {busLineOptions.map((line) => {
                      const selectedBusLines = userProfile.busVisibleLines ?? busLineOptions;
                      const checked = selectedBusLines.includes(line);
                      return (
                        <label key={line} className="flex cursor-pointer items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              toggleLineSelection(
                                line,
                                selectedBusLines,
                                busLineOptions,
                                onBusVisibleLinesChange,
                              )
                            }
                          />
                          <span>{line}</span>
                        </label>
                      );
                    })}
                  </div>
                </details>
              </div>
            )}
          </div>

          { userProfile.mapType === 'schematisee' ? (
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
          ) : null }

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