// Part 1, chapters 12-22: classes, interfaces, unions, enums, generics, access modifiers.
export {}; // makes this file a module, so its names do not clash with other files
interface Product { id: number; name: string; price: number; salePrice?: number }   // optional property
type Role = 'customer' | 'seller' | 'support' | 'admin';                             // union type
type Timestamped = { createdAt: Date };
type ProductRecord = Product & Timestamped;                                          // intersection

enum Priority { Low = 'low', Medium = 'medium', High = 'high' }

abstract class Account {
  constructor(public readonly username: string, protected role: Role) {}
  abstract canEdit(product: { sellerId: string }): boolean;
  describe(): string { return `${this.username} (${this.role})`; }
}
class Seller extends Account {
  #loginCount = 0;                                    // truly private field
  constructor(username: string) { super(username, 'seller'); }
  canEdit(product: { sellerId: string }) { return product.sellerId === this.username; }
  login() { this.#loginCount++; return this.#loginCount; }
}

function first<T>(items: T[]): T | undefined { return items[0]; }                // generic function
class Repository<T extends { id: number }> {                                       // generic class
  private items = new Map<number, T>();
  save(item: T) { this.items.set(item.id, item); return item; }
  get(id: number): T | undefined { return this.items.get(id); }
}

const seller = new Seller('seller_user');
const repo = new Repository<ProductRecord>();
repo.save({ id: 8, name: 'LED Desk Lamp', price: 38.99, createdAt: new Date() });
console.log(seller.describe(), seller.canEdit({ sellerId: 'seller_two' }), seller.login());
console.log(first(['a', 'b']), repo.get(8)?.name, Priority.High);
