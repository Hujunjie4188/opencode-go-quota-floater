// Hand-written Typert host manifest for the ocgoUsage Remote.
// The typert-loader imports this via package.json exports["./typert"] and
// registers it into ctx.typert.local, which the Host gateway uses to claim
// and dispatch the "ocgoUsage/*" endpoints in strict mode.
import { z } from "zod";

const windowSchema = z.object({
  status: z.string().nullable(),
  percent: z.number().nullable(),
  resetsAt: z.string().nullable(),
});

const resultSchema = z.object({
  ok: z.boolean(),
  error: z.string().nullable(),
  diag: z.string().optional(),
  keySource: z.string().nullable(),
  fetchedAt: z.string().nullable(),
  usage: z
    .object({
      rolling: windowSchema.nullable(),
      weekly: windowSchema.nullable(),
      monthly: windowSchema.nullable(),
    })
    .nullable(),
});

export const TYPERT = {
  package: "dsh-ocgo-usage",
  face: "host",
  schemas: [],
  invocations: [
    {
      id: "dsh-ocgo-usage#ocgoUsage/usage",
      service: "ocgoUsage",
      namespace: "ocgoUsage",
      method: "usage",
      invocation: { kind: "direct" },
      parameters: [],
      result: {
        mode: "strict",
        typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
        schema: resultSchema,
      },
    },
    {
      id: "dsh-ocgo-usage#ocgoUsage/setKey",
      service: "ocgoUsage",
      namespace: "ocgoUsage",
      method: "setKey",
      invocation: { kind: "direct" },
      parameters: [
        {
          name: "key",
          wire: "key",
          source: "json",
          codec: {
            mode: "strict",
            typeSymbol: "dsh-ocgo-usage#ApiKeyInput",
            schema: z.string(),
          },
        },
      ],
      result: {
        mode: "strict",
        typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
        schema: resultSchema,
      },
    },
    {
      id: "dsh-ocgo-usage#ocgoUsage/clearKey",
      service: "ocgoUsage",
      namespace: "ocgoUsage",
      method: "clearKey",
      invocation: { kind: "direct" },
      parameters: [],
      result: {
        mode: "strict",
        typeSymbol: "dsh-ocgo-usage#OcgoUsageResult",
        schema: resultSchema,
      },
    },
  ],
  model: { services: [], events: [], objects: [] },
};
