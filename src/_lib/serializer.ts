import { AddressParser, BulkParseResult, ParsedAddress } from "./gemini";
import { AddressRepository } from "./repo";

/**
 * Calculates the Levenshtein Distance.
 */
function getLevenshteinDistance(s1: string, s2: string): number {
  const a = s1 || "";
  const b = s2 || "";
  const matrix = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost,
      );
    }
  }
  return matrix[a.length][b.length];
}

/**
 * Generates a SHA-256 hash string for a given message.
 * @param message - The string to hash.
 */
async function generateSha256(message: string): Promise<string> {
  if (!message) return "";
  const msgUint8 = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

export class AddressNormalizer {
  private parser: AddressParser;
  private repository: AddressRepository;

  constructor(apiKey: string) {
    this.parser = new AddressParser(apiKey);
    this.repository = new AddressRepository();
  }

  /**
   * Normalizes a single address and building.
   */
  public async execute(rawAddr: string, rawBldg: string) {
    const parsed = await this.parser.parse(rawAddr, rawBldg);
    return await this.finalizeNormalization(rawAddr, rawBldg, parsed);
  }

  /**
   * Runs a test suite of 10 cases and returns results with summary counts.
   */
  public async runTestSuite() {
    const testCases = await this.parser.generateTestCases();
    const parseResults = await this.parser.parseBulk(testCases);

    // Use Promise.all because finalizeNormalization is now asynchronous due to hashing
    const results = await Promise.all(
      parseResults.map(async (item: BulkParseResult) => {
        const original = testCases[item.index];
        const parsedData = item.parsed; // Fallback for flat structure
        const normalized = await this.finalizeNormalization(original.addr, original.bldg, parsedData);
        
        return {
          input: original,
          ...normalized,
        };
      })
    );

    const successCount = results.filter((r) => r.success).length;

    return {
      summary: {
        total: results.length,
        success: successCount,
        failed: results.length - successCount,
      },
      results,
    };
  }
  
  /**
   * Core logic to match master data, calculate distances, and generate hashes.
   * @private
   */
  private async finalizeNormalization(
    rawAddr: string,
    rawBldg: string,
    parsed: ParsedAddress,
  ) {
    const town = this.repository.findTown(
      parsed.city,
      parsed.ward,
      parsed.oaza_cho,
      parsed.chome,
    );
    const parcel = town
      ? this.repository.findParcel(
          town.machiaza_id,
          parsed.prc_num1,
          parsed.prc_num2,
        )
      : undefined;

    let error_at: "town" | "parcel" | null = null;
    if (!town) {
      error_at = "town";
    } else if (!parcel) {
      error_at = "parcel";
    }

    const houseNum = [parsed.prc_num1, parsed.prc_num2, parsed.prc_num3]
      .filter(Boolean)
      .join("-");

    const fullAddrStr = town
      ? `${town.pref}${town.city}${town.ward}${town.oaza_cho}${town.chome}${houseNum}${parsed.rest || ""}`
      : null;

    const wingSuffix = parsed.bldg_wing ? `${parsed.bldg_wing}棟` : "";
    const roomSuffix = parsed.bldg_room ? `${parsed.bldg_room}号室` : "";
    const fullBldgStr = [parsed.bldg_name, wingSuffix, roomSuffix]
      .filter(Boolean)
      .join(" ");
    const fullNormalized = fullAddrStr
      ? `${fullAddrStr} ${fullBldgStr}`.trim()
      : null;

    // Generate SHA-256 hashes for the normalized strings
    const hashes = {
      full: fullNormalized ? await generateSha256(fullNormalized) : null,
      fullAddr: fullAddrStr ? await generateSha256(fullAddrStr) : null,
      fullBldg: fullBldgStr ? await generateSha256(fullBldgStr) : null,
    };

    return {
      success: !error_at,
      error_at: error_at,
      normalized_address: {
        full: fullNormalized,
        fullAddr: fullAddrStr,
        fullBldg: fullBldgStr,
        hashes: hashes,
        addr: town
          ? {
              pref: town.pref,
              city: town.city,
              ward: town.ward,
              oaza_cho: town.oaza_cho,
              chome: town.chome,
              machiaza_id: town.machiaza_id,
              prc_id: parcel?.prc_id || null,
            }
          : null,
        bldg: {
          name: parsed.bldg_name || null,
          wing: parsed.bldg_wing || null,
          room: parsed.bldg_room || null,
        },
      },
      structure: {
        town_info: town || null,
        parcel_info: parcel || null,
        parsed_components: parsed,
      },
      building: {
        name: parsed.bldg_name,
        wing: parsed.bldg_wing || null,
        room: parsed.bldg_room || null,
        katakana: parsed.bldg_katakana,
        full_natural: fullBldgStr,
      },
      levenshtein_distance: {
        addr: fullAddrStr ? getLevenshteinDistance(rawAddr, fullAddrStr) : null,
        bldg: getLevenshteinDistance(rawBldg, fullBldgStr),
      },
    };
  }
}
