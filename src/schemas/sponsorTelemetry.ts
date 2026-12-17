import type { JSONSchemaType } from "ajv";

import { createExamValidator } from "@/validator/createExamValidator";

export interface SponsorTelemetryEventInput {
  sponsorId: string;
  propertyId: string;
  placement: "PROPERTY_DETAIL" | "PROPERTY_LIST";
  impressionEventId: string;
}

export const sponsorTelemetryEventSchema:
  JSONSchemaType<SponsorTelemetryEventInput> = {
    $id: "https://example.com/schemas/sponsor-telemetry-event.schema.json",
    type: "object",
    additionalProperties: false,
    required: [
      "sponsorId",
      "propertyId",
      "placement",
      "impressionEventId",
    ],
    properties: {
      sponsorId: { type: "string", format: "uuid" },
      propertyId: { type: "string", format: "uuid" },
      placement: {
        type: "string",
        enum: ["PROPERTY_DETAIL", "PROPERTY_LIST"],
      },
      impressionEventId: { type: "string", format: "uuid" },
    },
  };

export const validateSponsorTelemetryEvent =
  createExamValidator(sponsorTelemetryEventSchema);
