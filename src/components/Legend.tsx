import type { DisplayMode, UserProfile } from "../types";

interface LegendProps {
    userProfile: UserProfile;
    hasPath: boolean;
    displayMode: DisplayMode;
}

const Legend: React.FC<LegendProps> = ({ userProfile, hasPath, displayMode }) => {
    const isFullNetworkMode = displayMode === 'full-network';
    const metroVisible = isFullNetworkMode ? true : userProfile.showMetroLines !== false;
    const busVisible = isFullNetworkMode ? true : userProfile.showBusLines === true;
    const activeColor = userProfile.colorMode === "custom" ? userProfile.lineColor : "#111827";

    const modeLabel =
        displayMode === 'path'
            ? 'Mode: trajet'
            : displayMode === 'selected-lines'
              ? 'Mode: lignes selectionnees'
              : 'Mode: reseau complet';

    const statusLabel =
        displayMode === 'path'
            ? (hasPath ? 'Trajet calcule' : 'Selectionnez un trajet')
            : displayMode === 'selected-lines'
              ? 'Affichage des lignes choisies'
              : 'Affichage de tout le reseau';

    return (
        <aside className="absolute right-7 bottom-10 z-1200 w-64 rounded-xl border bg-white/95 p-4 text-xs shadow-lg backdrop-blur">
            <div className="space-y-2">
                <div className="flex items-center gap-2">
                    <span className="inline-block h-1.5 w-10 rounded" style={{ backgroundColor: activeColor }} />
                    <span>Troncon actif</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="inline-block h-1.5 w-10 rounded bg-gray-300" />
                    <span>Troncon inactif</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 rounded-full border border-black bg-white" />
                    <span>{displayMode === 'path' ? 'Station du trajet' : 'Stations affichees'}</span>
                </div>
                {displayMode === 'path' && (
                    <div className="flex items-center gap-2">
                        <span className="inline-block h-3 w-3 rounded-full bg-black" />
                        <span>Domicile / Travail</span>
                    </div>
                )}
            </div>

            <div className="mt-3 border-t pt-3 text-[11px] text-gray-600">
                <p>{modeLabel}</p>
                <p>Lignes visibles:</p>
                <p>{metroVisible ? "- Metro" : ""}</p>
                <p>{busVisible ? "- Bus" : ""}</p>
                <p>{statusLabel}</p>
            </div>
        </aside>
    );
};

export default Legend;