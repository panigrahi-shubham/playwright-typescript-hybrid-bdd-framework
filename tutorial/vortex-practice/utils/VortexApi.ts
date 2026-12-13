import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';

/** Part 7: a thin, typed wrapper over the site's REST API (/api). */
export interface Product {
  id: number; sku: string; name: string; category: string; brand: string;
  price: number; stock: number; rating: number; reviewCount: number;
}
export interface ProductPage { total: number; page: number; pages: number; limit: number; items: Product[] }

export class VortexApi {
  constructor(private readonly request: APIRequestContext, private token?: string) {}

  private headers(): Record<string, string> {
    return this.token ? { authorization: `Bearer ${this.token}` } : {};
  }

  /** Fails the test with the response body if the status is not the expected one. */
  static async json<T>(res: APIResponse, status = 200): Promise<T> {
    const body = await res.text();
    expect(res.status(), `${res.url()} → ${body.slice(0, 300)}`).toBe(status);
    return (body ? JSON.parse(body) : undefined) as T;
  }

  async login(username: string, password: string): Promise<{ token: string; user: { username: string; role: string } }> {
    const data = await VortexApi.json<{ token: string; user: { username: string; role: string } }>(
      await this.request.post('/api/login', { data: { username, password } }));
    this.token = data.token;
    return data;
  }

  get(path: string, params?: Record<string, string | number>) {
    return this.request.get(`/api${path}`, { headers: this.headers(), params });
  }
  post(path: string, data?: unknown) {
    return this.request.post(`/api${path}`, { headers: this.headers(), data });
  }
  patch(path: string, data?: unknown) {
    return this.request.patch(`/api${path}`, { headers: this.headers(), data });
  }
  put(path: string, data?: unknown) {
    return this.request.put(`/api${path}`, { headers: this.headers(), data });
  }
  delete(path: string, data?: unknown) {
    return this.request.delete(`/api${path}`, { headers: this.headers(), data });
  }

  /** Uploads an image (raw body) and returns its id, e.g. for a seller product's images. */
  async upload(name: string, buffer: Buffer, mimeType = 'image/png'): Promise<{ id: string; url: string }> {
    return VortexApi.json(await this.request.post(`/api/uploads?name=${encodeURIComponent(name)}`, {
      headers: { ...this.headers(), 'content-type': mimeType }, data: buffer
    }), 201);
  }

  async products(params: Record<string, string | number> = {}): Promise<ProductPage> {
    return VortexApi.json<ProductPage>(await this.get('/products', params));
  }

  async addToCart(productId: number, qty = 1): Promise<void> {
    await VortexApi.json(await this.post('/cart', { productId, qty }), 201);
  }
}
