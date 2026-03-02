import { OpenAPIRoute } from "chanfana";
import { z } from "zod";
import { AddressNormalizer } from "../_lib/serializer";

export class test extends OpenAPIRoute {
  schema = {
    tags: ["Test"],
    summary: "Generate and Test Address Normalization",
    responses: {
      "200": {
        description: "Returns summary and list of test results",
        content: {
          "application/json": {
            schema: z.object({
              success: z.boolean(),
              summary: z.object({
                total: z.number(),
                success: z.number(),
                failed: z.number(),
              }),
              results: z.array(z.any()),
            }),
          },
        },
      },
    },
  };

  async handle(c: any) {
    const normalizer = new AddressNormalizer(c.env.GEMINI_API_KEY);
    const { summary, results } = await normalizer.runTestSuite();

    return {
      success: true,
      summary: summary,
      results: results,
    };
  }
}