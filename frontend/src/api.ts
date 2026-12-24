import type { CartItem, Order, OrderDetail, OrderSummary, Product } from "./types";

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, init);
  } catch {
    throw new ApiError(0, "Cannot reach the server. Please try again.");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error ?? "Something went wrong");
  }
  return body as T;
}

export function getProducts(): Promise<Product[]> {
  return request<Product[]>("/api/products");
}

export function getOrders(): Promise<OrderSummary[]> {
  return request<OrderSummary[]>("/api/orders");
}

export function getOrder(id: number): Promise<OrderDetail> {
  return request<OrderDetail>(`/api/orders/${id}`);
}

export function createOrder(items: CartItem[]): Promise<Order> {
  return request<Order>("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items }), //product_id and quantity
  });
}
