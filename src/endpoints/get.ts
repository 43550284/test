import { Str, OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { AddressNormalizer } from "../_lib/serializer";

export class get extends OpenAPIRoute {
  schema = {
    tags: ["Address"],
    summary: "Normalize Japanese Address",
    request: {
      query: z.object({
        addr: Str({
          description: "Address string (up to house number)",
          example: "名古屋市中区葵1-1",
        }),
        bldg: Str({
          description: "Building name/room number",
          example: "ｱｵｲﾏﾝｼｮﾝ 101",
          required: false,
          default: "",
        }),
      }),
    },
    responses: {
      "200": {
        description: "Returns normalized address object",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              result: z.object({
                normalized: z.object({
                  full: z.string(),
                  fullAddress: z.string(),
                  fullBuilding: z.string(),
                  addr: z.any(),
                  bldg: z.object({
                    name: z.string(),
                    wing: z.string(),
                    room: z.string(),
                  }),
                }),
                metadata: z.object({
                  katakana: z.string(),
                  levenshtein_distance: z.number(),
                }),
              }),
            }),
          },
        },
      },
    },
  };

  async handle(c: any) {
    const data = await this.getValidatedData<typeof this.schema>();
    const { addr, bldg } = data.query;
    const apiKey = c.env.GEMINI_API_KEY;

    const normalizer = new AddressNormalizer(apiKey);

    const result = await normalizer.execute(addr, bldg);

    return {
      success: true,
      result: result,
    };
  }
}
