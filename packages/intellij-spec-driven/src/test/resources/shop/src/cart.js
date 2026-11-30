export class Cart {
  items = [];
  add(name, price) { this.items.push({ name, price }); }
  get count() { return this.items.length; }
}
