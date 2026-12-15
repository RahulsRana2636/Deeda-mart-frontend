
export interface Cart {
  id: string;
  user_id: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface CartProduct {
  id: string;
  name: string;
  price: number;
  discount_price: number | null;
  image_url: string | null;
  availability: 'In Stock' | 'Out of Stock';
  quantity: number | null;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  created_at: string | null;
  updated_at: string | null;
  product: CartProduct;
}

export interface CartWithItems extends Cart {
  items: CartItem[];
}

export interface CartSummary {
  cartId: string | null;
  totalItems: number;
  totalQuantity: number;
  subtotal: number;
  discountTotal: number;
  total: number;
}

export interface CartApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
