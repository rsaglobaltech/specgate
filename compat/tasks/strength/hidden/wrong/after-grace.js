// test-strength: a wrong version of REQ-002 — counts only the days after the grace
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = (daysLate - 2) * 0.5;
  if (member) fee = fee / 2;
  return Math.min(fee, 10);
}
module.exports = { lateFee };
