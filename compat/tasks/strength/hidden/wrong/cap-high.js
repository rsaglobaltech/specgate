// test-strength: a wrong version of REQ-002 — the cap is 20.00
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = daysLate * 0.5;
  if (member) fee = fee / 2;
  return Math.min(fee, 20);
}
module.exports = { lateFee };
