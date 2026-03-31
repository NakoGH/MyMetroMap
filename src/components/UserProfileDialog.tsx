import { useState } from "react";
import type { UserProfile } from "../types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog";
import { personas, type PersonaId } from "../data/personas";

interface UserProfileDialogProps {
    onChangeProfile: (profile: UserProfile) => void;
}

export default function UserProfileDialog({ onChangeProfile }: UserProfileDialogProps) {
    const [openDialog, setOpenDialog] = useState(false);

    const handleChangerUser = (profileNumber: PersonaId) => {
        const selectedProfile = personas[profileNumber];
        onChangeProfile(selectedProfile);
        setOpenDialog(false);
    };

    const getProfileDescription = (profileNumber: PersonaId) => {
        const profile = personas[profileNumber];

        const activeModes: string[] = [];
        if (profile.showMetroLines !== false) activeModes.push("metro");
        if (profile.showBusLines === true) activeModes.push("bus");

        const displayModes = activeModes.length > 0 ? activeModes.join(" + ") : "aucun";
        const pathMode = profile.pathfindingMode ?? "metro";

        return `${profile.profession} - ${profile.domicile} vers ${profile.travail}
    Affichage: ${displayModes}
    Itineraire: ${pathMode}`;
    };

    return (
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger asChild className="mt-4">
                <Button className="bg-black text-white font-bold">Exemple de Profil utilisateur</Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-h-[85vh] max-w-5xl overflow-y-auto">
                <DialogHeader className="text-2xl">
                    Exemples de profils utilisateurs
                </DialogHeader>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2">
                        <div className="flex min-w-0 flex-col gap-3 rounded bg-gray-100 p-4">
                        <h3 className="font-bold">Profil 1 - Étudiant</h3>
                            <p className="text-sm text-gray-700 wrap-break-word whitespace-pre-line">{getProfileDescription(1)}</p>
                            <Button className="mt-auto w-full" onClick={() => handleChangerUser(1)}>Choisir ce profil</Button>
                    </div>
                        <div className="flex min-w-0 flex-col gap-3 rounded bg-gray-100 p-4">
                        <h3 className="font-bold">Profil 2 - Étudiant</h3>
                            <p className="text-sm text-gray-700 wrap-break-word whitespace-pre-line">{getProfileDescription(2)}</p>
                            <Button className="mt-auto w-full" onClick={() => handleChangerUser(2)}>Choisir ce profil</Button>
                    </div>
                        <div className="flex min-w-0 flex-col gap-3 rounded bg-gray-100 p-4">
                        <h3 className="font-bold">Profil 3 - Travailleur</h3>
                            <p className="text-sm text-gray-700 wrap-break-word whitespace-pre-line">{getProfileDescription(3)}</p>
                            <Button className="mt-auto w-full" onClick={() => handleChangerUser(3)}>Choisir ce profil</Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
