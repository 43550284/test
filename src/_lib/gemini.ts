import { GoogleGenerativeAI, GenerativeModel } from "@google/generative-ai";

/**
 * Structured address components extracted from raw text.
 */
export interface ParsedAddress {
  city: string;
  ward: string;
  oaza_cho: string;
  chome: string;
  prc_num1: string;
  prc_num2: string; // "7"
  prc_num3: string; // "2"
  rest: string; // Remaining address parts like "2-3" if any
  bldg_name: string; // Standardized building name (e.g., "葵マンション")
  bldg_wing: string; // Wing information (e.g., "A棟", "南棟")
  bldg_room: string; // Room number (e.g., "101", "1E", "505号室")
  bldg_katakana: string; // Full-width Katakana for the whole building part
}

/**
 * Result mapped with original input index to maintain order.
 */
export interface BulkParseResult {
  index: number;
  parsed: ParsedAddress;
}

/**
 * Handles communication with Gemini API to parse raw address strings into structured JSON.
 */
export class AddressParser {
  private model: GenerativeModel;

  constructor(apiKey: string) {
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing in environment variables.");
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    this.model = genAI.getGenerativeModel({
      model: "gemini-3-flash-preview",
      generationConfig: { responseMimeType: "application/json" },
    });
  }

  /**
   * Parses address and building name in a single AI query.
   */
  public async parse(addr: string, bldg: string): Promise<ParsedAddress> {
    const prompt = `
      Analyze the following Japanese address and building information. 
      Return a JSON object with these fields:

      - city: City name. Infer from context if possible (e.g., "中区金山" is likely in "名古屋市").
      - ward: Ward name.
      - oaza_cho: Town/District name.
      - chome: Chome in Kanji (e.g., "一丁目").
      - prc_num1: The block number (e.g., for "7-2", this is "7").
      - prc_num2: The house number (e.g., for "7-2", this is "2").
      - prc_num3: Any third level number if exists.
      - rest: Any extra text in address.
      - bldg_name: Building name (natural form).
      - bldg_wing: Wing identifier (e.g., "A"). No units.
      - bldg_room: Room identifier (e.g., "503"). No units.
      - bldg_katakana: Katakana for the building part.

      Input Address: "${addr}"
      Input Building: "${bldg}"
    `;

    const result = await this.model.generateContent(prompt);
    return JSON.parse(result.response.text()) as ParsedAddress;
  }

  /**
   * Generates 10 "dirty" address samples for testing.
   */
  public async generateTestCases(): Promise<{ addr: string; bldg: string }[]> {
    const prompt = `
      Create 10 realistic but slightly "dirty" Japanese address strings located in Nagoya-shi Naka-ku or Minato-ku.
      Include these human-like inconsistencies:
      - Omit "愛知県" in some cases.
      - Mix full-width (１) and half-width (1) numbers.
      - Use different house number separators: "1-2-3", "1番地2", "1ー2".
      - Messy building names: "ｱｵｲﾏﾝｼｮﾝ" (half-width kana), "葵マンション101" (combined name and room).
      - Variation in room numbers: "505号室", "A棟302", "1-E".
      Return as a JSON array of objects with 'addr' and 'bldg' keys.
    `;
    const result = await this.model.generateContent(prompt);
    console.log(result.response.text());
    return JSON.parse(result.response.text());
  }

  /**
   * Parses multiple addresses in a single API call.
   */
  public async parseBulk(
    inputs: { addr: string; bldg: string }[],
  ): Promise<BulkParseResult[]> {
    const prompt = `
      Parse the following list of Japanese addresses and buildings into structured JSON.
      Inputs: ${JSON.stringify(inputs)}

      For each item, you must return an object with EXACTLY two keys:
      1. "index": The number matching the input array index.
      2. "parsed": An object containing the following keys:
        - city, ward, oaza_cho, chome, prc_num1, prc_num2, prc_num3, rest
        - bldg_name, bldg_wing, bldg_room, bldg_katakana
      
      - city: City name. Infer from context if possible (e.g., "中区金山" is likely in "名古屋市").
      - ward: Ward name.
      - oaza_cho: Town/District name.
      - chome: Chome in Kanji (e.g., "一丁目").
      - prc_num1: The block number (e.g., for "7-2", this is "7").
      - prc_num2: The house number (e.g., for "7-2", this is "2").
      - prc_num3: Any third level number if exists.
      - rest: Any extra text in address.
      - bldg_name: Building name (natural form).
      - bldg_wing: Wing identifier (e.g., "A"). No units.
      - bldg_room: Room identifier (e.g., "503"). No units.
      - bldg_katakana: Katakana for the building part.

      Return as an array of objects, each including an 'index' matching the input array.
    `;
    const result = await this.model.generateContent(prompt);
    console.log(result.response.text());
    return JSON.parse(result.response.text());
  }
}
