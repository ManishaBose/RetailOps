export interface Product {
  id: string;
  sku: string;
  name: string;
  priceInPaise: number;
  stock: number;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface OrderLine {
  productId: string;
  quantity: number;
  unitPriceInPaise: number;
  lineTotalInPaise: number;
}

export interface Order {
  id: number;
  status: string;
  totalInPaise: number;
  createdAt: string;
  items: OrderLine[];
}

export function formatPaise(paise: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
  }).format(paise / 100);
}
