import { Badge } from "@/components/ui/badge";
import type {
  DocumentReviewStatus,
  TierRequestStatus,
} from "@/features/customer-management/types";

export function RequestStatusBadge({ status }: { status: TierRequestStatus }) {
  if (status === "approved") return <Badge variant="success">Approved</Badge>;
  if (status === "declined") return <Badge variant="destructive">Declined</Badge>;
  return <Badge variant="warning">Pending Review</Badge>;
}

export function DocumentStatusBadge({
  status,
}: {
  status: DocumentReviewStatus;
}) {
  if (status === "accepted") return <Badge variant="success">Accepted</Badge>;
  if (status === "rejected") return <Badge variant="destructive">Rejected</Badge>;
  if (status === "resubmitted") return <Badge variant="warning">Resubmitted</Badge>;
  return <Badge variant="warning">Pending Review</Badge>;
}
