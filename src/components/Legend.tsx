import type { UserProfile } from "../types";

interface LegendProps {
    userProfile: UserProfile;
    hasPath: boolean;
}

const Legend: React.FC<LegendProps> = ({ userProfile, hasPath }) => {
    const metroVisible = userProfile.showMetroLines !== false;
    const busVisible = userProfile.showBusLines === true;
    const activeColor = userProfile.colorMode === "custom" ? userProfile.lineColor : "#111827";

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
                    <span>Station du trajet</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="inline-block h-3 w-3 rounded-full bg-black" />
                    <span>Domicile / Travail</span>
                </div>
            </div>

            <div className="mt-3 border-t pt-3 text-[11px] text-gray-600">
                <p>Lignes visibles:</p>
                <p>{metroVisible ? "- Metro" : ""}</p>
                <p>{busVisible ? "- Bus" : ""}</p>
                <p>{hasPath ? "Trajet calcule" : "Selectionnez un trajet"}</p>
            </div>
        </aside>
    );
};

export default Legend;