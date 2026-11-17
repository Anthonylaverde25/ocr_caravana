export interface ActiveServiceOrderSummary {
  id: number;
  code?: string;
  order_number?: string;
  status: string;
  planned_start_date?: string | null;
  is_controlled_service?: boolean;
}

export interface OwnBatch {
  id: number;
  name: string;
  farm_id?: number | null;
  farm_name?: string | null;
  renspa?: string | null;
  activity_id?: number | null;
  activity_name?: string | null;
  activity_code?: string | null;
  batch_type_id?: number | null;
  batch_type_name?: string | null;
  batch_type_code?: string | null;
  current_weight?: number | null;
  total_weight?: number | null;
  caravans_count?: number;
  pending_identification_count?: number;
  head_count?: number;
  weighed_count?: number;
  is_active: boolean;
  is_system?: boolean;
  min_weight?: number | null;
  max_weight?: number | null;
  knows_to_eat?: boolean | null;
  is_confined?: boolean | null;
  age_in_months?: number | null;
  is_weaning_batch?: boolean;
  is_in_service?: boolean;
  active_service_order?: ActiveServiceOrderSummary | null;
  observaciones?: string | null;
  created_at?: string | null;
}

export type OwnBatchStatusFilter = 'ALL' | 'ACTIVE' | 'IN_SERVICE' | 'INACTIVE';

export interface OwnBatchesKpiSummary {
  totalBatches: number;
  totalHeads: number;
  inServiceCount: number;
  activeBatches: number;
}
