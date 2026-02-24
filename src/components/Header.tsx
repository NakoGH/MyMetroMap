import type { UserProfile } from "../types";
import SurveyDialog from "./SurveyDialog";
import UserProfileDialog from "./UserProfileDialog";

interface HeaderProps {
    handleChangeUserProfil: (profile: UserProfile) => void;
    currentUserProfile: UserProfile;
}

export default function Header({ handleChangeUserProfil, currentUserProfile }: HeaderProps) {
    return (
        <header style={{ 
            padding: '10px 20px', 
            fontFamily: 'Arial, sans-serif', 
            backgroundColor: '#282c34', 
            color: 'white', 
            borderRadius: '10px', 
            boxShadow: '0 2px 5px rgba(0,0,0,0.1)', 
            justifyContent: 'space-between', 
            display: 'flex', 
            alignItems: 'center', 
            margin: '20px' 
        }}>
            <h1 className="text-4xl">My Metro Map</h1>
            <div className="flex">
                <div className="m-3">
                    <SurveyDialog currentUserProfile={currentUserProfile} />
                </div>
                <UserProfileDialog onChangeProfile={handleChangeUserProfil} />
            </div>
        </header>
    );
}