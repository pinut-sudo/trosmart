import type { Database, SqlJsStatic } from "sql.js";
import { SCHEMA_SQL, SEED_SQL } from "./sqlBundle";
import type { SqlExecutionResult } from "../types";

const IDB_NAME = "TroSmartSQLiteDB";
const IDB_STORE = "database_snapshots";
const IDB_KEY = "main_v1";
const BROADCAST_CHANNEL = "trosmart_db_sync";

type Listener = () => void;

class SqlEngine {
  private SQL: SqlJsStatic | null = null;
  private db: Database | null = null;
  private initPromise: Promise<void> | null = null;
  private listeners: Set<Listener> = new Set();
  private channel: BroadcastChannel | null = null;

  constructor() {
    if (typeof window !== "undefined" && "BroadcastChannel" in window) {
      this.channel = new BroadcastChannel(BROADCAST_CHANNEL);
      this.channel.onmessage = async (event) => {
        if (event.data === "DB_UPDATED") {
          await this.reloadFromIndexedDB();
          this.notifyListeners(false);
        }
      };
    }
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(broadcast = true) {
    this.listeners.forEach((fn) => fn());
    if (broadcast && this.channel) {
      this.channel.postMessage("DB_UPDATED");
    }
  }

  private openIndexedDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        const idb = request.result;
        if (!idb.objectStoreNames.contains(IDB_STORE)) {
          idb.createObjectStore(IDB_STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  private async loadFromIndexedDB(): Promise<Uint8Array | null> {
    try {
      const idb = await this.openIndexedDB();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(IDB_STORE, "readonly");
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(IDB_KEY);
        req.onsuccess = () => resolve(req.result ? new Uint8Array(req.result) : null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  private async saveToIndexedDB(data: Uint8Array): Promise<void> {
    try {
      const idb = await this.openIndexedDB();
      await new Promise<void>((resolve, reject) => {
        const tx = idb.transaction(IDB_STORE, "readwrite");
        const store = tx.objectStore(IDB_STORE);
        const req = store.put(data, IDB_KEY);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } catch (err) {
      console.error("IndexedDB save warning:", err);
    }
  }

  private async reloadFromIndexedDB(): Promise<void> {
    if (!this.SQL) return;
    const saved = await this.loadFromIndexedDB();
    if (saved) {
      if (this.db) this.db.close();
      this.db = new this.SQL.Database(saved);
      this.db.run("PRAGMA foreign_keys = ON;");
    }
  }

  public async init(): Promise<void> {
    if (this.db) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const initSqlJsModule = await import("sql.js");
      const initSqlJs = initSqlJsModule.default;
      this.SQL = await initSqlJs({
        locateFile: () => "/sql-wasm.wasm",
      });

      const saved = await this.loadFromIndexedDB();
      if (saved && saved.byteLength > 0) {
        try {
          this.db = new this.SQL.Database(saved);
          this.db.run("PRAGMA foreign_keys = ON;");
          // Quick sanity check that schema exists
          const check = this.db.exec(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='users'"
          );
          if (check[0]?.values[0]?.[0] === 1) {
            return;
          }
        } catch {
          // Corrupted cache -> rebuild cleanly
        }
      }

      this.db = new this.SQL.Database();
      this.db.run(SCHEMA_SQL);
      this.db.run(SEED_SQL);
      this.db.run("PRAGMA foreign_keys = ON;");
      await this.persist(false);
    })();

    return this.initPromise;
  }

  private async persist(broadcast = true): Promise<void> {
    if (!this.db) return;
    const data = this.db.export();
    await this.saveToIndexedDB(data);
    this.notifyListeners(broadcast);
  }

  public isReady(): boolean {
    return this.db !== null;
  }

  public query<T = Record<string, unknown>>(
    sql: string,
    params: (string | number | null | Uint8Array)[] = []
  ): T[] {
    if (!this.db) throw new Error("Cơ sở dữ liệu chưa sẵn sàng.");
    const stmt = this.db.prepare(sql);
    try {
      if (params.length > 0) {
        stmt.bind(params);
      }
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  public queryOne<T = Record<string, unknown>>(
    sql: string,
    params: (string | number | null | Uint8Array)[] = []
  ): T | null {
    const rows = this.query<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  public async execute(
    sql: string,
    params: (string | number | null | Uint8Array)[] = []
  ): Promise<{ lastInsertId: number; changes: number }> {
    if (!this.db) throw new Error("Cơ sở dữ liệu chưa sẵn sàng.");
    this.db.run("PRAGMA foreign_keys = ON;");
    const stmt = this.db.prepare(sql);
    try {
      if (params.length > 0) {
        stmt.bind(params);
      }
      stmt.step();
    } finally {
      stmt.free();
    }
    const idRow = this.queryOne<{ id: number }>("SELECT last_insert_rowid() AS id");
    const changes = this.db.getRowsModified();
    await this.persist();
    return { lastInsertId: idRow?.id ?? 0, changes };
  }

  public async runTransaction(fn: () => void): Promise<void> {
    if (!this.db) throw new Error("Cơ sở dữ liệu chưa sẵn sàng.");
    this.db.run("PRAGMA foreign_keys = ON;");
    this.db.run("BEGIN TRANSACTION;");
    try {
      fn();
      this.db.run("COMMIT;");
      await this.persist();
    } catch (err) {
      try {
        this.db.run("ROLLBACK;");
      } catch {
        // Ignore rollback failure
      }
      throw err;
    }
  }

  /**
   * Executes arbitrary SQL for the Interactive SQL Studio.
   */
  public async executeRawSQL(sql: string): Promise<SqlExecutionResult> {
    if (!this.db) {
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: 0,
        isMutation: false,
        changes: 0,
        error: "Cơ sở dữ liệu chưa khởi tạo.",
      };
    }

    const trimmed = sql.trim();
    if (!trimmed) {
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: 0,
        isMutation: false,
        changes: 0,
        error: "Vui lòng nhập câu lệnh SQL.",
      };
    }

    const start = performance.now();
    try {
      this.db.run("PRAGMA foreign_keys = ON;");
      const stripped = trimmed
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/--[^\n]*/g, " ")
        .trim()
        .toUpperCase();
      const isMutation = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|REPLACE)\b/.test(stripped);

      const results = this.db.exec(trimmed);
      const executionMs = Math.round((performance.now() - start) * 100) / 100;
      const changes = this.db.getRowsModified();

      if (isMutation) {
        await this.persist();
      }

      if (results.length === 0) {
        return {
          columns: [],
          rows: [],
          rowCount: 0,
          executionMs,
          isMutation,
          changes,
        };
      }

      const lastResult = results[results.length - 1];
      const columns = lastResult.columns;
      const rows = lastResult.values.map((vals) => {
        const obj: Record<string, unknown> = {};
        columns.forEach((col, i) => {
          obj[col] = vals[i];
        });
        return obj;
      });

      return {
        columns,
        rows,
        rowCount: rows.length,
        executionMs,
        isMutation,
        changes,
      };
    } catch (err) {
      return {
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: Math.round((performance.now() - start) * 100) / 100,
        isMutation: false,
        changes: 0,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  public exportSqliteBinary(): Uint8Array {
    if (!this.db) throw new Error("Cơ sở dữ liệu chưa sẵn sàng.");
    return this.db.export();
  }

  public async importSqliteBinary(bytes: Uint8Array): Promise<void> {
    if (!this.SQL) await this.init();
    if (!this.SQL) throw new Error("SQL.js chưa sẵn sàng.");
    const nextDb = new this.SQL.Database(bytes);
    // Validate required table
    const check = nextDb.exec(
      "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name='rooms'"
    );
    if (check[0]?.values[0]?.[0] !== 1) {
      nextDb.close();
      throw new Error("Tệp .sqlite không đúng cấu trúc cơ sở dữ liệu TroSmart.");
    }
    if (this.db) this.db.close();
    this.db = nextDb;
    this.db.run("PRAGMA foreign_keys = ON;");
    await this.persist();
  }

  public exportSqlDump(): string {
    if (!this.db) throw new Error("Cơ sở dữ liệu chưa sẵn sàng.");
    const lines: string[] = [
      "-- =====================================================",
      `-- TroSmart SQL Dump - Exported at ${new Date().toISOString()}`,
      "-- =====================================================",
      "PRAGMA foreign_keys = OFF;",
      "",
      SCHEMA_SQL,
      "",
      "-- DATA INSERTS",
    ];
    const tables = this.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY rowid"
    );

    for (const { name } of tables) {
      const rows = this.query<Record<string, unknown>>(`SELECT * FROM "${name}"`);
      if (rows.length === 0) continue;
      lines.push(`\n-- Table: ${name} (${rows.length} rows)`);
      const cols = Object.keys(rows[0]);
      for (const row of rows) {
        const vals = cols.map((c) => {
          const v = row[c];
          if (v === null || v === undefined) return "NULL";
          if (typeof v === "number") return String(v);
          return `'${String(v).replace(/'/g, "''")}'`;
        });
        lines.push(`INSERT INTO ${name} (${cols.join(", ")}) VALUES (${vals.join(", ")});`);
      }
    }
    lines.push("\nPRAGMA foreign_keys = ON;");
    return lines.join("\n");
  }

  public async resetDatabase(): Promise<void> {
    if (!this.SQL) await this.init();
    if (!this.SQL) throw new Error("SQL.js chưa sẵn sàng.");
    if (this.db) this.db.close();
    this.db = new this.SQL.Database();
    this.db.run(SCHEMA_SQL);
    this.db.run(SEED_SQL);
    this.db.run("PRAGMA foreign_keys = ON;");
    await this.persist();
  }

  public async logAudit(
    user: { id: number; email: string; role: string } | null,
    action: string,
    entity: string,
    entityId: string | number,
    details: string
  ): Promise<void> {
    try {
      await this.execute(
        `INSERT INTO audit_logs (user_id, user_email, role, action, entity, entity_id, details)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          user?.id ?? null,
          user?.email ?? "guest",
          user?.role ?? "GUEST",
          action,
          entity,
          String(entityId),
          details,
        ]
      );
    } catch {
      // Non-blocking audit log
    }
  }
}

export const dbEngine = new SqlEngine();
