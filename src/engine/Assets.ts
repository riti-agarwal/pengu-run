/**
 * Asset loading and caching for images.
 */
export class Assets {
  private images: Map<string, HTMLImageElement> = new Map();
  private loadPromises: Map<string, Promise<HTMLImageElement>> = new Map();

  async loadImage(key: string, url: string): Promise<HTMLImageElement> {
    const cached = this.images.get(key);
    if (cached) return cached;

    const existingPromise = this.loadPromises.get(key);
    if (existingPromise) return existingPromise;

    const promise = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        this.loadPromises.delete(key);
        resolve(img);
      };
      img.onerror = () => {
        this.loadPromises.delete(key);
        reject(new Error(`Failed to load image: ${url}`));
      };
      img.src = url;
    });

    this.loadPromises.set(key, promise);
    return promise;
  }

  getImage(key: string): HTMLImageElement | undefined {
    return this.images.get(key);
  }

  isLoaded(key: string): boolean {
    return this.images.has(key);
  }

  async loadAll(assets: [string, string][]): Promise<void> {
    await Promise.all(assets.map(([key, url]) => this.loadImage(key, url)));
  }

  clear(): void {
    this.images.clear();
    this.loadPromises.clear();
  }
}

export const assets = new Assets();
