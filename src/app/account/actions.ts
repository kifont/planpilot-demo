"use server";

import { revalidatePath } from "next/cache";
import { resetStore } from "@/data/store";

/** Undoes every plan change, so the next reviewer starts from the seed data. */
export async function resetDemo(): Promise<void> {
  resetStore();
  revalidatePath("/account");
}
