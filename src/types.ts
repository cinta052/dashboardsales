export interface SalesRecord {
  id: number;
  date: string; // formats: "6/14/2024", "2024-06-14", or standard date formats
  channel: string;
  order_id: string;
  product: string;
  category: string;
  quantity: number;
  price_per_unit: number;
  total_price: number;
  customer_name: string;
  city: string;
  payment_method: string;
  sales_rep: string;
}

export interface DashboardFilters {
  startDate: string;
  endDate: string;
  channels: string[];
  categories: string[];
  cities: string[];
  salesReps: string[];
  paymentMethods: string[];
  years: string[];
  searchQuery: string;
}

export interface GASConnectionState {
  url: string;
  isConnected: boolean;
  isLoading: boolean;
  error: string | null;
  lastSynced: string | null;
}
