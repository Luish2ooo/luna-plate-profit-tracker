// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface AddMissingInput {
  name: string;
  detail: string;
}
export interface AddMissingOutput {
  id: string;
  name: string;
  detail: string;
  resolved: boolean;
}
export function addMissing(input: AddMissingInput): Promise<AddMissingOutput> {
  return api.post<AddMissingOutput>(`/api/public/missing`, input);
}

export interface CancelSaleInput {
  id: string;
}
export interface CancelSaleOutput {
  ok: boolean;
}
export function cancelSale(input: CancelSaleInput): Promise<CancelSaleOutput> {
  return api.delete<CancelSaleOutput>(`/api/public/sales` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetBusinessOutput {
  name: string;
  cnpj: string;
  address: string;
  phone: string;
  footer: string;
}
export function getBusiness(): Promise<GetBusinessOutput> {
  return api.get<GetBusinessOutput>(`/api/public/business`);
}

export interface GetReceiptLinkInput {
  id: string;
}
export interface GetReceiptLinkOutput {
  url: string;
}
export function getReceiptLink(input: GetReceiptLinkInput): Promise<GetReceiptLinkOutput> {
  return api.get<GetReceiptLinkOutput>(`/api/public/receipt` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetReportInput {
  timeZone: string;
  periodDays: number;
}
export interface GetReportOutput {
  days: {
    day: string;
    salesCount: number;
    revenueCents: number;
    costCents: number;
  }[];
  topDishes: {
    name: string;
    quantity: number;
    revenueCents: number;
  }[];
}
export function getReport(input: GetReportInput): Promise<GetReportOutput> {
  return api.get<GetReportOutput>(`/api/public/report` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListDishesOutput {
  dishes: {
    id: string;
    name: string;
    priceCents: number;
    costCents: number | null;
  }[];
}
export function listDishes(): Promise<ListDishesOutput> {
  return api.get<ListDishesOutput>(`/api/public/dishes`);
}

export interface ListMissingOutput {
  items: {
    id: string;
    name: string;
    detail: string;
    resolved: boolean;
  }[];
}
export function listMissing(): Promise<ListMissingOutput> {
  return api.get<ListMissingOutput>(`/api/public/missing`);
}

export interface ListSalesInput {
  since: string;
}
export interface ListSalesOutput {
  sales: {
    id: string;
    totalCents: number;
    receivedCents: number;
    createdAt: string;
    items: {
      name: string;
      quantity: number;
    }[];
  }[];
}
export function listSales(input: ListSalesInput): Promise<ListSalesOutput> {
  return api.get<ListSalesOutput>(`/api/public/sales` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface RegisterSaleInput {
  /**
   * @minItems 1
   * @maxItems 100
   */
  items: {
    dishId: string;
    quantity: number;
  }[];
  receivedCents: number;
}
export interface RegisterSaleOutput {
  id: string;
}
export function registerSale(input: RegisterSaleInput): Promise<RegisterSaleOutput> {
  return api.post<RegisterSaleOutput>(`/api/public/sales`, input);
}

export interface RemoveMissingInput {
  id: string;
}
export interface RemoveMissingOutput {
  ok: boolean;
}
export function removeMissing(input: RemoveMissingInput): Promise<RemoveMissingOutput> {
  return api.delete<RemoveMissingOutput>(`/api/public/missing` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SaveBusinessInput {
  name: string;
  cnpj: string;
  address: string;
  phone: string;
  footer: string;
}
export interface SaveBusinessOutput {
  name: string;
  cnpj: string;
  address: string;
  phone: string;
  footer: string;
}
export function saveBusiness(input: SaveBusinessInput): Promise<SaveBusinessOutput> {
  return api.put<SaveBusinessOutput>(`/api/public/business`, input);
}

export interface SaveDishInput {
  id?: string;
  name: string;
  priceCents: number;
  costCents: number;
}
export interface SaveDishOutput {
  id: string;
  name: string;
  priceCents: number;
  costCents: number | null;
}
export function saveDish(input: SaveDishInput): Promise<SaveDishOutput> {
  return api.post<SaveDishOutput>(`/api/public/dishes`, input);
}

export interface SetDishArchivedInput {
  id: string;
  archived: boolean;
}
export interface SetDishArchivedOutput {
  ok: boolean;
}
export function setDishArchived(input: SetDishArchivedInput): Promise<SetDishArchivedOutput> {
  return api.patch<SetDishArchivedOutput>(`/api/public/dishes`, input);
}

export interface SetMissingResolvedInput {
  id: string;
  resolved: boolean;
}
export interface SetMissingResolvedOutput {
  ok: boolean;
}
export function setMissingResolved(input: SetMissingResolvedInput): Promise<SetMissingResolvedOutput> {
  return api.patch<SetMissingResolvedOutput>(`/api/public/missing`, input);
}
