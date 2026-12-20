// test-strength: a wrong version of REQ-002 — members pay in full
function lateFee(daysLate, member) {
  if (daysLate <= 2) return 0;
  let fee = daysLate * 0.5;
  return Math.min(fee, 10);
}
module.exports = { lateFee };
