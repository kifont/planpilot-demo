"use client";

import { useRouter } from "next/navigation";
import type { Customer } from "@/domain/types";

interface CustomerSwitcherProps {
  customers: Pick<Customer, "id" | "name">[];
  selectedId: string;
}

export function CustomerSwitcher({ customers, selectedId }: CustomerSwitcherProps) {
  const router = useRouter();

  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="text-muted">Demo customer</span>
      <select
        value={selectedId}
        onChange={(event) => router.push(`/account?customer=${event.target.value}`)}
        className="rounded-lg border border-line bg-white px-3 py-2 font-medium"
      >
        {customers.map(({ id, name }) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
