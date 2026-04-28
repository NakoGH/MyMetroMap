export interface SurveySubmission {
  question1: number; // 1-5
  question2: number; // 1-5
  question3: number; // 1-5
  question4: number; // 1-5
  question5: number; // 1-5
  openFeedback: string;
  userProfile: {
    profession?: string;
    domicile?: string;
    travail?: string;
    mapType?: string;
    geometry?: string;
    lineColor?: string;
    colorMode?: string;
    modeAffichage?: string;
    basemap?: string;
    showBusLines?: boolean;
    customBackgroundUrl?: string;
    customBackgroundOpacity?: number;
    customBackgroundScale?: number;
    customBackgroundOffsetX?: number;
    customBackgroundOffsetY?: number;
    customBackgroundLocked?: boolean;
  };
  mapConfig: {
    basemap?: string;
    colorMode?: string;
    lineColor?: string;
    geometry?: string;
    mapType?: string;
    customBackgroundUrl?: string;
  };
}

export interface SurveyResponse {
  id: number;
  createdAt: Date;
  question1: number;
  question2: number;
  question3: number;
  question4: number;
  question5: number;
  openFeedback: string;
  userProfile: any;
  mapConfig: any;
}
