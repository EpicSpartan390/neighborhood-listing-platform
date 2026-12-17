import type { JSONSchemaType } from "ajv";

import { createExamValidator } from "../validator/createExamValidator";

export type SponsorPlacement =
  | "PROPERTY_DETAIL"
  | "PROPERTY_LIST";

export type SponsorPageContext =
  | "property_detail"
  | "property_list";

export interface SponsorImpressionInput {
  sponsorId: string;
  propertyId: string;
  placement: SponsorPlacement;
  pageContext: SponsorPageContext;
  impressionEventId: string;
}

export const sponsorImpressionSchema:
  JSONSchemaType<SponsorImpressionInput> = {
    $id: "https://example.com/schemas/sponsor-impression-input.schema.json",
    type: "object",
    additionalProperties: false,
    required: [
      "sponsorId",
      "propertyId",
      "placement",
      "pageContext",
      "impressionEventId",
    ],
    properties: {
      sponsorId: {
        type: "string",
        format: "uuid",
      },
      propertyId: {
        type: "string",
        format: "uuid",
      },
      placement: {
        type: "string",
        enum: [
          "PROPERTY_DETAIL",
          "PROPERTY_LIST",
        ],
      },
      pageContext: {
        type: "string",
        enum: [
          "property_detail",
          "property_list",
        ],
      },
      impressionEventId: {
        type: "string",
        format: "uuid",
      },
    },
  };

export const validateSponsorImpressionInput =
  createExamValidator(sponsorImpressionSchema);
