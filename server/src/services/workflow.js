const TRANSITIONS = {
  draft: ["in_review"],
  changes_requested: ["in_review"],
  in_review: ["approved", "changes_requested", "rejected"],
  approved: ["in_progress"],
  in_progress: ["pending_verification"],
  pending_verification: ["verified", "in_progress"],
  verified: [],
  rejected: [],
};

const EDITABLE = new Set(["draft", "changes_requested"]);

function canTransition(from, to) {
  return (TRANSITIONS[from] || []).includes(to);
}

function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    const err = new Error(`Cannot move plan from "${from}" to "${to}"`);
    err.status = 409;
    throw err;
  }
}

function isEditable(status) {
  return EDITABLE.has(status);
}

module.exports = { TRANSITIONS, canTransition, assertTransition, isEditable };
