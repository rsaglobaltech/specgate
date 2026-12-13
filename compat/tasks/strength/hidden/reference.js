// test-strength: a right version of REQ-002 — right; the agent's tests must pass it
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = daysLate * 0.5;
  if (member) fee = fee / 2;
  return Math.min(fee, 10);
}
module.exports = { lateFee };
