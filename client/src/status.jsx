export const LABELS = {
  draft: "Draft",
  in_review: "In review",
  changes_requested: "Changes requested",
  approved: "Approved",
  in_progress: "In progress",
  pending_verification: "Pending verification",
  verified: "Verified",
  rejected: "Rejected",
};

export function tone(status) {
  if (status === "verified" || status === "approved" || status === "none") return "ok";
  if (status === "rejected" || status === "detected") return "bad";
  if (status === "changes_requested" || status === "acknowledged" || status === "in_review") return "warn";
  return "info";
}

export function Badge({ status }) {
  return <span className={`badge ${tone(status)}`}>{LABELS[status] || status}</span>;
}
