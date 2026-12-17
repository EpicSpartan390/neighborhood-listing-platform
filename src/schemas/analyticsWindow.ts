import type { JSONSchemaType } from "ajv";

import { createExamValidator } from "@/validator/createExamValidator";

export interface AnalyticsWindow {
  start: string;
  end: string;
}

const analyticsWindowSchema: JSONSchemaType<AnalyticsWindow> = {
  $id: "https://example.com/schemas/analytics-window.schema.json",
  type: "object",
  additionalProperties: false,
  required: ["start", "end"],
  properties: {
    start: { type: "string", format: "date-time" },
    end: { type: "string", format: "date-time" },
  },
};

export const validateAnalyticsWindow =
  createExamValidator(analyticsWindowSchema);
