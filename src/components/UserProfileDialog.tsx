import { useState } from "react";
import type { UserProfile } from "../types";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog"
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

    return (
        <Dialog open={openDialog} onOpenChange={setOpenDialog}>
            <DialogTrigger>
                <Button className="bg-black text-white font-bold">Exemple de Profil utilisateur</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    Exemples de profils utilisateurs
                </DialogHeader>
                <div className="flex flex-row gap-4">
                    <div className="p-4 rounded bg-gray-100">
                        <h3 className="font-bold">Profil 1 - Étudiant</h3>
                        <Button onClick={() => handleChangerUser(1)}>Profil 1</Button>
                    </div>
                    <div className="p-4 rounded bg-gray-100">
                        <h3 className="font-bold">Profil 2 - Étudiant</h3>
                        <Button onClick={() => handleChangerUser(2)}>Profil 2</Button>
                    </div>
                    <div className="p-4 rounded bg-gray-100">
                        <h3 className="font-bold">Profil 3 - Étudiant</h3>
                        <Button onClick={() => handleChangerUser(3)}>Profil 3</Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
