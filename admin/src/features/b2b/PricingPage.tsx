import { useState } from "react";
import { PageHeader } from "@/components/commerce/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useUi } from "@/context/UiContext";
import { toMinor } from "@/lib/api-list";
import { errorMessage } from "@/lib/errors";
import {
  createContract,
  createPriceList,
  resolvePricing,
  upsertPriceListItem,
} from "@/services/b2b";

export function PricingPage() {
  const { pushToast } = useUi();
  const [list, setList] = useState({ code: "", name: "" });
  const [listId, setListId] = useState("");
  const [item, setItem] = useState({ product_variant_id: "", unit_price_major: "", min_quantity: "1" });
  const [companyId, setCompanyId] = useState("");
  const [resolve, setResolve] = useState({ product_variant_id: "", quantity: "1" });
  const [resolved, setResolved] = useState<Record<string, unknown> | null>(null);

  return (
    <div className="space-y-4">
      <PageHeader
        crumbs={[{ label: "B2B", to: "/customers/b2b" }, { label: "Pricing" }]}
        title="Corporate pricing"
        description="Price lists, contract links, and resolve endpoint for a company + variant."
      />
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input
          label="Price list code"
          value={list.code}
          onChange={(e) => setList({ ...list, code: e.target.value })}
        />
        <Input
          label="Name"
          value={list.name}
          onChange={(e) => setList({ ...list, name: e.target.value })}
        />
        <div className="flex items-end">
          <Button
            className="w-full"
            onClick={() =>
              void createPriceList({ ...list, currency_code: "BDT" })
                .then((res) => {
                  const id = String((res.data as { id?: number }).id ?? "");
                  setListId(id);
                  pushToast({ title: "Price list created", description: id, tone: "success" });
                })
                .catch((err) =>
                  pushToast({ title: "Create failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Create price list
          </Button>
        </div>
      </div>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <Input label="Price list ID" value={listId} onChange={(e) => setListId(e.target.value)} />
        <Input
          label="Variant ID"
          value={item.product_variant_id}
          onChange={(e) => setItem({ ...item, product_variant_id: e.target.value })}
        />
        <Input
          label="Unit price (BDT)"
          value={item.unit_price_major}
          onChange={(e) => setItem({ ...item, unit_price_major: e.target.value })}
        />
        <div className="flex items-end">
          <Button
            className="w-full"
            onClick={() =>
              void upsertPriceListItem(listId, {
                product_variant_id: Number(item.product_variant_id),
                unit_price_amount_minor: toMinor(item.unit_price_major),
                min_quantity: Number(item.min_quantity),
              })
                .then(() => pushToast({ title: "Price item upserted", tone: "success" }))
                .catch((err) =>
                  pushToast({ title: "Upsert failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Upsert item
          </Button>
        </div>
      </div>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-3">
        <Input label="Company ID" value={companyId} onChange={(e) => setCompanyId(e.target.value)} />
        <div className="flex items-end">
          <Button
            className="w-full"
            onClick={() =>
              void createContract(companyId, {
                corporate_price_list_id: listId ? Number(listId) : undefined,
                status: "active",
              })
                .then(() => pushToast({ title: "Contract linked", tone: "success" }))
                .catch((err) =>
                  pushToast({ title: "Contract failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Link contract
          </Button>
        </div>
      </div>
      <div className="surface-panel grid gap-3 p-4 md:grid-cols-4">
        <Input
          label="Resolve company ID"
          value={companyId}
          onChange={(e) => setCompanyId(e.target.value)}
        />
        <Input
          label="Variant ID"
          value={resolve.product_variant_id}
          onChange={(e) => setResolve({ ...resolve, product_variant_id: e.target.value })}
        />
        <Input
          label="Qty"
          value={resolve.quantity}
          onChange={(e) => setResolve({ ...resolve, quantity: e.target.value })}
        />
        <div className="flex items-end">
          <Button
            className="w-full"
            onClick={() =>
              void resolvePricing(companyId, resolve)
                .then((res) => {
                  setResolved(res.data);
                  pushToast({ title: "Price resolved", tone: "success" });
                })
                .catch((err) =>
                  pushToast({ title: "Resolve failed", description: errorMessage(err), tone: "error" }),
                )
            }
          >
            Resolve
          </Button>
        </div>
        {resolved ? (
          <pre className="md:col-span-4 overflow-x-auto rounded bg-[var(--color-surface-low)] p-3 text-xs">
            {JSON.stringify(resolved, null, 2)}
          </pre>
        ) : null}
      </div>
    </div>
  );
}
