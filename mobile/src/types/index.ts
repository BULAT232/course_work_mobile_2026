export interface User {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  full_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export interface AdditionalFactors {
  coagulopathy: boolean;
  anticoagulants: boolean;
  hypothermia: boolean;
  reoperation: boolean;
}

export interface BloodLossParameters {
  weight: number;
  height: number;
  gender: 'male' | 'female';
  hematocrit_initial: number;
  hematocrit_final: number;
  surgery_type: string;
  surgery_duration: number;
  additional_factors: AdditionalFactors;
}

export interface Calculation {
  id: string;
  user_id: string;
  parameters: BloodLossParameters;
  estimated_blood_loss: number;
  blood_loss_percentage: number;
  blood_loss_class: 'class_1' | 'class_2' | 'class_3' | 'class_4';
  risk_level: 'minimal' | 'moderate' | 'significant' | 'massive';
  interpretation: string;
  created_at: string;
}

export interface Statistics {
  total_calculations: number;
  average_blood_loss: number;
  risk_distribution: {
    minimal: number;
    moderate: number;
    significant: number;
    massive: number;
  };
  recent_blood_losses: number[];
  recent_dates: string[];
}

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
};

export type MainTabParamList = {
  Calculator: undefined;
  History: undefined;
  Statistics: undefined;
  Profile: undefined;
};
