#!/bin/sh
# A stand-in coding agent: reads the prompt, writes REQ-003's test and code.
if grep -q "Reply with exactly: OK" "$1"; then echo OK; exit 0; fi
sleep 1
echo "reading $(wc -l < "$1") lines of prompt"
cat >> test/cart.test.js <<'T'

test('REQ-003 total', () => {
  const c = new Cart();
  c.add('book', 10); c.add('pen', 2);
  assert.equal(c.total, 12);
});
T
sed -i '' 's/  get count() { return this.items.length; }/  get count() { return this.items.length; }\n  get total() { return this.items.reduce((s, i) => s + i.price, 0); }/' src/cart.js
echo "wrote the test and the code"
