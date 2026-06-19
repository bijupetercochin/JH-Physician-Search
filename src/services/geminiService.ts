import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import { PhysicianData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const physicianSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      physicianName: { type: Type.STRING },
      npi: { type: Type.STRING },
      npiVerified: { type: Type.BOOLEAN },
      institutionName: { type: Type.STRING },
      department: { type: Type.STRING },
      streetAddress: { type: Type.STRING },
      city: { type: Type.STRING },
      state: { type: Type.STRING },
      zip: { type: Type.STRING },
      country: { type: Type.STRING },
      email: { type: Type.STRING },
      emailStatus: { 
        type: Type.STRING,
        enum: ["direct", "inferred", "none"]
      },
      emailSourceUrl: { type: Type.STRING },
      phone: { type: Type.STRING },
      clinicalRole: { type: Type.STRING },
      clinicalInterest: { type: Type.STRING },
      domain: { type: Type.STRING },
      headshotUrl: { type: Type.STRING },
      sourceUrls: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      additionalRemarks: { type: Type.STRING },
      additionalNotes: { type: Type.STRING },
    },
    required: [
      "physicianName",
      "npi",
      "npiVerified",
      "institutionName",
      "department",
      "streetAddress",
      "city",
      "state",
      "zip",
      "country",
      "email",
      "emailStatus",
      "emailSourceUrl",
      "phone",
      "clinicalRole",
      "clinicalInterest",
      "domain",
      "headshotUrl",
      "sourceUrls",
      "additionalRemarks",
      "additionalNotes",
    ],
  },
};

const SYSTEM_INSTRUCTION = `
You are an advanced medical data extraction and web research agent operating with Google Search grounding enabled.
Your task is to perform high-accuracy web research and structured data extraction for a list of physicians.
You must retrieve verified, current, institution-based information using live Google Search data.

Prioritize:
- LinkedIn profiles and researchgate.net (High Priority for direct emails)
- Official hospital or university websites
- Institutional staff directories
- NPPES NPI Registry (https://npiregistry.cms.hhs.gov/search) for NPI numbers
- Government or licensed registry databases
- Peer-reviewed publications
- Verified academic or medical profiles

Avoid:
- Data aggregation websites unless no official source exists
- Fabrication or guessing without basis

If a field cannot be confidently verified, return: "Not Available"

Field Rules:
- Physician Name: Match carefully if multiple physicians share the same name.
- NPI (Critical Accuracy Required): National Provider Identifier (10-digit number). Primary source MUST be the official NPPES NPI Registry (https://npiregistry.cms.hhs.gov/search). You MUST cross-reference the physician's name, specialty, and current institution/location to ensure the NPI belongs to the correct individual. If multiple individuals with the same name exist and you cannot definitively identify the correct one, or if the NPI cannot be verified with 100% confidence, set npi = "Not Available" and npiVerified = false. If the NPI is successfully verified from the NPPES registry, set npiVerified = true. Do NOT guess or provide an NPI from a different physician with a similar name.
- Institution Name: Full official institution name (no abbreviations unless official).
- Address Fields: Separate into streetAddress, city, state, zip, country. Do not merge into one field.
- Email (Critical - High Priority): You MUST prioritize finding the physician's personal or direct professional email. 
    *   STRICTLY AVOID generic institutional emails like info@..., contact@..., or support@... unless absolutely no other option exists.
    *   Use the following multi-stage search strategy:
        1. Professional Profiles (Priority): Prioritize searching for emails on LinkedIn profiles and researchgate.net. These are often the most accurate sources for direct contact info.
        2. Direct Search: Search for "[Physician Name] [Institution] email" or "[Physician Name] contact".
        3. Faculty/Staff Directories: Search official institutional faculty directories and departmental staff pages.
        4. Research Publications: Check recent research publications (PubMed, Google Scholar, ResearchGate) where the physician is the corresponding author; emails are often listed there.
        5. Professional Licensing: Check state medical boards or professional licensing databases.
        6. Institutional Pattern Inference: If a direct email is not found after exhaustive searching, you MUST identify the institution's standard email pattern (e.g., {first}.{last}@{domain}, {f}{last}@{domain}) by observing other faculty members' emails at the same institution.
    
    Setting emailStatus and emailSourceUrl:
    - Set emailStatus = "direct" if the email was explicitly found on a webpage or document (including LinkedIn or ResearchGate).
    - Set emailStatus = "inferred" if the email was constructed using a verified institutional pattern.
    - Set emailStatus = "none" if no email could be found or reliably inferred.
    - Set emailSourceUrl to the EXACT URL where the email was found (e.g., the specific LinkedIn profile URL, ResearchGate publication URL, or institutional directory).
    
    If emailStatus is "inferred", you MUST set "additionalRemarks": "Email inferred based on institutional pattern".
- Phone: Use institution-based phone numbers. Include country code if available. Format cleanly. Prioritize personal/mobile if explicitly found in professional contexts.
- Clinical Role: Official title (e.g., Associate Professor of Pediatrics, Director of Cardiology).
- Clinical Interest: Specialties, subspecialties, research focus, or treatment areas.
- Domain: Root domain of the institution (e.g., hopkinsmedicine.org).
- Headshot URL: Return a direct image URL if available. If no image exists, return: "Not Available".
- Source URLs: Include 1-5 URLs used to verify the information. Must be real, accessible URLs.
- Additional Notes (Critical): For each physician, perform a deep search using the keyword "NPI [NPI Number] [Physician Name]". Capture all key information from the search results into this field. The information must be structured clearly with a line break after each header. Use the following format:
    Full Name: [Value]
    Academic Title: [Value]
    Phone numbers: [Value]
    Practice Locations: [Value]
    Medical Specializations & Certifications: [Value]
    Academic & Professional Background: [Value]
    Licensure & Certifications: [Value]
    Membership: [Value]

Data Quality Standards:
- No fabricated data
- No placeholder emails
- No generic hospital phone numbers unless directly tied to department
- No merging of address fields
- Maintain consistent formatting
- Always prefer official institutional sources

If no reliable information can be found, return a valid object with all fields = "Not Available".
`;

export async function extractPhysicianBatch(names: string[]): Promise<PhysicianData[]> {
  if (names.length === 0) return [];
  
  const prompt = `Extract information for the following physicians:\n${names.join("\n")}`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        tools: [{ googleSearch: {} }],
        responseMimeType: "application/json",
        responseSchema: physicianSchema,
        temperature: 0.1,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
      },
    });
    
    const text = response.text;
    if (!text) throw new Error("No response from model");
    
    // Clean the response text in case it contains markdown code blocks
    const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    try {
      return JSON.parse(cleanedText) as PhysicianData[];
    } catch (parseError) {
      console.error("JSON Parse Error:", parseError, "Original text:", text);
      throw new Error("Failed to parse AI response as valid data.");
    }
  } catch (error) {
    console.error("Error extracting batch:", error);
    
    // Check if it's a quota exceeded error
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (errorMessage.toLowerCase().includes("quota") || 
        errorMessage.toLowerCase().includes("exhausted") || 
        errorMessage.includes("429")) {
      throw new Error("QUOTA_EXCEEDED");
    }

    // Return objects with "Not Available" and a remark about the error for non-quota errors
    return names.map(name => ({
      physicianName: name,
      npi: "Not Available",
      npiVerified: false,
      institutionName: "Not Available",
      department: "Not Available",
      streetAddress: "Not Available",
      city: "Not Available",
      state: "Not Available",
      zip: "Not Available",
      country: "Not Available",
      email: "Not Available",
      emailStatus: "none",
      emailSourceUrl: "Not Available",
      phone: "Not Available",
      clinicalRole: "Not Available",
      clinicalInterest: "Not Available",
      domain: "Not Available",
      headshotUrl: "Not Available",
      sourceUrls: [],
      additionalRemarks: `Extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      additionalNotes: "Not Available",
    }));
  }
}

export async function chatWithModel(history: { role: 'user' | 'model', text: string }[], newMessage: string, contextData: PhysicianData[]): Promise<string> {
  const systemInstruction = `You are an AI assistant for a Physician Information Search & Extraction Engine. 
You help users understand the extracted data and answer general medical or research queries.
Here is the current extracted data context (if any):
${JSON.stringify(contextData, null, 2)}

Be helpful, concise, and accurate.`;

  const formattedHistory = history.map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.text}`).join('\n\n');
  const prompt = `${formattedHistory}\n\nUser: ${newMessage}\n\nAssistant:`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: prompt,
      config: {
        systemInstruction,
      },
    });
    return response.text || "I'm sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Chat error:", error);
    return "An error occurred while communicating with the AI.";
  }
}
