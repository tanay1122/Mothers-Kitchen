export type UserRole = 'user' | 'mother' | 'delivery' | 'admin';
export type VerificationStatus = 'unsubmitted' | 'pending' | 'verified' | 'rejected';

export interface User {
  id?: string;
  email: string;
  name: string;
  role: UserRole;
  verificationStatus?: VerificationStatus;
  verificationReason?: string;
  agreedToHealthDisclaimer?: boolean;
  healthDisclaimerTimestamp?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  isActive: boolean;
  category: 'meal' | 'snack' | 'drink' | 'dessert';
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface StoreItem {
  id: string;
  name: string;
  price: number;
  image: string;
  weight: string;
  category: 'Fruits & Veggies' | 'Dairy & Eggs' | 'Healthy Snacks' | 'Organic Grains' | 'Wellness';
  stock: number;
}

export interface OrderItem {
  itemId: string;
  name: string;
  price: number;
  quantity: number;
  type: 'dish' | 'store';
}

export interface Order {
  id: string;
  userEmail: string;
  userName: string;
  items: OrderItem[];
  total: number;
  status: 'New' | 'Preparing' | 'Ready' | 'Completed';
  kitchenId: string;
  kitchenName: string;
  timestamp: string;
  deliveryName?: string;
  ratingTaste?: number;
  ratingDelivery?: number;
  ratingComment?: string;
  deliveryAddress: string;
}
