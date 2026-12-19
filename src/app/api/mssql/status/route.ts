import { NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export async function GET() {
  if (process.env.VERCEL === "1" || process.platform !== "win32") {
    return NextResponse.json({
      connected: false,
      mode: "cloud-sqlite",
      serverName: null,
      databaseName: null,
      tableCount: 0,
      message: "Đang chạy trên môi trường Cloud (Vercel) — tự động dùng SQLite WASM.",
    });
  }

  const server = process.env.MSSQL_SERVER || "localhost";
  const database = process.env.MSSQL_DATABASE || "TroSmartDB";

  try {
    const query =
      "SET NOCOUNT ON; SELECT @@SERVERNAME AS serverName, DB_NAME() AS databaseName, (SELECT COUNT(*) FROM sys.tables WHERE name <> 'sysdiagrams') AS tableCount, (SELECT COUNT(*) FROM sys.views) AS viewCount FOR JSON PATH, WITHOUT_ARRAY_WRAPPER;";
    const { stdout } = await execFileAsync(
      "sqlcmd",
      ["-S", server, "-d", database, "-E", "-f", "65001", "-y", "0", "-Q", query],
      { timeout: 6000, maxBuffer: 1024 * 1024 }
    );
    const trimmed = stdout.trim();
    const info = JSON.parse(trimmed);
    return NextResponse.json({
      connected: true,
      mode: "local-mssql",
      serverName: info.serverName,
      databaseName: info.databaseName,
      tableCount: info.tableCount,
      viewCount: info.viewCount,
      message: `Đã kết nối Microsoft SQL Server (${info.serverName} \\ ${info.databaseName})`,
    });
  } catch (err) {
    return NextResponse.json({
      connected: false,
      mode: "local-unavailable",
      serverName: server,
      databaseName: database,
      tableCount: 0,
      message:
        err instanceof Error
          ? `Không kết nối được MS SQL Local: ${err.message}`
          : "Không kết nối được MS SQL Local.",
    });
  }
}
