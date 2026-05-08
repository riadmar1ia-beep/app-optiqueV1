export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
}

export interface Product {
  id: string;
  name: string;
  barcode: string;
  category: string;
  brand: string;
  priceHT: number;
  vatRate: number;
  priceTTC: number;
  quantity: number;
}

export interface Customer {
  id: string;
  barcode: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  insuranceRate: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  totalTTC: number;
  status: string;
}
