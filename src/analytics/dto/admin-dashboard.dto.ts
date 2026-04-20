export class MlServiceHealthDto {
  status!: "healthy" | "degraded" | "unreachable";
  version!: string | null;
  uptime!: number | null;
}

export class AdminDashboardDto {
  model_accuracy!: number | null;
  accuracy_available!: boolean;
  ml_service_health!: MlServiceHealthDto;
  pending_retrain_count!: number;
  last_retrained_at!: string | null;
}
