// test-strength: a wrong version of REQ-002 — the grace lasts a day longer
function lateFee(daysLate, member) {
  if (daysLate <= 3) return 0;
  let fee = daysLate * 0.5;
  if (member) fee = fee / 2;
  return Math.min(fee, 10);
}
module.exports = { lateFee };
