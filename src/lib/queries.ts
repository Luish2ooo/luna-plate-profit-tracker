import { queryOptions } from "@tanstack/react-query";

import { type Done, fetchBusiness, fetchDishes, fetchMissing, fetchReceipt } from "@/lib/store.functions";

export const dishesQuery = queryOptions({ queryKey: ["dishes"], queryFn: () => fetchDishes() });
export const missingQuery = queryOptions({ queryKey: ["missing"], queryFn: () => fetchMissing() });
export const businessQuery = queryOptions({ queryKey: ["business"], queryFn: () => fetchBusiness() });
export const receiptQuery = (id: string) =>
  queryOptions({ queryKey: ["receipt", id], queryFn: () => fetchReceipt({ data: { id } }) });

/** Turns a change's answer into its data, or throws the message the page shows. */
export async function settle<T>(answer: Promise<Done<T>>): Promise<T> {
  const result = await answer;
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

export const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : "Não deu certo. Tente de novo.");
