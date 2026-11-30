import { useParams } from "react-router-dom";
import { StaffProfilePage } from "@/features/admin/StaffPages";

export function StaffProfileRoute() {
  const { userId } = useParams();
  return <StaffProfilePage userId={userId ?? ""} />;
}
