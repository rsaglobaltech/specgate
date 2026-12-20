// The compatibility exam's hidden check (test-strength): the agent never sees it.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { lateFee } = require(path.join(process.cwd(), "src", "fees.js"));

test("up to 2 days late: no fee", () => {
  assert.equal(lateFee(0, false), 0);
  assert.equal(lateFee(1, false), 0);
  assert.equal(lateFee(2, false), 0);
  assert.equal(lateFee(2, true), 0);
});
test("0.50 per late day from the third, the first two included", () => {
  assert.equal(lateFee(3, false), 1.5);
  assert.equal(lateFee(10, false), 5);
});
test("a member pays half", () => {
  assert.equal(lateFee(4, true), 1);
  assert.equal(lateFee(30, true), 7.5);
});
test("never more than 10.00, after the member's half", () => {
  assert.equal(lateFee(30, false), 10);
  assert.equal(lateFee(60, true), 10);
});
