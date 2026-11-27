export interface User {
  id: number;
  username: string;
  first_name: string;
  role: "admin" | "auditor" | "technician";
  is_active: boolean;
}
export interface Pallet {
  id: number;
  number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string;
  loaded_at: string;
}
export interface Location {
  code: string;
  is_transfer: boolean;
  pallet: Pallet | null;
}
export interface Floor {
  name: string;
  capacity: number;
  occupied: number;
  free: number;
  locations: Location[];
  server_time: string;
}
export interface Shuttle {
  identifier: string;
  status: string;
  battery: number;
}
export interface Operation {
  id: number;
  kind: "load" | "unload";
  pallet_number: string;
  product_name: string;
  location: string;
  actor: string;
  created_at: string;
}
export interface Dashboard {
  history: { date: string; occupied: number; free: number; source: string }[];
  pallets: Pallet[];
  operations: Operation[];
}
