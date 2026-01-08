import { Role } from "../enums/role.enum";
import { Status } from "../enums/status.enum";
export type User = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  status: Status;
  created_at: Date;
  refresh_token?: string | null;
};
