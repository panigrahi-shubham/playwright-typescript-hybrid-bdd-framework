import { randomUUID } from 'node:crypto';
import users from '../test-data/users.json';
import { env } from '../config/environment';

export type UserKey = keyof typeof users;

export const TestData = {
  user(key: UserKey) {
    return { ...users[key], password: env.password };
  },
  /** Unique, short, valid username: 3-20 letters, numbers or underscore. */
  uniqueUsername(prefix = 'pw'): string {
    return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 10)}`;
  },
  /** A valid SKU for seller products: capitals, digits and dashes. */
  uniqueSku(prefix = 'TUT'): string {
    return `${prefix}-${randomUUID().slice(0, 8).toUpperCase()}`;
  },
  /** A 1x1 transparent PNG, handy for upload tests. */
  tinyPng(): Buffer {
    return Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
  }
};
