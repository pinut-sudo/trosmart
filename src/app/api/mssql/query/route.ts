import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

const BLOCKED_PATTERNS = [
  /\bxp_cmdshell\b/i,
  /\bsp_configure\b/i,
  /\bSHUTDOWN\b/i,
  /\bDROP\s+DATABASE\b/i,
  /\bMASTER\.\./i,
];

export async function POST(req: NextRequest) {
  if (process.env.VERCEL === "1" || process.platform !== "win32") {
    return NextResponse.json(
      {
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: 0,
        isMutation: false,
        changes: 0,
        error: "Chế độ Microsoft SQL Server Local chỉ khả dụng khi chạy trực tiếp trên máy cục bộ.",
      },
      { status: 400 }
    );
  }

  let body: { sql?: string; role?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON không hợp lệ." }, { status: 400 });
  }

  const rawSql = String(body.sql ?? "").trim().replace(/;+\s*$/, "");
  if (!rawSql) {
    return NextResponse.json({ error: "Vui lòng nhập câu lệnh T-SQL." }, { status: 400 });
  }

  for (const pat of BLOCKED_PATTERNS) {
    if (pat.test(rawSql)) {
      return NextResponse.json({
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: 0,
        isMutation: false,
        changes: 0,
        error: "Bảo mật: Câu lệnh chứa thao tác hệ thống bị chặn.",
      });
    }
  }

  const isAdmin = body.role === "ADMIN";
  if (!isAdmin && /\bDROP\s+(TABLE|VIEW)\b/i.test(rawSql)) {
    return NextResponse.json({
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: 0,
      isMutation: false,
      changes: 0,
      error: "Bảo mật RBAC: Chỉ Quản trị viên (ADMIN) mới được chạy lệnh DROP TABLE/VIEW.",
    });
  }

  const server = process.env.MSSQL_SERVER || "localhost";
  const database = process.env.MSSQL_DATABASE || "TroSmartDB";
  const stripped = rawSql
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/--[^\n]*/g, " ")
    .trim()
    .toUpperCase();
  const isSelect = stripped.startsWith("SELECT") || stripped.startsWith("WITH");
  const isMutation = /\b(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|MERGE)\b/.test(stripped);

  const start = Date.now();
  try {
    if (isSelect && !isMutation) {
      // Translate SQLite-style LIMIT N if user uses a shared preset query
      let tsql = rawSql;
      const limitMatch = tsql.match(/\bLIMIT\s+(\d+)\s*$/i);
      if (limitMatch) {
        tsql = tsql.replace(/\bLIMIT\s+\d+\s*$/i, "").replace(/^SELECT\s+/i, `SELECT TOP ${limitMatch[1]} `);
      }
      // Wrap query cleanly using FOR JSON PATH
      const wrapped = `SET NOCOUNT ON; SELECT * FROM (${tsql}) AS _q FOR JSON PATH, INCLUDE_NULL_VALUES;`;
      let stdout = "";
      try {
        const res = await execFileAsync(
          "sqlcmd",
          ["-S", server, "-d", database, "-E", "-f", "65001", "-y", "0", "-b", "-Q", wrapped],
          { timeout: 10000, maxBuffer: 5 * 1024 * 1024 }
        );
        stdout = res.stdout;
      } catch {
        // Fallback when query has ORDER BY inside subquery (T-SQL requires TOP with ORDER BY in subquery)
        const directWrapped = `SET NOCOUNT ON; ${tsql} FOR JSON PATH, INCLUDE_NULL_VALUES;`;
        const res = await execFileAsync(
          "sqlcmd",
          ["-S", server, "-d", database, "-E", "-f", "65001", "-y", "0", "-b", "-Q", directWrapped],
          { timeout: 10000, maxBuffer: 5 * 1024 * 1024 }
        );
        stdout = res.stdout;
      }

      const jsonText = stdout.trim();
      let rows: Record<string, unknown>[] = jsonText ? JSON.parse(jsonText) : [];
      if (!isAdmin && rows.length > 0) {
        const sensitive = new Set(["password_hash", "password_salt", "reset_token"]);
        rows = rows.map((row) => {
          const safe = { ...row };
          for (const k of Object.keys(safe)) {
            if (sensitive.has(k.toLowerCase()) && safe[k]) {
              safe[k] = "***REDACTED (RBAC)***";
            }
          }
          return safe;
        });
      }
      const columns = rows.length > 0 ? Object.keys(rows[0]) : [];
      return NextResponse.json({
        columns,
        rows,
        rowCount: rows.length,
        executionMs: Date.now() - start,
        isMutation: false,
        changes: 0,
      });
    } else {
      const { stdout } = await execFileAsync(
        "sqlcmd",
        ["-S", server, "-d", database, "-E", "-f", "65001", "-b", "-Q", `${rawSql}; SELECT @@ROWCOUNT AS affected;`],
        { timeout: 10000, maxBuffer: 2 * 1024 * 1024 }
      );
      const affectedMatch = stdout.match(/\((\d+)\s+rows?\s+affected\)/i);
      const changes = affectedMatch ? parseInt(affectedMatch[1], 10) : 1;
      return NextResponse.json({
        columns: [],
        rows: [],
        rowCount: 0,
        executionMs: Date.now() - start,
        isMutation: true,
        changes,
      });
    }
  } catch (err) {
    const errObj = err as { stdout?: string; stderr?: string; message?: string };
    const detail = (errObj.stdout || errObj.stderr || errObj.message || "Lỗi thực thi T-SQL").trim();
    return NextResponse.json({
      columns: [],
      rows: [],
      rowCount: 0,
      executionMs: Date.now() - start,
      isMutation: false,
      changes: 0,
      error: detail,
    });
  }
}
