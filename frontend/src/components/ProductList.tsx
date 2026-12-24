import type { Product } from "../types";
import { formatPaise } from "../types";

interface Props {
  products: Product[];
  inCart: Record<string, number>;
  onAdd: (product: Product) => void;
}

export default function ProductList({ products, inCart, onAdd }: Props) {
  return (
    <ul className="divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
      {products.map((p) => {
        const remaining = p.stock - (inCart[p.id] ?? 0);
        return (
          <li key={p.id} className="flex items-center justify-between gap-4 p-4">
            <div>
              <p className="font-medium">{p.name}</p>
              <p className="text-sm text-gray-500">
                {formatPaise(p.priceInPaise)} ·{" "}
                {p.stock === 0 ? (
                  <span className="text-red-600">Out of stock</span>
                ) : (
                  `${p.stock} in stock`
                )}
              </p>
            </div>
            <button
              onClick={() => onAdd(p)}
              disabled={remaining <= 0}
              className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              Add to cart
            </button>
          </li>
        );
      })}
    </ul>
  );
}
