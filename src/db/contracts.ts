export interface DatabaseWriteResult {
  changes: number;
  lastID: number;
}

export interface Database {
  get(sql: string, params?: unknown[]): Promise<any>;
  all(sql: string, params?: unknown[]): Promise<any[]>;
  run(sql: string, params?: unknown[]): Promise<DatabaseWriteResult>;
  exec(sql: string): Promise<void>;
}
