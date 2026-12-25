export type Collection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  is_featured: boolean;
  sort_order: number;
  created_at?: string;
  /** Image paysage du bandeau de la page de la collection (sinon : image_url) */
  banner_url?: string | null;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  details: string | null;
  price: number;
  compare_at_price: number | null;
  category: string;
  material: string | null;
  collection_id: string | null;
  collection?: { name: string; slug: string } | null;
  images: string[];
  stock: number;
  is_featured: boolean;
  is_new: boolean;
  is_active: boolean;
  /** Coffrets « au choix » : nombre de parfums à choisir (0 = aucun choix) */
  choice_count?: number;
  /** Choix proposés ; vide = tous les parfums de la boutique */
  choices?: string[];
  /** Livraison gratuite (par défaut) ; sinon 25 DH ajoutés à la commande */
  free_shipping?: boolean;
  created_at?: string;
};

export type OrderStatus = "pending" | "confirmed" | "postponed" | "shipped" | "delivered" | "cancelled";

export type OrderItem = {
  id?: string;
  product_id?: string | null;
  product_name: string;
  product_image: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
  /** Coffrets : parfums choisis (« Chance · Libre · Eros ») */
  choice?: string | null;
};

export type Order = {
  id: string;
  order_number: string;
  user_id: string | null;
  customer_name: string;
  email: string | null;
  phone: string;
  address: string;
  city: string | null;
  postal_code: string | null;
  country: string;
  notes: string | null;
  subtotal: number;
  shipping: number;
  total: number;
  status: OrderStatus;
  payment_method: string;
  receipt_name?: string | null;
  show_price_on_receipt?: boolean;
  is_gift?: boolean;
  /** Date de livraison prévue (AAAA-MM-JJ), fixée par l'admin */
  delivery_date?: string | null;
  delivery_reminder_sent?: boolean;
  created_at: string;
  order_items?: OrderItem[];
};

export type AdminNotification = {
  id: string;
  type: string;
  title: string;
  message: string | null;
  order_id: string | null;
  is_read: boolean;
  created_at: string;
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  collection: string | null;
  image: string | null;
  price: number;
  /** Prix initial barré (promotion), si supérieur au prix de vente */
  compareAt?: number | null;
  /** Coffrets « au choix » : parfums choisis, nombre à choisir et choix proposés */
  choice?: string | null;
  choiceCount?: number;
  choices?: string[];
  /** Produit sans livraison gratuite : 25 DH de livraison */
  paidShipping?: boolean;
  quantity: number;
  stock: number;
};
