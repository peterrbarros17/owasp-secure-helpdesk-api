import net from "node:net";

const raw = process.env.DATABASE_URL;
if (!raw) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

let url;
try {
  url = new URL(raw);
} catch {
  console.error("DATABASE_URL is not a valid URL");
  process.exit(1);
}

const host = url.hostname;
const port = Number(url.port || "5432");
const dbName = url.pathname.replace(/^\//, "").split("?")[0] || "(default)";

if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("DATABASE_URL must include a valid host and port");
  process.exit(1);
}

const socket = net.createConnection({ host, port });
socket.setTimeout(5000);

socket.on("connect", () => {
  // Print only non-sensitive target info (never the full URL / password).
  console.log(`DATABASE_URL reachable: ${host}:${port}/${dbName}`);
  socket.end();
});

socket.on("timeout", () => {
  console.error(`Timed out connecting to ${host}:${port}`);
  socket.destroy();
  process.exit(1);
});

socket.on("error", (err) => {
  console.error(`Could not reach ${host}:${port}: ${err.message}`);
  process.exit(1);
});
