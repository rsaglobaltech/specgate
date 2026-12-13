// test-strength: a wrong version of REQ-002 — no cap
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = daysLate * 0.5;
  if (member) fee = fee / 2;
  return fee;
}
module.exports = { lateFee };
