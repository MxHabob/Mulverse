import net from "node:net";
import tls from "node:tls";
import { getServerEnv } from "#lib/server/server-env.js";

type RedisConfig = {
  host: string;
  port: number;
  username?: string;
  password?: string;
  useTls: boolean;
};

type RedisReply = string | number | null | RedisReply[];

const REDIS_TIMEOUT_MS = 2200;

function parseRedisUrl(rawUrl: string | undefined): RedisConfig | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const isRedisProtocol =
      parsed.protocol === "redis:" || parsed.protocol === "rediss:";
    if (!isRedisProtocol || !parsed.hostname) return null;
    const port = parsed.port ? Number.parseInt(parsed.port, 10) : 6379;
    if (!Number.isFinite(port) || port <= 0) return null;
    const useTls =
      parsed.protocol === "rediss:" || parsed.hostname.endsWith(".upstash.io");
    return {
      host: parsed.hostname,
      port,
      username: parsed.username
        ? decodeURIComponent(parsed.username)
        : undefined,
      password: parsed.password
        ? decodeURIComponent(parsed.password)
        : undefined,
      useTls,
    };
  } catch {
    return null;
  }
}

function encodeRespCommand(args: readonly (string | number)[]): string {
  const parts: string[] = [`*${args.length}\r\n`];
  for (const arg of args) {
    const str = String(arg);
    parts.push(`$${Buffer.byteLength(str, "utf8")}\r\n${str}\r\n`);
  }
  return parts.join("");
}

function parseRespReplies(buffer: Buffer): {
  replies: RedisReply[];
  offset: number;
} {
  const replies: RedisReply[] = [];
  let offset = 0;

  const readLine = (): string | null => {
    const idx = buffer.indexOf("\r\n", offset);
    if (idx === -1) return null;
    const line = buffer.subarray(offset, idx).toString("utf8");
    offset = idx + 2;
    return line;
  };

  const readValue = (): RedisReply | undefined => {
    if (offset >= buffer.length) return undefined;
    const prefix = String.fromCharCode(buffer[offset]);
    offset += 1;

    if (prefix === "+" || prefix === "-") {
      const line = readLine();
      if (line === null) return undefined;
      if (prefix === "-") throw new Error(line);
      return line;
    }

    if (prefix === ":") {
      const line = readLine();
      if (line === null) return undefined;
      return Number.parseInt(line, 10);
    }

    if (prefix === "$") {
      const lenLine = readLine();
      if (lenLine === null) return undefined;
      const len = Number.parseInt(lenLine, 10);
      if (len === -1) return null;
      if (offset + len + 2 > buffer.length) return undefined;
      const str = buffer.subarray(offset, offset + len).toString("utf8");
      offset += len + 2;
      return str;
    }

    if (prefix === "*") {
      const countLine = readLine();
      if (countLine === null) return undefined;
      const count = Number.parseInt(countLine, 10);
      if (count === -1) return null;
      const items: RedisReply[] = [];
      for (let i = 0; i < count; i += 1) {
        const item = readValue();
        if (item === undefined) return undefined;
        items.push(item);
      }
      return items;
    }

    return undefined;
  };

  while (offset < buffer.length) {
    const startOffset = offset;
    const value = readValue();
    if (value === undefined) {
      offset = startOffset;
      break;
    }
    replies.push(value);
  }

  return { replies, offset };
}

export async function runRedisPipeline(
  commands: ReadonlyArray<ReadonlyArray<string | number>>,
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<RedisReply[] | null> {
  if (commands.length === 0) return [];
  const cfg = parseRedisUrl(env.REDIS_URL);
  if (!cfg) return null;

  const fullBatch: Array<ReadonlyArray<string | number>> = [];
  if (cfg.password) {
    if (cfg.username && cfg.username !== "default") {
      fullBatch.push(["AUTH", cfg.username, cfg.password]);
    } else {
      fullBatch.push(["AUTH", cfg.password]);
    }
  }
  const authOffset = fullBatch.length;
  for (const cmd of commands) {
    fullBatch.push(cmd);
  }
  fullBatch.push(["QUIT"]);

  const payload = fullBatch.map(encodeRespCommand).join("");
  const expectedReplies = fullBatch.length;

  return new Promise((resolve) => {
    let settled = false;
    let chunks: Buffer[] = [];
    let socket: net.Socket | tls.TLSSocket | null = null;

    const finish = (result: RedisReply[] | null) => {
      if (settled) return;
      settled = true;
      socket?.destroy();
      resolve(result);
    };

    const timer = setTimeout(() => finish(null), REDIS_TIMEOUT_MS);

    const onConnect = () => {
      socket?.write(payload);
    };

    socket = cfg.useTls
      ? tls.connect(
          {
            host: cfg.host,
            port: cfg.port,
            servername: cfg.host,
          },
          onConnect,
        )
      : net.connect({ host: cfg.host, port: cfg.port }, onConnect);

    socket.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
      const combined = Buffer.concat(chunks);
      try {
        const { replies } = parseRespReplies(combined);
        if (replies.length >= expectedReplies) {
          clearTimeout(timer);
          finish(replies.slice(authOffset, authOffset + commands.length));
        }
      } catch {
        clearTimeout(timer);
        finish(null);
      }
    });

    socket.on("error", () => {
      clearTimeout(timer);
      finish(null);
    });

    socket.on("end", () => {
      clearTimeout(timer);
      const combined = Buffer.concat(chunks);
      try {
        const { replies } = parseRespReplies(combined);
        if (replies.length >= authOffset + commands.length) {
          finish(replies.slice(authOffset, authOffset + commands.length));
          return;
        }
      } catch {
        // ignore parse failure on premature close
      }
      finish(null);
    });
  });
}

function todayUtcDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function recordStoreOrderEvent(
  event: {
    appSlug: string;
    offerId: string;
    quantity: number;
    walletLabel?: string;
  },
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<void> {
  const qty = Math.max(1, Math.round(event.quantity));
  const dateKey = todayUtcDateKey();
  const commands: Array<ReadonlyArray<string | number>> = [
    ["INCR", "store:stats:orders:total"],
    ["INCR", `store:stats:orders:daily:${dateKey}`],
    ["EXPIRE", `store:stats:orders:daily:${dateKey}`, 60 * 60 * 24 * 45],
    ["ZINCRBY", "store:popular:apps", qty, event.appSlug],
    [
      "ZINCRBY",
      "store:popular:offers",
      qty,
      `${event.appSlug}:${event.offerId}`,
    ],
  ];
  if (event.walletLabel?.trim()) {
    commands.push([
      "HINCRBY",
      "store:stats:wallets",
      event.walletLabel.trim(),
      1,
    ]);
  }
  await runRedisPipeline(commands, env);
}

export async function recordStoreOrderDecision(
  action: "approve" | "reject" | "refund" | "replace",
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<void> {
  await runRedisPipeline(
    [["HINCRBY", "store:stats:decisions", action, 1]],
    env,
  );
}

const SHORT_ORDER_LINK_TTL_SECONDS = 60 * 60 * 24 * 90;

function shortOrderRedisKey(orderId: string): string {
  return `store:order:link:${orderId.trim().toUpperCase()}`;
}

export async function storeShortOrderToken(
  orderId: string,
  token: string,
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<boolean> {
  const cleanId = orderId.trim().toUpperCase();
  const cleanToken = token.trim();
  if (!cleanId || !cleanToken) return false;
  const replies = await runRedisPipeline(
    [
      [
        "SET",
        shortOrderRedisKey(cleanId),
        cleanToken,
        "EX",
        SHORT_ORDER_LINK_TTL_SECONDS,
      ],
    ],
    env,
  );
  return replies?.[0] === "OK";
}

export async function resolveShortOrderToken(
  orderId: string,
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<string | null> {
  const cleanId = orderId.trim().toUpperCase();
  if (!cleanId) return null;
  const replies = await runRedisPipeline(
    [["GET", shortOrderRedisKey(cleanId)]],
    env,
  );
  const raw = replies?.[0];
  return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : null;
}

export async function getTopPopularAppSlugs(
  limit = 11,
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<string[]> {
  const replies = await runRedisPipeline(
    [["ZREVRANGE", "store:popular:apps", 0, Math.max(0, limit - 1)]],
    env,
  );
  const raw = replies?.[0];
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === "string");
}

function parseScoredPairs(reply: RedisReply | undefined): Array<{
  key: string;
  score: number;
}> {
  if (!Array.isArray(reply)) return [];
  const out: Array<{ key: string; score: number }> = [];
  for (let i = 0; i + 1 < reply.length; i += 2) {
    const key = reply[i];
    const scoreRaw = reply[i + 1];
    if (typeof key !== "string") continue;
    const score = Number(scoreRaw ?? 0);
    out.push({ key, score: Number.isFinite(score) ? score : 0 });
  }
  return out;
}

function parseHashMap(reply: RedisReply | undefined): Record<string, number> {
  if (!Array.isArray(reply)) return {};
  const map: Record<string, number> = {};
  for (let i = 0; i + 1 < reply.length; i += 2) {
    const key = reply[i];
    const val = Number(reply[i + 1] ?? 0);
    if (typeof key === "string") {
      map[key] = Number.isFinite(val) ? val : 0;
    }
  }
  return map;
}

export type StoreStatsSummary = {
  connected: boolean;
  totalOrders: number;
  todayOrders: number;
  topApps: Array<{ key: string; score: number }>;
  decisions: Record<string, number>;
  wallets: Record<string, number>;
};

export async function getStoreStatsSummary(
  env: Record<string, string | undefined> = getServerEnv(),
): Promise<StoreStatsSummary> {
  const dateKey = todayUtcDateKey();
  const replies = await runRedisPipeline(
    [
      ["GET", "store:stats:orders:total"],
      ["GET", `store:stats:orders:daily:${dateKey}`],
      ["ZREVRANGE", "store:popular:apps", 0, 9, "WITHSCORES"],
      ["HGETALL", "store:stats:decisions"],
      ["HGETALL", "store:stats:wallets"],
    ],
    env,
  );
  if (!replies) {
    return {
      connected: false,
      totalOrders: 0,
      todayOrders: 0,
      topApps: [],
      decisions: {},
      wallets: {},
    };
  }
  return {
    connected: true,
    totalOrders: Number(replies[0] ?? 0) || 0,
    todayOrders: Number(replies[1] ?? 0) || 0,
    topApps: parseScoredPairs(replies[2]),
    decisions: parseHashMap(replies[3]),
    wallets: parseHashMap(replies[4]),
  };
}
