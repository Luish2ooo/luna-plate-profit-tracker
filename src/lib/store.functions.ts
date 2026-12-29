// What the web pages call. The app has no sign-in (the owner asked for it open), so these are
// public like the phone operations, and none of them erases the restaurant or spends money.
import { createServerFn } from "@tanstack/react-start";

import { ApiRouteError } from "@/lib/api-route";
import {
  AddMissingInput,
  ArchiveDishInput,
  IdInput,
  ListSalesInput,
  ReceiptInput,
  RegisterSaleInput,
  ReportInput,
  ResolveMissingInput,
  SaveBusinessInput,
  SaveDishInput,
} from "@/lib/store-schemas";
import * as store from "@/lib/store.server";

export type Done<T> = { ok: true; data: T } | { ok: false; error: string };

// A change answers with a message the page can show instead of throwing.
async function attempt<T>(change: () => Promise<T>): Promise<Done<T>> {
  try {
    return { ok: true, data: await change() };
  } catch (e) {
    if (e instanceof ApiRouteError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Não deu certo. Tente de novo." };
  }
}

export const fetchDishes = createServerFn({ method: "GET" }).handler(() => store.listDishes());
export const fetchMissing = createServerFn({ method: "GET" }).handler(() => store.listMissing());
export const fetchSales = createServerFn({ method: "GET" })
  .inputValidator((d) => ListSalesInput.parse(d))
  .handler(({ data }) => store.listSales(data));
export const fetchReport = createServerFn({ method: "GET" })
  .inputValidator((d) => ReportInput.parse(d))
  .handler(({ data }) => store.getReport(data));

export const saveDishFn = createServerFn({ method: "POST" })
  .inputValidator((d) => SaveDishInput.parse(d))
  .handler(({ data }) => attempt(() => store.saveDish(data)));
export const archiveDishFn = createServerFn({ method: "POST" })
  .inputValidator((d) => ArchiveDishInput.parse(d))
  .handler(({ data }) => attempt(() => store.setDishArchived(data)));
export const registerSaleFn = createServerFn({ method: "POST" })
  .inputValidator((d) => RegisterSaleInput.parse(d))
  .handler(({ data }) => attempt(() => store.registerSale(data)));
export const cancelSaleFn = createServerFn({ method: "POST" })
  .inputValidator((d) => IdInput.parse(d))
  .handler(({ data }) => attempt(() => store.cancelSale(data)));
export const addMissingFn = createServerFn({ method: "POST" })
  .inputValidator((d) => AddMissingInput.parse(d))
  .handler(({ data }) => attempt(() => store.addMissing(data)));
export const resolveMissingFn = createServerFn({ method: "POST" })
  .inputValidator((d) => ResolveMissingInput.parse(d))
  .handler(({ data }) => attempt(() => store.setMissingResolved(data)));
export const removeMissingFn = createServerFn({ method: "POST" })
  .inputValidator((d) => IdInput.parse(d))
  .handler(({ data }) => attempt(() => store.removeMissing(data)));

export const fetchBusiness = createServerFn({ method: "GET" }).handler(() => store.getBusiness());
// Answers null for a sale that does not exist, so the page shows "not found".
export const fetchReceipt = createServerFn({ method: "GET" })
  .inputValidator((d) => ReceiptInput.parse(d))
  .handler(({ data }) => store.findReceipt(data));
export const saveBusinessFn = createServerFn({ method: "POST" })
  .inputValidator((d) => SaveBusinessInput.parse(d))
  .handler(({ data }) => attempt(() => store.saveBusiness(data)));
