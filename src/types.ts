export interface PhysicianData {
  physicianName: string;
  npi: string;
  npiVerified: boolean;
  institutionName: string;
  department: string;
  streetAddress: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  email: string;
  emailStatus: 'direct' | 'inferred' | 'none';
  emailSourceUrl: string;
  phone: string;
  clinicalRole: string;
  clinicalInterest: string;
  domain: string;
  headshotUrl: string;
  sourceUrls: string[];
  additionalRemarks: string;
  additionalNotes: string;
}

export interface ExtractionResult {
  data?: PhysicianData[];
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}
