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

export interface AddStaffInput {
  name: string;
}
export interface AddStaffOutput {
  id: string;
  name: string;
  pin: string;
}
export function addStaff(input: AddStaffInput): Promise<AddStaffOutput> {
  return api.post<AddStaffOutput>(`/api/public/team`, input);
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

export interface ChangeSecretInput {
  current: string;
  next: string;
}
export interface ChangeSecretOutput {
  ok: boolean;
}
export function changeSecret(input: ChangeSecretInput): Promise<ChangeSecretOutput> {
  return api.patch<ChangeSecretOutput>(`/api/public/me`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/me`);
}

export interface GetMeOutput {
  id: string;
  name: string;
  role: "owner" | "staff" | "__unknown__";
  mustChange: boolean;
}
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`).then((data) => _knownEnums(data, {"props":{"role":{"enum":["owner","staff"]}}}) as GetMeOutput);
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

export interface ListSignInNamesInput {
  deviceToken: string;
}
export interface ListSignInNamesOutput {
  staff: {
    id: string;
    name: string;
  }[];
}
export function listSignInNames(input: ListSignInNamesInput): Promise<ListSignInNamesOutput> {
  return api.get<ListSignInNamesOutput>(`/api/public/staff-session` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListStaffOutput {
  staff: {
    id: string;
    name: string;
    mustChange: boolean;
  }[];
}
export function listStaff(): Promise<ListStaffOutput> {
  return api.get<ListStaffOutput>(`/api/public/team`);
}

export interface LockOtherDevicesOutput {
  ok: boolean;
}
export function lockOtherDevices(): Promise<LockOtherDevicesOutput> {
  return api.delete<LockOtherDevicesOutput>(`/api/public/devices`);
}

export interface OwnerSignInInput {
  password: string;
  deviceToken?: string;
}
export interface OwnerSignInOutput {
  sessionToken: string;
  deviceToken: string;
  person: {
    id: string;
    name: string;
    role: "owner" | "staff" | "__unknown__";
    mustChange: boolean;
  };
}
export function ownerSignIn(input: OwnerSignInInput): Promise<OwnerSignInOutput> {
  return api.post<OwnerSignInOutput>(`/api/public/owner-session`, input).then((data) => _knownEnums(data, {"props":{"person":{"props":{"role":{"enum":["owner","staff"]}}}}}) as OwnerSignInOutput);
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

export interface RemoveStaffInput {
  id: string;
}
export interface RemoveStaffOutput {
  ok: boolean;
}
export function removeStaff(input: RemoveStaffInput): Promise<RemoveStaffOutput> {
  return api.delete<RemoveStaffOutput>(`/api/public/team` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ResetStaffPinInput {
  id: string;
}
export interface ResetStaffPinOutput {
  id: string;
  name: string;
  pin: string;
}
export function resetStaffPin(input: ResetStaffPinInput): Promise<ResetStaffPinOutput> {
  return api.patch<ResetStaffPinOutput>(`/api/public/team`, input);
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

export interface SignOutOutput {
  ok: boolean;
}
export function signOut(): Promise<SignOutOutput> {
  return api.delete<SignOutOutput>(`/api/public/session`);
}

export interface StaffSignInInput {
  deviceToken: string;
  personId: string;
  pin: string;
}
export interface StaffSignInOutput {
  sessionToken: string;
  person: {
    id: string;
    name: string;
    role: "owner" | "staff" | "__unknown__";
    mustChange: boolean;
  };
}
export function staffSignIn(input: StaffSignInInput): Promise<StaffSignInOutput> {
  return api.post<StaffSignInOutput>(`/api/public/staff-session`, input).then((data) => _knownEnums(data, {"props":{"person":{"props":{"role":{"enum":["owner","staff"]}}}}}) as StaffSignInOutput);
}
