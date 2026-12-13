// test-strength: a wrong version of REQ-002 — 1.00 a day
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = daysLate * 1;
  if (member) fee = fee / 2;
  return Math.min(fee, 10);
}
module.exports = { lateFee };
