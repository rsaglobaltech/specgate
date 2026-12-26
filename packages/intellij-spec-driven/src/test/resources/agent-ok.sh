#!/bin/sh
# A stand-in coding agent: reads the prompt, writes REQ-003's test and code.
if grep -q "Reply with exactly: OK" "$1"; then echo OK; exit 0; fi
sleep 1
echo "reading $(wc -l < "$1") lines of prompt"
cat >> test/cart.test.js <<'T'

test('REQ-003 Two items', () => {
  const c = new Cart();
  c.add('book', 10); c.add('pen', 2);
  assert.equal(c.total, 12);
});
T
# Node, not `sed -i`: macOS and GNU sed take -i differently.
node -e '
const fs = require("fs");
const f = "src/cart.js";
const count = "  get count() { return this.items.length; }";
fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace(count, count + "\n  get total() { return this.items.reduce((s, i) => s + i.price, 0); }"));
'
echo "wrote the test and the code"
