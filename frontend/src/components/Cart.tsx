import type { CartItem, Product } from "../types";
import { formatPaise } from "../types";

interface Props {
  items: CartItem[];
  products: Product[];
  placing: boolean;
  onChangeQuantity: (productId: string, quantity: number) => void;
  onPlaceOrder: () => void;
}

export default function Cart({ items, products, placing, onChangeQuantity, onPlaceOrder }: Props) {
  if (items.length === 0) {
    return <p className="text-sm text-gray-500">Your cart is empty.</p>;
  }

  const rows = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId);
    return product ? [{ item, product }] : [];
  });
  // Display only: the backend recalculates the real total.
  const total = rows.reduce((sum, r) => sum + r.product.priceInPaise * r.item.quantity, 0);

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
        {rows.map(({ item, product }) => (
          <li key={product.id} className="flex items-center justify-between gap-4 p-3">
            <div>
              <p className="font-medium">{product.name}</p>
              <p className="text-sm text-gray-500">
                {formatPaise(product.priceInPaise * item.quantity)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                aria-label={`Decrease ${product.name}`}
                disabled={placing}
                onClick={() => onChangeQuantity(product.id, item.quantity - 1)}
                className="h-7 w-7 rounded border border-gray-300 disabled:opacity-50"
              >
                −
              </button>
              <span className="w-6 text-center">{item.quantity}</span>
              <button
                aria-label={`Increase ${product.name}`}
                disabled={placing || item.quantity >= product.stock}
                onClick={() => onChangeQuantity(product.id, item.quantity + 1)}
                className="h-7 w-7 rounded border border-gray-300 disabled:opacity-50"
              >
                +
              </button>
              <button
                disabled={placing}
                onClick={() => onChangeQuantity(product.id, 0)}
                className="ml-2 text-sm text-red-600 hover:underline disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between">
        <p className="font-semibold">Total: {formatPaise(total)}</p>
        <button
          onClick={onPlaceOrder}
          disabled={placing}
          className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-gray-300"
        >
          {placing ? "Placing order…" : "Place order"}
        </button>
      </div>
    </div>
  );
}
