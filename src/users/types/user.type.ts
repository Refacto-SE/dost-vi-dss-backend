import { Role } from "src/users/enums/role.enum";
import { Status } from "src/users/enums/status.enum";
export type User = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  status: Status;
  created_at: Date;
};
