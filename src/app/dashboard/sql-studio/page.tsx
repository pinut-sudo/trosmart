"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Play,
  Download,
  Upload,
  RotateCcw,
  Database,
  GitBranch,
  Terminal,
  FileSpreadsheet,
  Server,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { dbEngine } from "@/lib/db/engine";
import { exportRowsToExcel } from "@/lib/export/exporters";
import type { SqlExecutionResult } from "@/lib/types";

const PRESET_QUERIES = [
  {
    label: "1. Công nợ T12/2026",
    sql: "SELECT room_code, tenant_name, total_amount, paid_amount, debt_amount, status FROM v_unpaid_invoices ORDER BY debt_amount DESC;",
  },
  {
    label: "2. Doanh thu & Lợi nhuận 6T",
    sql: "SELECT month, total_income, total_expense, net_profit FROM v_monthly_finance ORDER BY month ASC;",
  },
  {
    label: "3. Điện tăng >30% (T12 vs T11)",
    sql: `SELECT r.room_code, m11.elec_usage AS t11_kwh, m12.elec_usage AS t12_kwh,
       ROUND((m12.elec_usage - m11.elec_usage) * 100.0 / m11.elec_usage, 1) AS increase_pct
FROM meter_readings m12
JOIN meter_readings m11 ON m12.room_id = m11.room_id AND m12.billing_month='2026-12' AND m11.billing_month='2026-11'
JOIN rooms r ON m12.room_id = r.id
WHERE (m12.elec_usage - m11.elec_usage) * 100.0 / m11.elec_usage >= 30;`,
  },
  {
    label: "4. Phòng trống công khai",
    sql: "SELECT r.room_code, r.name, p.name AS property, r.area_m2, r.base_price FROM rooms r JOIN properties p ON r.property_id = p.id WHERE r.status = 'AVAILABLE';",
  },
  {
    label: "5. Danh sách 17 bảng (3NF)",
    sql: "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name;",
  },
];

const ERD_NODES = [
  { id: "users", x: 24, y: 24, cols: ["PK id", "UK email", "role", "password_hash"] },
  { id: "properties", x: 236, y: 24, cols: ["PK id", "FK owner_id", "name", "elec/water_price"] },
  { id: "floors", x: 448, y: 24, cols: ["PK id", "FK property_id", "floor_number", "name"] },
  { id: "rooms", x: 660, y: 24, cols: ["PK id", "FK property_id", "FK floor_id", "room_code", "status"] },
  { id: "tenants", x: 24, y: 196, cols: ["PK id", "FK user_id", "UK cccd", "full_name", "phone"] },
  { id: "contracts", x: 236, y: 196, cols: ["PK id", "FK room_id", "FK tenant_id", "start/end_date", "deposit"] },
  { id: "services", x: 448, y: 196, cols: ["PK id", "FK property_id", "code", "unit_price"] },
  { id: "contract_services", x: 660, y: 196, cols: ["PK id", "FK contract_id", "FK service_id", "quantity"] },
  { id: "meter_readings", x: 24, y: 368, cols: ["PK id", "FK room_id", "billing_month", "elec/water", "ocr_conf"] },
  { id: "invoices", x: 236, y: 368, cols: ["PK id", "FK contract_id", "FK room_id", "total/paid/debt", "status"] },
  { id: "payments", x: 448, y: 368, cols: ["PK id", "FK invoice_id", "amount", "method", "payment_date"] },
  { id: "transactions", x: 660, y: 368, cols: ["PK id", "FK property_id", "FK invoice_id", "INCOME/EXPENSE"] },
  { id: "maintenance_requests", x: 24, y: 540, cols: ["PK id", "FK room_id", "FK tenant_id", "priority", "status"] },
  { id: "assets", x: 236, y: 540, cols: ["PK id", "FK room_id", "asset_code", "condition", "handover"] },
  { id: "viewing_bookings", x: 448, y: 540, cols: ["PK id", "FK room_id", "visitor_name", "preferred_date"] },
  { id: "notifications", x: 660, y: 540, cols: ["PK id", "FK sender_id", "target_role", "type", "is_read"] },
  { id: "audit_logs", x: 24, y: 712, cols: ["PK id", "FK user_id", "role", "action", "entity"] },
];

const ERD_EDGES: [string, string][] = [
  ["users", "properties"],
  ["users", "tenants"],
  ["users", "audit_logs"],
  ["properties", "floors"],
  ["floors", "rooms"],
  ["properties", "services"],
  ["rooms", "contracts"],
  ["tenants", "contracts"],
  ["contracts", "contract_services"],
  ["services", "contract_services"],
  ["rooms", "meter_readings"],
  ["contracts", "invoices"],
  ["invoices", "payments"],
  ["invoices", "transactions"],
  ["rooms", "maintenance_requests"],
  ["rooms", "assets"],
  ["rooms", "viewing_bookings"],
];

export default function SqlStudioPage() {
  const { dbReady, session, refreshTick } = useApp();
  const [activeTab, setActiveTab] = useState<"CONSOLE" | "ERD">("CONSOLE");
  const [engineMode, setEngineMode] = useState<"sqlite" | "mssql">("sqlite");
  const [mssqlStatus, setMssqlStatus] = useState<{
    connected: boolean;
    serverName?: string | null;
    databaseName?: string | null;
    tableCount?: number;
    message?: string;
  }>({ connected: false });
  const [sql, setSql] = useState(PRESET_QUERIES[0].sql);
  const [result, setResult] = useState<SqlExecutionResult | null>(null);
  const [running, setRunning] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    fetch("/api/mssql/status")
      .then((r) => r.json())
      .then((data) => {
        setMssqlStatus(data);
      })
      .catch(() => setMssqlStatus({ connected: false }));
  }, []);

  const tables = useMemo(() => {
    if (!dbReady || !dbEngine.isReady()) return [] as { name: string; type: string }[];
    return dbEngine.query<{ name: string; type: string }>(
      "SELECT name, type FROM sqlite_master WHERE type IN ('table', 'view') AND name NOT LIKE 'sqlite_%' ORDER BY type, name"
    );
  }, [dbReady, refreshTick]);

  const handleRun = async (queryOverride?: string) => {
    const q = queryOverride ?? sql;
    const isAdmin = session?.user.role === "ADMIN";

    if (engineMode === "mssql") {
      setRunning(true);
      try {
        const resp = await fetch("/api/mssql/query", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sql: q, role: session?.user.role ?? "LANDLORD" }),
        });
        const data = (await resp.json()) as SqlExecutionResult;
        setResult(data);
      } catch (err) {
        setResult({
          columns: [],
          rows: [],
          rowCount: 0,
          executionMs: 0,
          isMutation: false,
          changes: 0,
          error: err instanceof Error ? err.message : "Lỗi kết nối API MS SQL Server",
        });
      } finally {
        setRunning(false);
      }
      return;
    }

    if (!isAdmin && /\bDROP\s+(TABLE|VIEW)\b/i.test(q)) {
      setResult({
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: 0,
        isMutation: false,
        changes: 0,
        error: "Bảo mật RBAC: Chỉ Quản trị viên (ADMIN) mới được phép chạy lệnh DROP TABLE/VIEW.",
      });
      return;
    }
    const res = await dbEngine.executeRawSQL(q);
    if (!isAdmin && res.rows.length > 0) {
      const sensitive = new Set(["password_hash", "password_salt", "reset_token"]);
      res.rows = res.rows.map((row) => {
        const safe = { ...row };
        for (const k of Object.keys(safe)) {
          if (sensitive.has(k.toLowerCase()) && safe[k]) {
            safe[k] = "***REDACTED (RBAC)***";
          }
        }
        return safe;
      });
    }
    setResult(res);
  };

  const handleExportSql = () => {
    const dump = dbEngine.exportSqlDump();
    const blob = new Blob([dump], { type: "text/sql;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trosmart_dump.sql";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportSqlite = () => {
    const bin = dbEngine.exportSqliteBinary();
    const blob = new Blob([new Uint8Array(bin)], { type: "application/x-sqlite3" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "trosmart.sqlite";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSqlite = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      await dbEngine.importSqliteBinary(new Uint8Array(buf));
      setStatusMsg(`Đã nạp thành công cơ sở dữ liệu từ tệp "${file.name}".`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Lỗi nhập tệp .sqlite");
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Khôi phục toàn bộ cơ sở dữ liệu về dữ liệu mẫu ban đầu?")) return;
    await dbEngine.resetDatabase();
    setResult(null);
    setStatusMsg("Đã khôi phục cơ sở dữ liệu mẫu chuẩn 3NF (17 bảng, 6 tháng dữ liệu).");
  };

  const getNodeCenter = (id: string) => {
    const n = ERD_NODES.find((x) => x.id === id);
    return n ? { cx: n.x + 92, cy: n.y + 62 } : { cx: 0, cy: 0 };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold text-[#111111] tracking-[-0.02em]">
            SQL Studio & Sơ đồ ERD (17 Bảng · 3NF)
          </h1>
          <p className="text-[13px] text-[#737373]">
            Thực thi trực tiếp câu lệnh SQL trên SQLite WASM, xem sơ đồ ERD trực quan, sao lưu/nhập file .sqlite/.sql hoặc đặt lại dữ liệu mẫu.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleExportSql} className="urbn-btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Xuất .SQL
          </button>
          <button onClick={handleExportSqlite} className="urbn-btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Xuất .SQLite
          </button>
          <a href="/database/schema_sqlserver.sql" download className="urbn-btn-secondary text-xs">
            <Download className="w-3.5 h-3.5" /> Script T-SQL
          </a>
          <label className="urbn-btn-secondary text-xs cursor-pointer">
            <Upload className="w-3.5 h-3.5" /> Nhập .SQLite
            <input type="file" accept=".sqlite,.db,.sqlite3" className="hidden" onChange={handleImportSqlite} />
          </label>
          <button onClick={handleReset} className="urbn-btn-secondary text-xs text-[#DC2626]">
            <RotateCcw className="w-3.5 h-3.5" /> Reset DB
          </button>
        </div>
      </div>

      {/* Mode Tabs + Database Engine Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEBEB] pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("CONSOLE")}
            className={`px-3.5 py-2 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === "CONSOLE"
                ? "bg-[#111111] text-white"
                : "bg-white border border-[#E5E5E5] text-[#525252] hover:text-[#111111]"
            }`}
          >
            <Terminal className="w-3.5 h-3.5" /> SQL Query Console
          </button>
          <button
            onClick={() => setActiveTab("ERD")}
            className={`px-3.5 py-2 rounded-[5px] text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
              activeTab === "ERD"
                ? "bg-[#111111] text-white"
                : "bg-white border border-[#E5E5E5] text-[#525252] hover:text-[#111111]"
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" /> Sơ đồ ERD (17 Bảng)
          </button>
        </div>

        {/* Engine Toggle: SQLite WASM vs Local Microsoft SQL Server */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-[5px] border border-[#E5E5E5] bg-[#FAFAFA] p-0.5 text-[11.5px]">
            <button
              type="button"
              onClick={() => setEngineMode("sqlite")}
              className={`px-2.5 py-1 rounded-[4px] font-medium transition-colors ${
                engineMode === "sqlite" ? "bg-[#111111] text-white" : "text-[#525252] hover:text-[#111111]"
              }`}
            >
              SQLite WASM
            </button>
            <button
              type="button"
              disabled={!mssqlStatus.connected}
              onClick={() => setEngineMode("mssql")}
              title={mssqlStatus.message || "Microsoft SQL Server Local"}
              className={`px-2.5 py-1 rounded-[4px] font-medium inline-flex items-center gap-1 transition-colors disabled:opacity-45 ${
                engineMode === "mssql" ? "bg-[#E03C31] text-white" : "text-[#525252] hover:text-[#111111]"
              }`}
            >
              <Server className="w-3 h-3" />
              MS SQL Local {mssqlStatus.connected ? `(${mssqlStatus.databaseName})` : "(Offline)"}
            </button>
          </div>
          {mssqlStatus.connected && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[11px] font-semibold text-[#16A34A]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] animate-pulse" />
              {mssqlStatus.serverName} · {mssqlStatus.tableCount} bảng
            </span>
          )}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-[6px] bg-[#F0FDF4] border border-[#DCFCE7] text-xs text-[#16A34A]">
          {statusMsg}
        </div>
      )}

      {activeTab === "CONSOLE" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Schema List */}
          <div className="lg:col-span-3 urbn-card p-4 max-h-[560px] overflow-y-auto">
            <div className="text-[12px] font-semibold text-[#111111] mb-3 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> Schema ({tables.length} đối tượng)
            </div>
            <div className="space-y-1">
              {tables.map((t) => (
                <button
                  key={`${t.type}-${t.name}`}
                  onClick={() => {
                    const q = `SELECT * FROM ${t.name} LIMIT 25;`;
                    setSql(q);
                    handleRun(q);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-[4px] text-[12px] text-[#525252] hover:bg-[#F5F5F5] hover:text-[#111111] flex items-center justify-between"
                >
                  <span className="truncate font-mono">{t.name}</span>
                  <span className="text-[10px] text-[#A3A3A3] uppercase">{t.type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Right Query Editor + Results */}
          <div className="lg:col-span-9 space-y-4">
            <div className="urbn-card p-4 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {PRESET_QUERIES.map((p) => (
                  <button
                    key={p.label}
                    onClick={() => {
                      setSql(p.sql);
                      handleRun(p.sql);
                    }}
                    className="px-2.5 py-1 rounded-[4px] bg-[#F7F7F7] border border-[#EBEBEB] text-[11px] font-medium text-[#525252] hover:bg-[#111111] hover:text-white transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <textarea
                rows={5}
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                spellCheck={false}
                className="w-full p-3 rounded-[5px] bg-[#111111] text-[#F5F5F5] font-mono text-[12px] focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#8A8A8A]">
                  Hỗ trợ SELECT, JOIN, VIEW, INSERT, UPDATE, DELETE (PRAGMA foreign_keys = ON · RBAC Protected)
                </span>
                <button onClick={() => handleRun()} disabled={running} className="urbn-btn-primary text-xs">
                  <Play className="w-3.5 h-3.5" /> {running ? "Đang chạy..." : engineMode === "mssql" ? "Chạy trên MS SQL Local" : "Chạy truy vấn"}
                </button>
              </div>
            </div>

            {result && (
              <div className="urbn-card p-4 space-y-3">
                {result.error ? (
                  <div className="p-3 rounded-[5px] bg-[#FEF2F2] text-xs text-[#DC2626] font-mono">
                    {result.error}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[12px] text-[#737373]">
                        Thực thi trong <strong className="text-[#111111]">{result.executionMs} ms</strong>{" "}
                        · Trả về <strong className="text-[#111111]">{result.rowCount}</strong> dòng
                        {result.isMutation ? ` · Thay đổi ${result.changes} bản ghi (đã lưu IndexedDB)` : ""}
                      </div>
                      {result.rows.length > 0 && (
                        <button
                          onClick={() =>
                            exportRowsToExcel(
                              [{ name: "SQLResult", rows: result.rows }],
                              "TroSmart_SQL_Query.xlsx"
                            )
                          }
                          className="urbn-btn-secondary text-[11px] py-1 px-2.5"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" /> Xuất Excel
                        </button>
                      )}
                    </div>
                    {result.rows.length > 0 && (
                      <div className="overflow-x-auto border border-[#EBEBEB] rounded-[5px] max-h-[420px]">
                        <table className="w-full text-left text-[12px]">
                          <thead>
                            <tr className="bg-[#FAFAFA] border-b border-[#EBEBEB] text-[#737373] sticky top-0">
                              {result.columns.map((c) => (
                                <th key={c} className="py-2 px-3 font-semibold whitespace-nowrap font-mono">
                                  {c}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0F0F0]">
                            {result.rows.map((r, i) => (
                              <tr key={i} className="hover:bg-[#FAFAFA]">
                                {result.columns.map((c) => (
                                  <td key={c} className="py-2 px-3 whitespace-nowrap tabular-nums font-mono max-w-[260px] truncate">
                                    {String(r[c] ?? "NULL")}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="urbn-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#111111]">
                Sơ đồ Thực thể – Liên kết (ERD · 17 Bảng Chuẩn 3NF)
              </h2>
              <p className="text-[12px] text-[#737373]">
                Nhấp vào bất kỳ thực thể nào trên sơ đồ để truy vấn trực tiếp dữ liệu bảng đó trong SQL Console.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#737373] font-mono">
              <span className="text-[#B45309] font-semibold">PK = Khóa chính</span>
              <span className="text-[#1D4ED8] font-semibold">FK = Khóa ngoại (1:N)</span>
            </div>
          </div>

          <div className="overflow-x-auto rounded-[6px] border border-[#EBEBEB] bg-[#FAFAFA] p-4">
            <svg viewBox="0 0 880 870" className="w-full min-w-[780px] h-auto">
              <defs>
                <marker
                  id="erd-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#737373" />
                </marker>
              </defs>
              {ERD_EDGES.map(([from, to], idx) => {
                const a = getNodeCenter(from);
                const b = getNodeCenter(to);
                return (
                  <line
                    key={idx}
                    x1={a.cx}
                    y1={a.cy}
                    x2={b.cx}
                    y2={b.cy}
                    stroke="#A3A3A3"
                    strokeWidth="1.4"
                    strokeDasharray="4 3"
                    markerEnd="url(#erd-arrow)"
                  />
                );
              })}

              {ERD_NODES.map((n) => (
                <g
                  key={n.id}
                  transform={`translate(${n.x}, ${n.y})`}
                  className="cursor-pointer"
                  onClick={() => {
                    const q = `SELECT * FROM ${n.id} LIMIT 25;`;
                    setSql(q);
                    setActiveTab("CONSOLE");
                    handleRun(q);
                  }}
                >
                  <rect width="184" height="126" rx="6" fill="#FFFFFF" stroke="#111111" strokeWidth="1.4" />
                  <rect width="184" height="28" rx="6" fill="#111111" />
                  <rect y="20" width="184" height="8" fill="#111111" />
                  <text
                    x="92"
                    y="18"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    {n.id}
                  </text>
                  {n.cols.map((col, i) => (
                    <text
                      key={col}
                      x="10"
                      y={46 + i * 16}
                      fill={
                        col.startsWith("PK")
                          ? "#B45309"
                          : col.startsWith("FK")
                          ? "#1D4ED8"
                          : "#404040"
                      }
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight={col.startsWith("PK") ? "700" : "500"}
                    >
                      {col}
                    </text>
                  ))}
                </g>
              ))}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
