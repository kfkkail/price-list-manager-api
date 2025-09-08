export interface PriceList {
  id: number;
  name: string;
  created_at: Date;
  updated_at: Date;
}

export interface CreatePriceListRequest {
  name: string;
}

export interface UpdatePriceListRequest {
  name: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  count?: number;
  error?: string;
}
