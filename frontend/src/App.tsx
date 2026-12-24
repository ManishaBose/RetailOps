import { useCallback, useEffect, useState } from "react";
import { ApiError, createOrder, getProducts } from "./api";
import Cart from "./components/Cart";
import OrderHistory from "./components/OrderHistory";
import ProductList from "./components/ProductList";
import type { CartItem, Product } from "./types";
import { formatPaise } from "./types";

type Message = { kind: "success" | "error"; text: string };

function App() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [ordersVersion, setOrdersVersion] = useState(0);

  const loadProducts = useCallback(async () => {
    try {
      const fresh = await getProducts();
      setProducts(fresh);
      setLoadError(null);
      // Clamp cart lines to the refreshed stock
      setCart((prev) =>
        prev.flatMap((i) => {
          const p = fresh.find((x) => x.id === i.productId);
          return p && p.stock > 0
            ? [{ ...i, quantity: Math.min(i.quantity, p.stock) }]
            : [];
        }),
      );
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load products",
      );
    }
  }, []);

  useEffect(() => {
    getProducts().then(setProducts, (err: unknown) =>
      setLoadError(
        err instanceof Error ? err.message : "Failed to load products",
      ),
    );
  }, []);

  const stockList = products ?? [];
  const inCart = Object.fromEntries(cart.map((i) => [i.productId, i.quantity]));

  function addToCart(product: Product) {
    setMessage(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (!existing) return [...prev, { productId: product.id, quantity: 1 }];
      if (existing.quantity >= product.stock) return prev;
      return prev.map((i) =>
        i.productId === product.id ? { ...i, quantity: i.quantity + 1 } : i,
      );
    });
  }

  function changeQuantity(productId: string, quantity: number) {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
    );
  }

  async function placeOrder() {
    setPlacing(true);
    setMessage(null);
    try {
      const order = await createOrder(cart);
      setCart([]);
      setOrdersVersion((v) => v + 1);
      setMessage({
        kind: "success",
        text: `Order #${order.id} placed. Total ${formatPaise(order.totalInPaise)}.`,
      });
    } catch (err) {
      const text =
        err instanceof ApiError ? err.message : "Could not place order";
      setMessage({ kind: "error", text });
    } finally {
      // Refresh stock after success and failure, so the UI never shows stale numbers
      await loadProducts();
      setPlacing(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-2xl font-bold">RetailOps</h1>

      {message && (
        <div
          role={message.kind === "error" ? "alert" : "status"}
          className={`rounded border p-3 text-sm ${
            message.kind === "success"
              ? "border-green-300 bg-green-50 text-green-800"
              : "border-red-300 bg-red-50 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Products</h2>
        {products === null && !loadError ? (
          <p className="text-sm text-gray-500">Loading products…</p>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800"
          >
            {loadError}{" "}
            <button onClick={() => void loadProducts()} className="underline">
              Retry
            </button>
          </div>
        ) : (
          products && (
            <ProductList
              products={products}
              inCart={inCart}
              onAdd={addToCart}
            />
          )
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Cart</h2>
        <Cart
          items={cart}
          products={stockList}
          placing={placing}
          onChangeQuantity={changeQuantity}
          onPlaceOrder={() => void placeOrder()}
        />
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Order history</h2>
        <OrderHistory refreshKey={ordersVersion} />
      </section>
    </main>
  );
}

export default App;
