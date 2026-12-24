import { useEffect, useState } from "react";
import { getOrder, getOrders } from "../api";
import type { OrderDetail, OrderSummary } from "../types";
import { formatPaise } from "../types";

interface Props {
  // Change this value to make the list fetch again
  refreshKey: number;
}

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});

export default function OrderHistory({ refreshKey }: Props) {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);
  const [details, setDetails] = useState<Record<number, OrderDetail>>({});
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getOrders().then(
      (data) => {
        if (!active) return;
        setOrders(data);
        setError(null);
      },
      (err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load orders");
      },
    );
    return () => {
      active = false;
    };
  }, [refreshKey, retryCount]);

  async function toggle(id: number) {
    if (openId === id) {
      setOpenId(null);
      return;
    }
    setOpenId(id);
    setDetailError(null);
    if (details[id]) return;
    try {
      const detail = await getOrder(id);
      setDetails((prev) => ({ ...prev, [id]: detail }));
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : "Failed to load order");
    }
  }

  if (error) {
    return (
      <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
        {error}{" "}
        <button onClick={() => setRetryCount((n) => n + 1)} className="underline">
          Retry
        </button>
      </div>
    );
  }
  if (orders === null) {
    return <p className="text-sm text-gray-500">Loading orders…</p>;
  }
  if (orders.length === 0) {
    return <p className="text-sm text-gray-500">No orders yet.</p>;
  }

  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
      {orders.map((o) => {
        const isOpen = openId === o.id;
        const detail = details[o.id];
        return (
          <li key={o.id} className="p-3">
            <button
              onClick={() => void toggle(o.id)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 text-left"
            >
              <div>
                <p className="font-medium">Order #{o.id}</p>
                <p className="text-sm text-gray-500">
                  {dateFormat.format(new Date(o.createdAt))} · {o.itemCount}{" "}
                  {o.itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <p className="font-semibold">{formatPaise(o.totalInPaise)}</p>
            </button>

            {isOpen && (
              <div className="mt-3 text-sm">
                {detail ? (
                  <table className="w-full">
                    <thead className="text-left text-gray-500">
                      <tr>
                        <th className="font-normal">Product</th>
                        <th className="text-right font-normal">Qty</th>
                        <th className="text-right font-normal">Price</th>
                        <th className="text-right font-normal">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.items.map((item) => (
                        <tr key={item.productId}>
                          <td>{item.productName}</td>
                          <td className="text-right">{item.quantity}</td>
                          <td className="text-right">{formatPaise(item.unitPriceInPaise)}</td>
                          <td className="text-right">{formatPaise(item.lineTotalInPaise)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : detailError ? (
                  <p className="text-red-700">{detailError}</p>
                ) : (
                  <p className="text-gray-500">Loading details…</p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
