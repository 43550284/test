import townData from "../../json/mt_town_city.json";
import parcelData from "../../json/mt_parcel_city.json";

import { TownData, ParcelData } from "../../lib/convertCsvToJson";

/**
 * Handles loading and searching against local master data files (Town and Parcel).
 */
export class AddressRepository {
  private townMaster: TownData[] = [];
  private parcelMaster: ParcelData[] = [];

  constructor() {
    // In Workers, we use the imported data directly.
    this.townMaster = townData as TownData[];
    this.parcelMaster = parcelData as ParcelData[];
  }

  /**
   * Finds a town record matching the provided criteria.
   * @param city - City name.
   * @param ward - Ward name.
   * @param oaza_cho - Town name.
   * @param chome - Chome name.
   */
  public findTown(
    city: string | null,
    ward: string | null,
    oaza_cho: string,
    chome: string,
  ): TownData | undefined {
    return this.townMaster.find(
      (t) =>
        (!city || t.city === city) &&
        (!ward || t.ward === ward) &&
        t.oaza_cho === oaza_cho &&
        t.chome === chome,
    );
  }

  public findParcel(
    machiazaId: string,
    p1: string,
    p2: string | null,
  ): ParcelData | undefined {
    return this.parcelMaster.find(
      (p) =>
        p.machiaza_id === machiazaId &&
        p.prc_num1 === p1 &&
        (p2 ? p.prc_num2 === p2 : !p.prc_num2),
    );
  }
}
