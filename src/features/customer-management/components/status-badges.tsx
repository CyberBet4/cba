import { Building2, UserRound } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  accountTypeLabel,
  submissionChannelLabel,
} from "@/features/customer-management/config/request-classification";
import type {
  AccountTypeId,
  DocumentReviewStatus,
  SubmissionChannelId,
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

export function AccountTypeBadge({
  accountType,
}: {
  accountType: AccountTypeId | undefined;
}) {
  if (!accountType) {
    return <Badge variant="muted">Not recorded</Badge>;
  }

  if (accountType === "business") {
    return (
      <Badge variant="secondary">
        <Building2 className="size-3" aria-hidden="true" />
        {accountTypeLabel(accountType)}
      </Badge>
    );
  }

  return (
    <Badge variant="outline">
      <UserRound className="size-3" aria-hidden="true" />
      {accountTypeLabel(accountType)}
    </Badge>
  );
}

export function ChannelBadge({ channel }: { channel: SubmissionChannelId }) {
  return <Badge variant="outline">{submissionChannelLabel(channel)}</Badge>;
}
