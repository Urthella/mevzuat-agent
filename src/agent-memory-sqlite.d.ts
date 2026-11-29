declare module "agent-memory-sqlite/dist/store.js" {
  export interface Memory { id: number; project: string; content: string; tags: string[]; updatedAt: string }
  export class MemoryStore {
    constructor(path: string);
    remember(project: string, content: string, tags?: string[]): Memory;
    recent(project: string | null, limit?: number): Memory[];
    forget(id: number): boolean;
    close(): void;
  }
}
