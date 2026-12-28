import { z } from "zod/v4";

export const PersonSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(["owner", "staff"]),
  // A staff member with a PIN the owner handed out chooses their own before anything else.
  mustChange: z.boolean(),
});
