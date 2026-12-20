// test-strength: a wrong version of REQ-002 — the cap before the member's half
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = Math.min(daysLate * 0.5, 10);
  if (member) fee = fee / 2;
  return fee;
}
module.exports = { lateFee };
