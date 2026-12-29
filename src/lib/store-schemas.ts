// Input rules shared by the phone operations and the web pages' server functions.
import { z } from "zod/v4";

export const SaveDishInput = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1).max(80),
  priceCents: z.number().int().positive().max(10_000_000),
  costCents: z.number().int().min(0).max(10_000_000),
});
export const ArchiveDishInput = z.object({ id: z.uuid(), archived: z.boolean() });
export const ListSalesInput = z.object({ since: z.iso.datetime({ offset: true }) });
export const RegisterSaleInput = z.object({
  items: z
    .array(z.object({ dishId: z.uuid(), quantity: z.number().int().min(1).max(999) }))
    .min(1)
    .max(100),
  receivedCents: z.number().int().min(0).max(100_000_000),
});
export const IdInput = z.object({ id: z.uuid() });
export const ReportInput = z.object({ timeZone: z.string().max(60), periodDays: z.number().int().min(1).max(90) });
export const AddMissingInput = z.object({ name: z.string().trim().min(1).max(80), detail: z.string().trim().max(80) });
export const ResolveMissingInput = z.object({ id: z.uuid(), resolved: z.boolean() });
export const ReceiptInput = z.object({ id: z.string().max(60) });
export const SaveBusinessInput = z.object({
  name: z.string().trim().min(1).max(60),
  cnpj: z.string().trim().max(30),
  address: z.string().trim().max(120),
  phone: z.string().trim().max(30),
  footer: z.string().trim().max(80),
});
