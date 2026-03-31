import type { UserProfile } from "../types";
import SurveyDialog from "./SurveyDialog";
import UserProfileDialog from "./UserProfileDialog";

interface HeaderProps {
    handleChangeUserProfil: (profile: UserProfile) => void;
    currentUserProfile: UserProfile;
}

export default function Header({ handleChangeUserProfil, currentUserProfile }: HeaderProps) {
    return (
        <header className="sticky top-0 z-50 flex items-center justify-between bg-[#3a3f4b] px-5 py-1.5 text-white">
            <h1 className="text-3xl font-semibold">My Metro Map</h1>
            <div className="flex justify-center">
                <div className="">
                    <SurveyDialog currentUserProfile={currentUserProfile} />
                </div>
                <div className="justify-center">
                    <UserProfileDialog onChangeProfile={handleChangeUserProfil} />
                </div>
            </div>
        </header>
    );
}