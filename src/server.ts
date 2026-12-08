import { createApp } from "./app";

const DEFAULT_PORT = 3000;

function readPort(raw: string | undefined): number {
  if (raw === undefined || raw.trim() === "") {
    return DEFAULT_PORT;
  }

  const port = Number(raw);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return port;
}

const port = readPort(process.env.PORT);
const app = createApp();

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
