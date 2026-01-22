
export type EvidenceType = 'image' | 'pdf';

export interface Metadata {
  date?: string;
  creationDate?: string;
  gps?: string;
  fileName: string;
  fileSize: string;
  rawExif?: any;
}

export interface CaseContext {
  petitionerName: string;
  beneficiaryName: string;
  marriageDate: string;
  caseNote: string;
  noidSummary?: string; // New field for Ariane to describe the NOID challenges
}

export interface AnalysisResult {
  formalDescription: string;
  formattedDate: string;
  readableLocation: string;
  architectNote: string;
}

export interface EvidenceItem {
  id: string;
  file: File;
  previewUrl: string;
  metadata: Metadata;
  status: 'idle' | 'processing' | 'completed' | 'error';
  analysis?: AnalysisResult;
  error?: string;
}
