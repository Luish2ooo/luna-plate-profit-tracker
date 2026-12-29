import * as WebBrowser from "expo-web-browser";

import { getReceiptLink } from "./api.gen";

/** Opens the sale's receipt (58 mm paper) in the browser, where it is printed. */
export async function openReceipt(saleId: string) {
  const { url } = await getReceiptLink({ id: saleId });
  await WebBrowser.openBrowserAsync(url);
}
