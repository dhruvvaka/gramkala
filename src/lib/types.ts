export type Role = "buyer" | "seller" | "admin";
export type VerificationStatus = "pending" | "approved" | "rejected";
export type ProductStatus = "pending" | "approved" | "rejected" | "archived";
export type SubOrderStatus =
  | "pending"
  | "accepted"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled";
export type PaymentMethod = "cod" | "demo_upi";
export type PaymentStatus = "pending" | "paid";
export type OrderDisplayStatus = "processing" | "in_transit" | "delivered" | "cancelled";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface Seller {
  id: number;
  userId: number;
  shopName: string;
  slug: string;
  craftType: string;
  village: string | null;
  district: string | null;
  state: string;
  story: string;
  photoUrl: string | null;
  coverUrl: string | null;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  createdAt: string;
}

export interface SessionUser extends User {
  seller: Seller | null;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  emoji: string;
  description: string;
  imageUrl: string | null;
  sortOrder: number;
  productCount?: number;
}

export interface Product {
  id: number;
  sellerId: number;
  categoryId: number;
  title: string;
  slug: string;
  description: string;
  pricePaise: number;
  mrpPaise: number | null;
  stock: number;
  imageUrl: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductCardData extends Product {
  categoryName: string;
  categorySlug: string;
  categoryEmoji: string;
  shopName: string;
  sellerSlug: string;
  sellerState: string;
  sellerCraft: string;
  ratingAvg: number | null;
  ratingCount: number;
}

export interface Review {
  id: number;
  orderItemId: number;
  productId: number;
  buyerId: number;
  rating: number;
  body: string;
  createdAt: string;
  buyerName: string;
}

export interface ReviewWithProduct extends Review {
  productTitle: string;
  productSlug: string;
  productImage: string;
}

export interface ProductDetail extends ProductCardData {
  seller: Seller;
  category: Category;
  reviews: Review[];
}

export interface ArtisanCardData extends Seller {
  productCount: number;
  ratingAvg: number | null;
  ratingCount: number;
}

export interface CartItemData {
  productId: number;
  quantity: number;
  title: string;
  slug: string;
  imageUrl: string;
  pricePaise: number;
  stock: number;
  status: ProductStatus;
  sellerId: number;
  shopName: string;
  sellerSlug: string;
  sellerState: string;
}

export interface CartSummary {
  items: CartItemData[];
  itemCount: number;
  subtotalPaise: number;
  shippingTotalPaise: number;
  totalPaise: number;
  sellerGroups: Array<{
    sellerId: number;
    shopName: string;
    sellerSlug: string;
    items: CartItemData[];
    subtotalPaise: number;
    shippingFeePaise: number;
  }>;
  hasIssues: boolean;
}

export interface Address {
  id: number;
  userId: number;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface OrderItemData {
  id: number;
  subOrderId: number;
  productId: number;
  productSlug: string;
  titleSnapshot: string;
  imageSnapshot: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
  review: Review | null;
}

export interface SubOrderData {
  id: number;
  orderId: number;
  sellerId: number;
  shopName: string;
  shopSlug: string;
  craftType: string;
  status: SubOrderStatus;
  subtotalPaise: number;
  shippingFeePaise: number;
  commissionPaise: number;
  sellerEarningPaise: number;
  createdAt: string;
  updatedAt: string;
  items: OrderItemData[];
}

export interface OrderData {
  id: number;
  orderNumber: string;
  buyerId: number;
  buyerName: string;
  buyerEmail: string;
  subtotalPaise: number;
  shippingTotalPaise: number;
  totalPaise: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  address: Omit<Address, "id" | "userId" | "isDefault">;
  createdAt: string;
  displayStatus: OrderDisplayStatus;
  subOrders: SubOrderData[];
}

export interface SellerStats {
  productCount: number;
  liveProductCount: number;
  ordersCount: number;
  pendingCount: number;
  grossSalesPaise: number;
  commissionPaise: number;
  netEarningsPaise: number;
}

export interface AdminStats {
  gmvPaise: number;
  commissionPaise: number;
  orderCount: number;
  buyerCount: number;
  approvedSellerCount: number;
  pendingSellerCount: number;
  pendingProductCount: number;
  productCount: number;
}
