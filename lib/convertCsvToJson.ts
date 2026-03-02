import fs from "fs";
import path from "path";
import csv from "csv-parser";
import { fileURLToPath } from "url";

/**
 * Manually define __dirname for ES Module compatibility.
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Interface representing the structure of Town Master data.
 */
export interface TownData {
  lg_code: string;
  machiaza_id: string;
  machiaza_type: string;
  pref: string;
  city: string;
  ward: string;
  oaza_cho: string;
  chome: string;
  // ... and other fields
  [key: string]: any;
}

/**
 * Interface representing the structure of Parcel Master data.
 */
export interface ParcelData {
  lg_code: string;
  machiaza_id: string;
  prc_id: string;
  city: string;
  ward: string;
  oaza_cho: string;
  chome: string;
  prc_num1: string;
  prc_num2: string;
  prc_num3: string;
  // ... and other fields
  [key: string]: any;
}

/**
 * A utility class to aggregate CSV files from the master directory into two specific JSON files.
 */
export class CsvConverter {
  private readonly inputDir: string;
  private readonly outputDir: string;

  constructor() {
    this.inputDir = path.resolve(__dirname, "../master");
    this.outputDir = path.resolve(__dirname, "../json");
    this.ensureDirectoryExists(this.outputDir);
  }

  private ensureDirectoryExists(dirPath: string): void {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
  }

  /**
   * Reads a single CSV file and returns its content as an array of objects.
   * @param fileName - The filename in the input directory.
   */
  private async readCsvFile<T>(fileName: string): Promise<T[]> {
    const inputPath = path.join(this.inputDir, fileName);
    const results: T[] = [];

    return new Promise((resolve, reject) => {
      fs.createReadStream(inputPath)
        .pipe(csv())
        .on("data", (data) => results.push(data))
        .on("end", () => resolve(results))
        .on("error", (error) => reject(error));
    });
  }

  /**
   * Aggregates all CSV files starting with specific prefixes into combined JSON files.
   */
  public async aggregateAndConvert(): Promise<void> {
    if (!fs.existsSync(this.inputDir)) {
      console.error(`Error: Input directory does not exist at ${this.inputDir}`);
      return;
    }

    const files = fs.readdirSync(this.inputDir);
    const csvFiles = files.filter((file) => file.toLowerCase().endsWith(".csv"));

    if (csvFiles.length === 0) {
      console.log("No CSV files found in the master directory.");
      return;
    }

    const parcelFiles = csvFiles.filter((f) => f.startsWith("mt_parcel_"));
    const townFiles = csvFiles.filter((f) => f.startsWith("mt_town_"));

    console.log(`Found ${parcelFiles.length} parcel files and ${townFiles.length} town files.`);

    // 1. Process Parcel Files
    if (parcelFiles.length > 0) {
      const combinedParcelData: ParcelData[] = [];
      for (const file of parcelFiles) {
        console.log(`Processing: ${file}`);
        const data = await this.readCsvFile<ParcelData>(file);
        combinedParcelData.push(...data);
      }
      const parcelOutputPath = path.join(this.outputDir, "mt_parcel_city.json");
      fs.writeFileSync(parcelOutputPath, JSON.stringify(combinedParcelData, null, 2), "utf-8");
      console.log(`Success: Aggregated ${parcelFiles.length} files into mt_parcel_city.json`);
    }

    // 2. Process Town Files
    if (townFiles.length > 0) {
      const combinedTownData: TownData[] = [];
      for (const file of townFiles) {
        console.log(`Processing: ${file}`);
        const data = await this.readCsvFile<TownData>(file);
        combinedTownData.push(...data);
      }
      const townOutputPath = path.join(this.outputDir, "mt_town_city.json");
      fs.writeFileSync(townOutputPath, JSON.stringify(combinedTownData, null, 2), "utf-8");
      console.log(`Success: Aggregated ${townFiles.length} files into mt_town_city.json`);
    }
  }
}

/**
 * Execution block.
 */
async function run(): Promise<void> {
  const converter = new CsvConverter();
  console.log("Starting aggregation and conversion process...");

  try {
    await converter.aggregateAndConvert();
    console.log("All tasks completed successfully.");
  } catch (err) {
    console.error("Fatal error during conversion process:", err);
    process.exit(1);
  }
}

// Automatically execute when run directly
run();