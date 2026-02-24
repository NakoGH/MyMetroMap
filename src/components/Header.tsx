import { useState } from "react";
import type { UserProfile } from "../types";
import { Button } from "./ui/button";
import { Field, FieldGroup } from "@/components/ui/field"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import {Textarea} from "./ui/textarea";
import RatingSlider from "./RatingSlider";

interface HeaderProps {
    handleChangeUserProfil: (profile: UserProfile) => void;
}

export default function Header({ handleChangeUserProfil }: HeaderProps) {

    const [openDialog, setOpenDialog] = useState(false);

    const handleChangerUser = (profileNumber: number) => {
        const persona1 : UserProfile = {
            profession: 'etudiant',
            domicile: 'valmy',
            travail: 'vieux_lyon',
            mapType: 'schematisee',
            geometry: 'octilineaire',
            lineColor: '#e60042',
            colorMode: 'custom',
            modeAffichage: 'mobile',
            basemap: 'cartodb-light'
        };
        const persona2 : UserProfile = {
            profession: 'etudiant',
            domicile: 'parilly',
            travail: 'vieux_lyon',
            mapType: 'geographique',
            geometry: 'octilineaire',
            lineColor: '#e60042',
            colorMode: 'custom',
            modeAffichage: 'mobile',
            basemap: 'cartodb-light'
        };
        
        let selectedProfile: UserProfile;
        switch (profileNumber) {
            case 1: selectedProfile = persona1; break;
            case 2: selectedProfile = persona2; break;
            default: selectedProfile = persona1;
        }
        handleChangeUserProfil(selectedProfile);
        setOpenDialog(false);
    };
    

    return (
    <header style={{ padding: '10px 20px', fontFamily: 'Arial, sans-serif', backgroundColor: '#282c34', color: 'white', borderRadius: '10px', boxShadow: '0 2px 5px rgba(0,0,0,0.1)', justifyContent: 'space-between', display: 'flex', alignItems: 'center', margin: '20px' }}>
        <h1 className="text-4xl">My Metro Map</h1>
        <div className="flex">
            <div className="m-3">
                <Dialog>
                    <form>
                        <DialogTrigger asChild className="bg-black text-white font-bold m-4">
                            <Button>Répondre au questionnaire de satisfaction</Button>
                        </DialogTrigger>

                        <DialogContent className="">
                            <DialogHeader>
                                <DialogTitle>Questionnaire de satisfaction</DialogTitle>
                                <DialogDescription>
                                    Aidez-nous à améliorer notre application en répondant à ce court questionnaire de satisfaction. Vos retours sont précieux pour nous permettre de mieux répondre à vos besoins et d'améliorer votre expérience utilisateur. Merci de prendre quelques minutes pour partager votre avis avec nous !
                                </DialogDescription>
                            </DialogHeader>
                            <div className=" -mx-4 max-h-[50vh] overflow-y-auto px-4">
                                <FieldGroup>
                                    <Label className="font-stretch-200%">De 1 à 5 je me reonnais dans ces affirmations</Label>
                                    <Field>
                                        <Label htmlFor="name-1">Vous comptez utiliser la carte pour vous déplacer</Label>
                                        <RatingSlider />
                                    </Field>
                                    <Field>
                                        <Label htmlFor="name-1">Votre carte vous semble claire et agréable à utiliser</Label>
                                        <RatingSlider />
                                    </Field>
                                    <Field>
                                        <Label htmlFor="name-1">Le processus de création de la carte est intuitif et rapide</Label>
                                        <RatingSlider />
                                    </Field>
                                    <Field>
                                        <Label htmlFor="name-1">Les fonds de carte proposés et les styles de schématisation vous conviennent</Label>
                                        <RatingSlider />
                                    </Field>
                                    <Field>
                                        <Label htmlFor="name-1">Les couleurs possibles pour les lignes vous conviennent</Label>
                                        <RatingSlider />
                                    </Field>
                                    <Field>
                                        <Label htmlFor="username-1">Quels attributs esthétiques manquants auriez-vous voulu modifier ?</Label>
                                        <Textarea id="1" name="ques-libre" placeholder="Ecrivez qqc" rows={4} />
                                    </Field>
                                </FieldGroup>
                            </div>
                            <DialogFooter>
                                <DialogClose asChild>
                                    <Button variant="outline">Cancel</Button>
                                </DialogClose>
                                    <Button type="submit">Save changes</Button>
                            </DialogFooter>
                        </DialogContent>
                    </form>
                </Dialog>
            </div>
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogTrigger >
                    <Button className="bg-black text-white font-bold">Exemple de Profil utilisateur</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        Exemples de profils utilisateurs
                    </DialogHeader>
                    <div className="flex flex-row gap-4">
                        <div className="p-4 rounded bg-gray-100">
                            <h3 className="font-bold">Profil 1 - Étudiant</h3>
                            <Button onClick={() => handleChangerUser(1)}>Profil 1 </Button>
                        </div>
                        <div className="p-4 rounded bg-gray-100">
                            <h3 className="font-bold">Profil 2 - Étudiant</h3>
                            <Button onClick={() => handleChangerUser(2)}>Profil 2 </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    </header>
  );
}