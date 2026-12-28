// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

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

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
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

export interface JoinRestaurantOutput {
  userId: string;
  role: "owner" | "staff" | "pending" | "__unknown__";
}
export function joinRestaurant(): Promise<JoinRestaurantOutput> {
  return api.post<JoinRestaurantOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"role":{"enum":["owner","staff","pending"]}}}) as JoinRestaurantOutput);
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

export interface ListTeamOutput {
  members: {
    userId: string;
    email: string;
    role: "owner" | "staff" | "pending" | "__unknown__";
  }[];
}
export function listTeam(): Promise<ListTeamOutput> {
  return api.get<ListTeamOutput>(`/api/public/team`).then((data) => _knownEnums(data, {"props":{"members":{"items":{"props":{"role":{"enum":["owner","staff","pending"]}}}}}}) as ListTeamOutput);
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

export interface RemoveMemberInput {
  userId: string;
}
export interface RemoveMemberOutput {
  ok: boolean;
}
export function removeMember(input: RemoveMemberInput): Promise<RemoveMemberOutput> {
  return api.delete<RemoveMemberOutput>(`/api/public/team` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface SetMemberRoleInput {
  userId: string;
  role: "staff" | "pending";
}
export interface SetMemberRoleOutput {
  ok: boolean;
}
export function setMemberRole(input: SetMemberRoleInput): Promise<SetMemberRoleOutput> {
  return api.patch<SetMemberRoleOutput>(`/api/public/team`, input);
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
