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
import { Textarea } from "./ui/textarea";
import StarRating from "./StarRating";

interface SurveyDialogProps {
    currentUserProfile: UserProfile;
}

interface SurveyFormData {
    question1: number;
    question2: number;
    question3: number;
    question4: number;
    question5: number;
    openFeedback: string;
}

export default function SurveyDialog({ currentUserProfile }: SurveyDialogProps) {
    const [surveyDialogOpen, setSurveyDialogOpen] = useState(false);
    const [formData, setFormData] = useState<SurveyFormData>({
        question1: 3,
        question2: 3,
        question3: 3,
        question4: 3,
        question5: 3,
        openFeedback: '',
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

    const handleSubmitSurvey = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setSubmitStatus('idle');

        try {
            const apiUrl = import.meta.env.VITE_API_URL || '/api';
            const response = await fetch(`${apiUrl}/survey`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    ...formData,
                    userProfile: {
                        profession: currentUserProfile.profession,
                        domicile: currentUserProfile.domicile,
                        travail: currentUserProfile.travail,
                        mapType: currentUserProfile.mapType,
                        geometry: currentUserProfile.geometry,
                        lineColor: currentUserProfile.lineColor,
                        colorMode: currentUserProfile.colorMode,
                        modeAffichage: currentUserProfile.modeAffichage,
                        basemap: currentUserProfile.basemap,
                        showBusLines: currentUserProfile.showBusLines,
                    },
                    mapConfig: {
                        basemap: currentUserProfile.basemap,
                        colorMode: currentUserProfile.colorMode,
                        lineColor: currentUserProfile.lineColor,
                        geometry: currentUserProfile.geometry,
                        mapType: currentUserProfile.mapType,
                    },
                }),
            });

            if (!response.ok) {
                throw new Error('Erreur lors de l\'envoi du questionnaire');
            }

            const result = await response.json();
            console.log('Survey submitted successfully:', result);
            
            setSubmitStatus('success');
            // Reset form
            setFormData({
                question1: 3,
                question2: 3,
                question3: 3,
                question4: 3,
                question5: 3,
                openFeedback: '',
            });
            
            // Close dialog after 2 seconds
            setTimeout(() => {
                setSurveyDialogOpen(false);
                setSubmitStatus('idle');
            }, 2000);
            
        } catch (error) {
            console.error('Error submitting survey:', error);
            setSubmitStatus('error');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={surveyDialogOpen} onOpenChange={setSurveyDialogOpen}>
            <DialogTrigger asChild className="bg-black text-white font-bold m-4">
                <Button>Répondre au questionnaire de satisfaction</Button>
            </DialogTrigger>

            <DialogContent className="">
                <form onSubmit={handleSubmitSurvey}>
                    <DialogHeader>
                        <DialogTitle>Questionnaire de satisfaction</DialogTitle>
                        <DialogDescription>
                            Aidez-nous à améliorer notre application en répondant à ce court questionnaire de satisfaction. Vos retours sont précieux pour nous permettre de mieux répondre à vos besoins et d'améliorer votre expérience utilisateur. Merci de prendre quelques minutes pour partager votre avis avec nous !
                        </DialogDescription>
                    </DialogHeader>
                    <div className=" -mx-4 max-h-[50vh] overflow-y-auto px-4">
                        <FieldGroup>
                            <Label className="font-stretch-200%">De 1 à 5 je me reconnais dans ces affirmations </Label>
                            <Label className="font-stretch-200%">(5/5 Je me reconnais totalement)</Label>
                            <Field>
                                <Label htmlFor="question-1">Vous comptez utiliser la carte pour vous déplacer</Label>
                                <StarRating
                                    value={formData.question1} 
                                    onChange={(val) => setFormData({...formData, question1: val})}
                                />
                            </Field>
                            <Field>
                                <Label htmlFor="question-2">Votre carte vous semble claire et agréable à utiliser</Label>
                                <StarRating 
                                    value={formData.question2} 
                                    onChange={(val) => setFormData({...formData, question2: val})}
                                />
                            </Field>
                            <Field>
                                <Label htmlFor="question-3">Le processus de création de la carte est intuitif et rapide</Label>
                                <StarRating 
                                    value={formData.question3} 
                                    onChange={(val) => setFormData({...formData, question3: val})}
                                />
                            </Field>
                            <Field>
                                <Label htmlFor="question-4">Les fonds de carte proposés et les styles de schématisation vous conviennent</Label>
                                <StarRating 
                                    value={formData.question4} 
                                    onChange={(val) => setFormData({...formData, question4: val})}
                                />
                            </Field>
                            <Field>
                                <Label htmlFor="question-5">Les couleurs possibles pour les lignes vous conviennent</Label>
                                <StarRating 
                                    value={formData.question5} 
                                    onChange={(val) => setFormData({...formData, question5: val})}
                                />
                            </Field>
                            <Field className="mb-4">
                                <Label htmlFor="openFeedback">Quels attributs esthétiques manquants auriez-vous voulu modifier ?</Label>
                                <Textarea 
                                    id="openFeedback" 
                                    name="openFeedback" 
                                    placeholder="Ecrivez votre retour ici..." 
                                    rows={4}
                                    value={formData.openFeedback}
                                    onChange={(e) => setFormData({...formData, openFeedback: e.target.value})}
                                    className="mb-4"
                                />
                            </Field>
                        </FieldGroup>
                    </div>
                    <DialogFooter>
                        {submitStatus === 'success' && (
                            <p className="text-green-600 text-sm">✓ Merci pour votre retour !</p>
                        )}
                        {submitStatus === 'error' && (
                            <p className="text-red-600 text-sm">✗ Erreur lors de l'envoi</p>
                        )}
                        <DialogClose asChild>
                            <Button variant="outline" type="button">Annuler</Button>
                        </DialogClose>
                        <Button type="submit" disabled={isSubmitting}>
                            {isSubmitting ? 'Envoi...' : 'Envoyer'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
