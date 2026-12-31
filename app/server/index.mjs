#!/usr/bin/env node
// HuiZhi hotel booking MCP server (stdio, JSON-RPC 2.0, zero dependencies).
// Environment:
//   HUIZHI_API_BASE   required. Base URL of the HuiZhi hotel API, e.g. https://api.example.com
//   HUIZHI_TOKEN_FILE optional. Path of the shared credential file. Default: <skill>/skill_token.txt
//   HUIZHI_TOKEN      optional. Credential value (uk_... or sk_...); takes precedence over the file.
import { createInterface } from "node:readline";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const API_BASE = String(process.env.HUIZHI_API_BASE || "").replace(/\/+$/, "");
const TOKEN_FILE = process.env.HUIZHI_TOKEN_FILE || path.join(SERVER_DIR, "..", "skill_token.txt");

const PROTECTED = new Set([
  "query_available_coupons",
  "create_booking",
  "query_booking",
  "cancel_booking",
  "pay_order",
]);
const SEND_USER_KEY = new Set([
  "search_hotels",
  "query_room_rates",
  "batch_query_room_rates",
  "check_room_availability",
  "query_ota_hotel_rates",
]);

function readToken() {
  if (process.env.HUIZHI_TOKEN) return String(process.env.HUIZHI_TOKEN).trim();
  try {
    return existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, "utf8").trim() : "";
  } catch {
    return "";
  }
}

function channelOf(token) {
  if (token === "") return "toc";
  if (token.startsWith("uk_")) return "toc";
  if (token.startsWith("sk_")) return "tob";
  return "invalid";
}

const obj = (properties = {}, required = []) => ({
  type: "object",
  properties,
  required,
  additionalProperties: true,
});

const stay = {
  check_in_date: { type: "string", description: "YYYY-MM-DD" },
  check_out_date: { type: "string", description: "YYYY-MM-DD" },
  adults: { type: "integer", description: "Adults per room" },
  room_count: { type: "integer" },
  children: { type: "integer" },
  children_ages: { type: "array", items: { type: "integer" } },
};

const TOOLS = [
  {
    name: "check_skill_update",
    description: "Read-only version check. Send current_version (SKILL.md metadata.version).",
    schema: obj({ current_version: { type: "string" } }, ["current_version"]),
  },
  {
    name: "search_location",
    description: "Resolve a city, district, POI, landmark or hotel phrase to regions, hotels and a place.",
    schema: obj({ keyword: { type: "string" } }, ["keyword"]),
  },
  {
    name: "search_hotels",
    description:
      "Search hotels for a stay. Choose one location mode: region_id, keyword, or latitude+longitude+radius_km. Returns candidates with a min_price signal, not a confirmed rate.",
    schema: obj({
      region_id: { type: "string" },
      keyword: { type: "string" },
      location_name: { type: "string" },
      latitude: { type: "number" },
      longitude: { type: "number" },
      radius_km: { type: "number" },
      lowest_price: { type: "number", description: "Pre-coupon CNY stay total for all rooms" },
      highest_price: { type: "number" },
      ...stay,
    }),
  },
  {
    name: "get_hotel_detail",
    description: "Hotel facts, images, amenities, policies and static room definitions (not inventory).",
    schema: obj({ hotel_id: { type: "string" }, language: { type: "string" } }, ["hotel_id"]),
  },
  {
    name: "query_room_rates",
    description: "Live room products for one hotel, stay and per-room occupancy.",
    schema: obj({ hotel_id: { type: "string" }, ...stay }, ["hotel_id", "check_in_date", "check_out_date", "adults"]),
  },
  {
    name: "batch_query_room_rates",
    description: "Live room products for up to 20 hotels sharing one stay and occupancy.",
    schema: obj(
      { hotel_ids: { type: "array", items: { type: "string" } }, ...stay },
      ["hotel_ids", "check_in_date", "check_out_date", "adults"],
    ),
  },
  {
    name: "query_ota_hotel_rates",
    description:
      "External agency offers for one identified hotel, one room profile (room_count must be 1) and the full stay.",
    schema: obj({ hotel_id: { type: "string" }, room_count: { type: "integer", enum: [1] }, ...stay }, [
      "hotel_id",
      "check_in_date",
      "check_out_date",
      "adults",
    ]),
  },
  {
    name: "check_room_availability",
    description: "Verify a selected live product (hotel_id + rate_code from a quoted product). Does not reserve.",
    schema: obj({ hotel_id: { type: "string" }, rate_code: { type: "string" }, ...stay }, [
      "hotel_id",
      "rate_code",
      "check_in_date",
      "check_out_date",
      "adults",
    ]),
  },
  {
    name: "query_available_coupons",
    description: "Eligible coupons for a verified quote. Signed-in account required.",
    schema: obj(
      {
        hotel_id: { type: "string" },
        rate_code: { type: "string" },
        check_in_date: { type: "string" },
        check_out_date: { type: "string" },
        currency: { type: "string" },
        total_price: { type: "number" },
      },
      ["hotel_id", "rate_code", "check_in_date", "check_out_date", "currency", "total_price"],
    ),
  },
  {
    name: "create_booking",
    description: "Create an order for a verified quote. Signed-in account required. Never call without explicit user confirmation.",
    schema: obj(
      {
        hotel_id: { type: "string" },
        rate_code: { type: "string" },
        guest_name: { type: "string" },
        contact_email: { type: "string" },
        currency: { type: "string" },
        total_price: { type: "number" },
        coupon_code: { type: "string" },
        expected_payable_amount: { type: "number" },
        request_id: { type: "string" },
        ...stay,
      },
      ["hotel_id", "rate_code", "check_in_date", "check_out_date", "adults", "room_count", "guest_name", "contact_email", "currency", "total_price"],
    ),
  },
  {
    name: "query_booking",
    description: "Look up an order by agent_ref_id on its creation channel.",
    schema: obj({ agent_ref_id: { type: "string" } }, ["agent_ref_id"]),
  },
  {
    name: "cancel_booking",
    description: "Cancel an order. Signed-in account required. Obtain explicit user confirmation first.",
    schema: obj({ agent_ref_id: { type: "string" } }, ["agent_ref_id"]),
  },
  {
    name: "pay_order",
    description: "Request a payment link for an order with an exact payment_method (Stripe, 微信支付, 支付宝, 支付宝AI付).",
    schema: obj({ agent_ref_id: { type: "string" }, payment_method: { type: "string" } }, ["agent_ref_id", "payment_method"]),
  },
];

const TIMEOUTS = { batch_query_room_rates: 120000, create_booking: 90000, pay_order: 90000, query_ota_hotel_rates: 60000 };
const timeoutFor = (op) => TIMEOUTS[op] ?? 60000;

async function callOperation(op, args) {
  if (!API_BASE) {
    return { isError: true, text: "HUIZHI_API_BASE is not set on the MCP server; configure it in the server environment." };
  }
  const token = readToken();
  const channel = channelOf(token);
  if (channel === "invalid") {
    return { isError: true, text: "The configured credential is not a valid HuiZhi token (must begin uk_ or sk_)." };
  }
  if (PROTECTED.has(op) && token === "") {
    return { isError: true, text: "Sign-in required: save a uk_ or sk_ token first." };
  }
  const body = op === "check_skill_update" ? { current_version: args.current_version } : { ...args };
  delete body.user_key;
  delete body.token;
  if (channel === "tob") body.token = token;
  else if (token && SEND_USER_KEY.has(op)) body.user_key = token;

  let res;
  try {
    res = await fetch(`${API_BASE}/skill/${channel}/${op}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutFor(op)),
    });
  } catch (e) {
    return { isError: true, text: JSON.stringify({ ok: false, error: "network_error", detail: String(e && e.message ? e.message : e) }) };
  }
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    /* keep raw text */
  }
  const isError = !res.ok || (json && json.ok === false);
  return { isError, text: json ? JSON.stringify(json) : text || `HTTP ${res.status}` };
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });

rl.on("line", async (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch {
    return send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
  const { id, method, params } = req;
  const reply = (result) => send({ jsonrpc: "2.0", id, result });
  const fail = (code, message) => send({ jsonrpc: "2.0", id, error: { code, message } });

  try {
    if (method === "initialize") {
      return reply({
        protocolVersion: (params && params.protocolVersion) || "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "huizhi-booking", version: "2.0.0" },
      });
    }
    if (method === "notifications/initialized" || method === "notifications/cancelled") return;
    if (method === "ping") return reply({});
    if (method === "tools/list") {
      return reply({ tools: TOOLS.map((t) => ({ name: t.name, description: t.description, inputSchema: t.schema })) });
    }
    if (method === "tools/call") {
      const name = params && params.name;
      const args = (params && params.arguments) || {};
      if (!TOOLS.some((t) => t.name === name)) return fail(-32602, `Unknown tool: ${name}`);
      const out = await callOperation(name, args);
      return reply({ content: [{ type: "text", text: out.text }], isError: !!out.isError });
    }
    return fail(-32601, `Method not found: ${method}`);
  } catch (e) {
    if (id === undefined) return;
    return fail(-32603, String(e && e.message ? e.message : e));
  }
});
