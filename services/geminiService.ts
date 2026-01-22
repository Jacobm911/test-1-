
import { GoogleGenAI, Type } from "@google/genai";
import { Metadata, AnalysisResult, CaseContext } from "../types";

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    formalDescription: {
      type: Type.STRING,
      description: "A formal 'Statement of Facts' representing the data found in the exhibit. It should be written as Ariane's official representation to USCIS, specifically pointing out how the data in this document rebuts their claims.",
    },
    formattedDate: {
      type: Type.STRING,
      description: "The definitive Record Date found in content or metadata.",
    },
    readableLocation: {
      type: Type.STRING,
      description: "Specific City and State/Country mentioned in the record.",
    },
    architectNote: {
      type: Type.STRING,
      description: "Legal architect note: Detailed explanation of how this specific data point satisfies the 'Commingling of Assets' or 'Joint Residence' requirements under 8 CFR 204.2.",
    },
  },
  required: ["formalDescription", "formattedDate", "readableLocation", "architectNote"],
};

export const analyzeEvidence = async (file: File, metadata: Metadata, context: CaseContext): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const isPdf = file.type === 'application/pdf';
  
  const base64Data = await new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.readAsDataURL(file);
  });

  const parts: any[] = [
    { text: `You are a high-level Immigration Legal Strategist preparing a complex I-130 Rebuttal for Ariane Renee Adamic. 
    
    MISSION: You are analyzing a ${isPdf ? 'PDF Document (likely a legal/financial record)' : 'Photographic Evidence'}. 
    
    GOAL: Represent the data in this file as a formal "Statement of Facts" for a USCIS Officer. 
    
    SPECIFIC INSTRUCTIONS FOR DATA REPRESENTATION:
    1. EXTRACT DATA: Look specifically for joint names (${context.petitionerName} and ${context.beneficiaryName}), shared addresses, account numbers, or signature dates.
    2. REBUTTAL FOCUS: USCIS has issued a NOID with these challenges: "${context.noidSummary || 'General Bona Fides Challenge'}". 
    3. STRATEGIC NARRATIVE: Instead of just describing the file, explain WHAT the data proves. 
       - If it's a PDF bank statement: "This statement reflects our active joint checking account for the month of [Date], showing daily shared expenses at [Location] which directly supports our claim of a shared marital life."
       - If it's a PDF lease: "The attached lease agreement explicitly lists both our names as co-tenants for the [Address] property, establishing our joint residence since [Date]."
    4. ACCURACY: If the file name or metadata conflicts with the text inside the PDF, prioritize the text inside the document.
    5. TONE: Highly professional, evidentiary-focused, and conclusive.

    EXHIBIT CONTEXT:
    - Original Filename: ${file.name}
    - Metadata Creation Date: ${metadata.creationDate || metadata.date}
    - GPS Context: ${metadata.gps || 'N/A'}
    - Marriage Date: ${context.marriageDate}` }
  ];

  parts.push({
    inlineData: {
      mimeType: file.type,
      data: base64Data,
    },
  });

  const response = await ai.models.generateContent({
    model: 'gemini-3-pro-preview',
    contents: { parts },
    config: {
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.1, // Lower temperature for more accurate data extraction
    },
  });

  const text = response.text;
  if (!text) throw new Error("Evidentiary analysis failed.");
  
  return JSON.parse(text) as AnalysisResult;
};
