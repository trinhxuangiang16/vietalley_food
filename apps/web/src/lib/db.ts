import fs from "fs";
import path from "path";
import mysql, { Pool, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import type { DrynessId, FlavorId, PaymentMode, ShippingMethodId } from "./catalog";

export interface UserRecord {
  id: number;
  email: string;
  password_hash: string;
  full_name: string;
  address: string;
  default_phone: string | null;
  fb_psid: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: number;
  order_code: number;
  display_code: string;
  user_id: number;
  recipient_name: string;
  recipient_phone: string;
  shipping_address: string;
  shipping_method: ShippingMethodId;
  edition_id: string;
  flavor_id: FlavorId;
  dryness_id: DrynessId;
  quantity: number;
  unit_price_vnd: number;
  total_amount_vnd: number;
  payment_mode: PaymentMode;
  required_pay_vnd: number;
  paid_amount_vnd: number;
  cod_remaining_vnd: number;
  payment_status: "PENDING" | "PARTIAL_PAYMENT" | "DEPOSIT_PAID" | "PAID_FULL" | "CANCELLED";
  fulfillment_status: "AWAITING_PAYMENT" | "MAKING_BATCH" | "HANDED_TO_CARRIER" | "DELIVERED";
  is_locked: number;
  payos_checkout_url: string | null;
  payos_qr_code: string | null;
  payos_payment_link_id: string | null;
  fb_psid: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  customer_note: string | null;
  paid_at: string | null;
  created_at: string;
  latest_tx_ref?: string | null;
}

export interface PaymentTransactionRecord {
  id: number;
  order_id: number;
  gateway: "payos" | "sepay";
  gateway_reference: string;
  amount_vnd: number;
  currency: string;
  counter_account_name: string | null;
  counter_account_number: string | null;
  raw_payload: Record<string, unknown>;
  verified_signature: number;
  fe_notified: number;
  fb_notified: number;
  email_notified: number;
  telegram_notified: number;
  received_at: string;
}

export interface MessengerSessionRecord {
  fb_psid: string;
  handoff_to_human: number;
  handoff_reason: string | null;
  messages_json: Array<{ role: "user" | "assistant"; content: string; at: string }>;
}

const globalForDb = globalThis as unknown as {
  mysqlPool?: Pool;
};

export function isMysqlConfigured(): boolean {
  const pwd = process.env.MYSQL_PASSWORD;
  return Boolean(
    process.env.MYSQL_HOST &&
      process.env.MYSQL_USER &&
      pwd &&
      pwd !== "YOUR_MYSQL_PASSWORD"
  );
}

function getPool(): Pool {
  if (!globalForDb.mysqlPool) {
    globalForDb.mysqlPool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || 3306),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD,
      database: process.env.MYSQL_DATABASE || "vietalley_food",
      ssl:
        process.env.MYSQL_SSL === "false"
          ? undefined
          : { rejectUnauthorized: false },
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
    });
  }
  return globalForDb.mysqlPool;
}

// Local JSON store used ONLY when Azure MySQL env vars are not yet filled in local dev.
interface LocalStoreData {
  seq: { user: number; order: number; tx: number; inquiry: number };
  users: UserRecord[];
  orders: OrderRecord[];
  transactions: PaymentTransactionRecord[];
  messengerSessions: Record<string, MessengerSessionRecord>;
  suppressedEmails: string[];
  b2bInquiries: Array<Record<string, unknown>>;
}

function getLocalStorePath(): string {
  return path.join(process.cwd(), ".local-dev-store.json");
}

function readLocalStore(): LocalStoreData {
  const storePath = getLocalStorePath();
  if (!fs.existsSync(storePath)) {
    return {
      seq: { user: 1, order: 1, tx: 1, inquiry: 1 },
      users: [],
      orders: [],
      transactions: [],
      messengerSessions: {},
      suppressedEmails: [],
      b2bInquiries: [],
    };
  }
  return JSON.parse(fs.readFileSync(storePath, "utf8")) as LocalStoreData;
}

function writeLocalStore(data: LocalStoreData): void {
  fs.writeFileSync(getLocalStorePath(), JSON.stringify(data, null, 2), "utf8");
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return store.users.find((u) => u.email === normalized) || null;
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    "SELECT * FROM users WHERE email = ? LIMIT 1",
    [normalized]
  );
  return (rows[0] as UserRecord) || null;
}

export async function findUserById(id: number): Promise<UserRecord | null> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return store.users.find((u) => u.id === id) || null;
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    "SELECT * FROM users WHERE id = ? LIMIT 1",
    [id]
  );
  return (rows[0] as UserRecord) || null;
}

export async function createUser(input: {
  email: string;
  password_hash: string;
  full_name: string;
  address: string;
  default_phone?: string | null;
  fb_psid?: string | null;
}): Promise<UserRecord> {
  const normalized = input.email.trim().toLowerCase();
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const record: UserRecord = {
      id: store.seq.user++,
      email: normalized,
      password_hash: input.password_hash,
      full_name: input.full_name.trim(),
      address: input.address.trim(),
      default_phone: input.default_phone || null,
      fb_psid: input.fb_psid || null,
      created_at: new Date().toISOString(),
    };
    store.users.push(record);
    writeLocalStore(store);
    return record;
  }

  const [result] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO users (email, password_hash, full_name, address, default_phone, fb_psid)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      normalized,
      input.password_hash,
      input.full_name.trim(),
      input.address.trim(),
      input.default_phone || null,
      input.fb_psid || null,
    ]
  );
  const created = await findUserById(result.insertId);
  if (!created) throw new Error("Failed to load created user");
  return created;
}

export async function linkUserFbPsid(userId: number, fbPsid: string): Promise<void> {
  if (!fbPsid) return;
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const u = store.users.find((item) => item.id === userId);
    if (u) {
      u.fb_psid = fbPsid;
      writeLocalStore(store);
    }
    return;
  }
  await getPool().execute("UPDATE users SET fb_psid = ? WHERE id = ?", [
    fbPsid,
    userId,
  ]);
}

export async function createOrder(
  input: Omit<
    OrderRecord,
    "id" | "paid_amount_vnd" | "payment_status" | "fulfillment_status" | "is_locked" | "paid_at" | "created_at"
  >
): Promise<OrderRecord> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const order: OrderRecord = {
      ...input,
      id: store.seq.order++,
      paid_amount_vnd: 0,
      payment_status: "PENDING",
      fulfillment_status: "AWAITING_PAYMENT",
      is_locked: 0,
      paid_at: null,
      created_at: new Date().toISOString(),
    };
    store.orders.unshift(order);
    writeLocalStore(store);
    return order;
  }

  const [result] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO orders (
      order_code, display_code, user_id, recipient_name, recipient_phone,
      shipping_address, shipping_method, edition_id, flavor_id, dryness_id,
      quantity, unit_price_vnd, total_amount_vnd, payment_mode, required_pay_vnd,
      cod_remaining_vnd, payos_checkout_url, payos_qr_code, payos_payment_link_id,
      fb_psid, utm_source, utm_campaign, customer_note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.order_code,
      input.display_code,
      input.user_id,
      input.recipient_name,
      input.recipient_phone,
      input.shipping_address,
      input.shipping_method,
      input.edition_id,
      input.flavor_id,
      input.dryness_id,
      input.quantity,
      input.unit_price_vnd,
      input.total_amount_vnd,
      input.payment_mode,
      input.required_pay_vnd,
      input.cod_remaining_vnd,
      input.payos_checkout_url,
      input.payos_qr_code,
      input.payos_payment_link_id,
      input.fb_psid,
      input.utm_source,
      input.utm_campaign,
      input.customer_note,
    ]
  );

  const [rows] = await getPool().execute<RowDataPacket[]>(
    "SELECT * FROM orders WHERE id = ? LIMIT 1",
    [result.insertId]
  );
  return rows[0] as OrderRecord;
}

export async function findOrderByCode(orderCode: number): Promise<OrderRecord | null> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const order = store.orders.find((o) => o.order_code === orderCode) || null;
    if (!order) return null;
    const latestTx = store.transactions.find((t) => t.order_id === order.id);
    return { ...order, latest_tx_ref: latestTx?.gateway_reference || null };
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT o.*,
      (SELECT pt.gateway_reference FROM payment_transactions pt WHERE pt.order_id = o.id ORDER BY pt.id DESC LIMIT 1) AS latest_tx_ref
     FROM orders o WHERE o.order_code = ? LIMIT 1`,
    [orderCode]
  );
  return (rows[0] as OrderRecord) || null;
}

export async function listOrdersForUser(userId: number): Promise<OrderRecord[]> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return store.orders
      .filter((o) => o.user_id === userId)
      .map((o) => {
        const tx = store.transactions.find((t) => t.order_id === o.id);
        return { ...o, latest_tx_ref: tx?.gateway_reference || null };
      });
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT o.*,
      (SELECT pt.gateway_reference FROM payment_transactions pt WHERE pt.order_id = o.id ORDER BY pt.id DESC LIMIT 1) AS latest_tx_ref
     FROM orders o
     WHERE o.user_id = ?
     ORDER BY o.created_at DESC`,
    [userId]
  );
  return rows as OrderRecord[];
}

/**
 * Records a verified payment transaction and LOCKS the order (is_locked = 1)
 * so customers cannot edit or delete paid orders.
 */
export async function recordVerifiedPayment(input: {
  orderCode: number;
  gateway: "payos" | "sepay";
  gatewayReference: string;
  amountVnd: number;
  counterAccountName?: string | null;
  counterAccountNumber?: string | null;
  rawPayload: Record<string, unknown>;
  verifiedSignature: boolean;
}): Promise<{
  order: OrderRecord | null;
  alreadyProcessed: boolean;
  sufficient: boolean;
}> {
  const order = await findOrderByCode(input.orderCode);
  if (!order) {
    return { order: null, alreadyProcessed: false, sufficient: false };
  }

  const newPaidTotal = order.paid_amount_vnd + input.amountVnd;
  const sufficient = newPaidTotal >= order.required_pay_vnd;
  const nextPaymentStatus: OrderRecord["payment_status"] = !sufficient
    ? "PARTIAL_PAYMENT"
    : newPaidTotal >= order.total_amount_vnd
    ? "PAID_FULL"
    : "DEPOSIT_PAID";
  const nextFulfillmentStatus: OrderRecord["fulfillment_status"] = sufficient
    ? "MAKING_BATCH"
    : "AWAITING_PAYMENT";
  const nextCodRemaining = Math.max(0, order.total_amount_vnd - newPaidTotal);

  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const dup = store.transactions.find(
      (t) =>
        t.gateway === input.gateway &&
        t.gateway_reference === input.gatewayReference
    );
    if (dup) {
      return { order, alreadyProcessed: true, sufficient: order.is_locked === 1 };
    }
    const tx: PaymentTransactionRecord = {
      id: store.seq.tx++,
      order_id: order.id,
      gateway: input.gateway,
      gateway_reference: input.gatewayReference,
      amount_vnd: input.amountVnd,
      currency: "VND",
      counter_account_name: input.counterAccountName || null,
      counter_account_number: input.counterAccountNumber || null,
      raw_payload: input.rawPayload,
      verified_signature: input.verifiedSignature ? 1 : 0,
      fe_notified: 1,
      fb_notified: 0,
      email_notified: 0,
      telegram_notified: 0,
      received_at: new Date().toISOString(),
    };
    store.transactions.unshift(tx);

    const target = store.orders.find((o) => o.id === order.id);
    if (target) {
      target.paid_amount_vnd = newPaidTotal;
      target.cod_remaining_vnd = nextCodRemaining;
      target.payment_status = nextPaymentStatus;
      target.fulfillment_status = nextFulfillmentStatus;
      if (sufficient) {
        target.is_locked = 1;
        target.paid_at = new Date().toISOString();
      }
      target.latest_tx_ref = input.gatewayReference;
    }
    writeLocalStore(store);
    return {
      order: target || order,
      alreadyProcessed: false,
      sufficient,
    };
  }

  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.execute<RowDataPacket[]>(
      "SELECT id FROM payment_transactions WHERE gateway = ? AND gateway_reference = ? LIMIT 1",
      [input.gateway, input.gatewayReference]
    );
    if (existing.length > 0) {
      await conn.rollback();
      return { order, alreadyProcessed: true, sufficient: order.is_locked === 1 };
    }

    await conn.execute(
      `INSERT INTO payment_transactions (
        order_id, gateway, gateway_reference, amount_vnd, counter_account_name,
        counter_account_number, raw_payload, verified_signature
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id,
        input.gateway,
        input.gatewayReference,
        input.amountVnd,
        input.counterAccountName || null,
        input.counterAccountNumber || null,
        JSON.stringify(input.rawPayload),
        input.verifiedSignature ? 1 : 0,
      ]
    );

    await conn.execute(
      `UPDATE orders
       SET paid_amount_vnd = ?,
           cod_remaining_vnd = ?,
           payment_status = ?,
           fulfillment_status = ?,
           is_locked = IF(?, 1, is_locked),
           paid_at = IF(? AND paid_at IS NULL, NOW(), paid_at)
       WHERE id = ?`,
      [
        newPaidTotal,
        nextCodRemaining,
        nextPaymentStatus,
        nextFulfillmentStatus,
        sufficient ? 1 : 0,
        sufficient ? 1 : 0,
        order.id,
      ]
    );
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  const updated = await findOrderByCode(input.orderCode);
  return { order: updated, alreadyProcessed: false, sufficient };
}

export async function markTransactionNotifications(
  gatewayReference: string,
  flags: { fb?: boolean; email?: boolean; telegram?: boolean }
): Promise<void> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const tx = store.transactions.find(
      (t) => t.gateway_reference === gatewayReference
    );
    if (tx) {
      if (flags.fb) tx.fb_notified = 1;
      if (flags.email) tx.email_notified = 1;
      if (flags.telegram) tx.telegram_notified = 1;
      writeLocalStore(store);
    }
    return;
  }

  await getPool().execute(
    `UPDATE payment_transactions
     SET fb_notified = IF(?, 1, fb_notified),
         email_notified = IF(?, 1, email_notified),
         telegram_notified = IF(?, 1, telegram_notified)
     WHERE gateway_reference = ?`,
    [
      flags.fb ? 1 : 0,
      flags.email ? 1 : 0,
      flags.telegram ? 1 : 0,
      gatewayReference,
    ]
  );
}

export async function getMessengerSession(
  fbPsid: string
): Promise<MessengerSessionRecord> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    return (
      store.messengerSessions[fbPsid] || {
        fb_psid: fbPsid,
        handoff_to_human: 0,
        handoff_reason: null,
        messages_json: [],
      }
    );
  }
  const [rows] = await getPool().execute<RowDataPacket[]>(
    "SELECT * FROM messenger_sessions WHERE fb_psid = ? LIMIT 1",
    [fbPsid]
  );
  if (!rows[0]) {
    return {
      fb_psid: fbPsid,
      handoff_to_human: 0,
      handoff_reason: null,
      messages_json: [],
    };
  }
  const raw = rows[0].messages_json;
  return {
    fb_psid: fbPsid,
    handoff_to_human: Number(rows[0].handoff_to_human || 0),
    handoff_reason: rows[0].handoff_reason || null,
    messages_json: typeof raw === "string" ? JSON.parse(raw) : raw || [],
  };
}

export async function saveMessengerSession(
  session: MessengerSessionRecord
): Promise<void> {
  const trimmed = session.messages_json.slice(-12);
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    store.messengerSessions[session.fb_psid] = {
      ...session,
      messages_json: trimmed,
    };
    writeLocalStore(store);
    return;
  }

  await getPool().execute(
    `INSERT INTO messenger_sessions (fb_psid, handoff_to_human, handoff_reason, messages_json, last_message_at)
     VALUES (?, ?, ?, ?, NOW())
     ON DUPLICATE KEY UPDATE
       handoff_to_human = VALUES(handoff_to_human),
       handoff_reason = VALUES(handoff_reason),
       messages_json = VALUES(messages_json),
       last_message_at = NOW()`,
    [
      session.fb_psid,
      session.handoff_to_human,
      session.handoff_reason,
      JSON.stringify(trimmed),
    ]
  );
}

export async function recordUnsubscribeByToken(token: string): Promise<string | null> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    if (!store.suppressedEmails.includes(token)) {
      store.suppressedEmails.push(token);
      writeLocalStore(store);
    }
    return token;
  }

  const [rows] = await getPool().execute<RowDataPacket[]>(
    "SELECT public_email FROM b2b_leads WHERE unsubscribe_token = ? LIMIT 1",
    [token]
  );
  const email = rows[0]?.public_email as string | undefined;
  if (!email) return null;

  await getPool().execute(
    "UPDATE b2b_leads SET email_status = 'UNSUBSCRIBED' WHERE unsubscribe_token = ?",
    [token]
  );
  await getPool().execute(
    "INSERT IGNORE INTO email_suppression_list (email, reason) VALUES (?, 'user_unsubscribed')",
    [email.toLowerCase()]
  );
  return email;
}

export async function createB2BInquiry(input: {
  company_name: string;
  contact_name: string;
  phone: string;
  email?: string;
  estimated_boxes: number;
  target_delivery_date?: string;
  flavor_preference?: string;
  note?: string;
}): Promise<number> {
  if (!isMysqlConfigured()) {
    const store = readLocalStore();
    const id = store.seq.inquiry++;
    store.b2bInquiries.unshift({
      id,
      ...input,
      created_at: new Date().toISOString(),
    });
    writeLocalStore(store);
    return id;
  }

  const [result] = await getPool().execute<ResultSetHeader>(
    `INSERT INTO b2b_inquiries (
      company_name, contact_name, phone, email, estimated_boxes,
      target_delivery_date, flavor_preference, note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.company_name,
      input.contact_name,
      input.phone,
      input.email || null,
      input.estimated_boxes,
      input.target_delivery_date || null,
      input.flavor_preference || null,
      input.note || null,
    ]
  );
  return result.insertId;
}

export async function recordUtmClick(input: {
  utm_source: string;
  utm_campaign?: string;
  utm_content?: string;
  landing_path?: string;
}): Promise<void> {
  if (!isMysqlConfigured()) return;
  await getPool().execute(
    `INSERT INTO utm_clicks (utm_source, utm_campaign, utm_content, landing_path)
     VALUES (?, ?, ?, ?)`,
    [
      input.utm_source.slice(0, 64),
      (input.utm_campaign || "general").slice(0, 100),
      input.utm_content ? input.utm_content.slice(0, 120) : null,
      (input.landing_path || "/").slice(0, 255),
    ]
  );
}
