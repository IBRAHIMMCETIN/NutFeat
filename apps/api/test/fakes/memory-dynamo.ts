/**
 * Testler için bellek içi DynamoDB DocumentClient sahtesi.
 * Yalnızca API'nin kullandığı ifade alt kümesini destekler: Get/Put/Update/Query/TransactWrite,
 * `attribute_exists`, `attribute_not_exists`, `path = :v` koşulları (AND ile) ve `SET path = :v`,
 * `REMOVE path`, `ADD path :n` (sayısal) güncellemeleri.
 * `Scan` bilinçli olarak desteklenmez.
 */
import type { DocumentClientLike } from "../../src/shared/db/dynamo.js";

type Item = Record<string, unknown>;
type Names = Record<string, string> | undefined;
type Values = Record<string, unknown> | undefined;

class AwsLikeError extends Error {
  constructor(name: string, extra: Record<string, unknown> = {}) {
    super(name);
    this.name = name;
    Object.assign(this, extra);
  }
}

const keyOf = (pk: unknown, sk: unknown) => `${String(pk)}\u0000${String(sk)}`;
const clone = <T>(v: T): T => structuredClone(v);

function resolvePath(path: string, names: Names): string[] {
  return path
    .trim()
    .split(".")
    .map((seg) => (seg.startsWith("#") ? (names?.[seg] ?? seg) : seg));
}

function getPath(item: Item | undefined, path: string[]): unknown {
  let cur: unknown = item;
  for (const seg of path) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Item)[seg];
  }
  return cur;
}

function setPath(item: Item, path: string[], value: unknown): void {
  let cur: Item = item;
  path.slice(0, -1).forEach((seg) => {
    const next = cur[seg];
    if (next === null || typeof next !== "object") {
      throw new AwsLikeError("ValidationException", { message: "document path invalid" });
    }
    cur = next as Item;
  });
  cur[path[path.length - 1]!] = value;
}

function evalCondition(
  expr: string | undefined,
  item: Item | undefined,
  names: Names,
  values: Values,
): boolean {
  if (!expr) return true;
  // `OR` alternatifleri, her biri `AND` ile bağlanmış yalın koşullar (parantezsiz).
  return expr.split(/\s+OR\s+/).some((alt) =>
    alt.split(/\s+AND\s+/).every((clause) => {
      const c = clause.trim();
      let m = /^attribute_exists\((.+)\)$/.exec(c);
      if (m) return getPath(item, resolvePath(m[1]!, names)) !== undefined;
      m = /^attribute_not_exists\((.+)\)$/.exec(c);
      if (m) return getPath(item, resolvePath(m[1]!, names)) === undefined;
      m = /^(.+?)\s*=\s*(:\w+)$/.exec(c);
      if (m) return getPath(item, resolvePath(m[1]!, names)) === values?.[m[2]!];
      throw new Error(`Desteklenmeyen koşul: ${c}`);
    }),
  );
}

function applyUpdate(item: Item, expr: string, names: Names, values: Values): void {
  const clauses: Partial<Record<"SET" | "REMOVE" | "ADD", string>> = {};
  const parts = expr
    .trim()
    .split(/\b(SET|REMOVE|ADD)\s+/)
    .slice(1);
  for (let i = 0; i < parts.length; i += 2) {
    clauses[parts[i] as "SET" | "REMOVE" | "ADD"] = parts[i + 1]!.trim();
  }
  if (!clauses.SET && !clauses.REMOVE && !clauses.ADD) {
    throw new Error(`Desteklenmeyen güncelleme: ${expr}`);
  }
  for (const path of clauses.REMOVE?.split(",") ?? []) {
    const segs = resolvePath(path, names);
    const parent = getPath(item, segs.slice(0, -1));
    if (parent && typeof parent === "object") delete (parent as Item)[segs[segs.length - 1]!];
  }
  for (const add of clauses.ADD?.split(",") ?? []) {
    const [path, ref] = add.trim().split(/\s+/);
    const segs = resolvePath(path!, names);
    const current = getPath(item, segs);
    setPath(item, segs, (typeof current === "number" ? current : 0) + Number(values?.[ref!]));
  }
  for (const assignment of clauses.SET?.split(",") ?? []) {
    const [lhs, rhs] = assignment.split("=").map((s) => s.trim());
    if (!lhs || !rhs || !rhs.startsWith(":")) throw new Error(`Desteklenmeyen atama: ${assignment}`);
    setPath(item, resolvePath(lhs, names), clone(values?.[rhs]));
  }
}

export class MemoryDynamo {
  readonly items = new Map<string, Item>();
  readonly commands: { name: string; input: Record<string, unknown> }[] = [];
  /** Bir sonraki çağrıda tetiklenecek yapay hata (ör. eşzamanlılık simülasyonu). */
  failNext: { command: string; error: Error } | null = null;

  seed(...items: Item[]): this {
    for (const it of items) this.items.set(keyOf(it.PK, it.SK), clone(it));
    return this;
  }

  getItem(pk: string, sk: string): Item | undefined {
    const it = this.items.get(keyOf(pk, sk));
    return it ? clone(it) : undefined;
  }

  all(): Item[] {
    return [...this.items.values()].map(clone);
  }

  get client(): DocumentClientLike {
    return { send: (command: unknown) => this.send(command) } as unknown as DocumentClientLike;
  }

  private async send(command: unknown): Promise<unknown> {
    const name = (command as { constructor: { name: string } }).constructor.name;
    const input = (command as { input: Record<string, unknown> }).input;
    this.commands.push({ name, input: clone(input) });
    if (this.failNext && this.failNext.command === name) {
      const { error } = this.failNext;
      this.failNext = null;
      throw error;
    }
    switch (name) {
      case "GetCommand":
        return this.get(input);
      case "PutCommand":
        return this.put(input);
      case "UpdateCommand":
        return this.update(input);
      case "QueryCommand":
        return this.query(input);
      case "TransactWriteCommand":
        return this.transact(input);
      case "BatchGetCommand": {
        const req = input.RequestItems as Record<string, { Keys: Item[] }>;
        const [table, { Keys }] = Object.entries(req)[0]!;
        const found = Keys.map((k) => this.items.get(keyOf(k.PK, k.SK))).filter((i): i is Item => !!i);
        return { Responses: { [table]: found.map(clone) }, UnprocessedKeys: {} };
      }
      case "DeleteCommand": {
        const key = input.Key as Item;
        this.items.delete(keyOf(key.PK, key.SK));
        return {};
      }
      default:
        throw new Error(`MemoryDynamo desteklemiyor: ${name}`);
    }
  }

  private get(input: Item) {
    const key = input.Key as Item;
    const it = this.items.get(keyOf(key.PK, key.SK));
    return { Item: it ? clone(it) : undefined };
  }

  private checkPut(input: Item): boolean {
    const item = input.Item as Item;
    const existing = this.items.get(keyOf(item.PK, item.SK));
    return evalCondition(
      input.ConditionExpression as string | undefined,
      existing,
      input.ExpressionAttributeNames as Names,
      input.ExpressionAttributeValues as Values,
    );
  }

  private doPut(input: Item) {
    const item = input.Item as Item;
    this.items.set(keyOf(item.PK, item.SK), clone(item));
  }

  private put(input: Item) {
    if (!this.checkPut(input)) throw new AwsLikeError("ConditionalCheckFailedException");
    this.doPut(input);
    return {};
  }

  private checkUpdate(input: Item): boolean {
    const key = input.Key as Item;
    return evalCondition(
      input.ConditionExpression as string | undefined,
      this.items.get(keyOf(key.PK, key.SK)),
      input.ExpressionAttributeNames as Names,
      input.ExpressionAttributeValues as Values,
    );
  }

  private doUpdate(input: Item): Item {
    const key = input.Key as Item;
    const k = keyOf(key.PK, key.SK);
    const item = clone(this.items.get(k) ?? { ...key });
    applyUpdate(
      item,
      input.UpdateExpression as string,
      input.ExpressionAttributeNames as Names,
      input.ExpressionAttributeValues as Values,
    );
    this.items.set(k, item);
    return clone(item);
  }

  private update(input: Item) {
    if (!this.checkUpdate(input)) throw new AwsLikeError("ConditionalCheckFailedException");
    const key = input.Key as Item;
    const before = this.items.get(keyOf(key.PK, key.SK));
    const old = before ? clone(before) : undefined;
    const updated = this.doUpdate(input);
    if (input.ReturnValues === "UPDATED_OLD") return { Attributes: old };
    return { Attributes: input.ReturnValues === "ALL_NEW" ? updated : undefined };
  }

  private query(input: Item) {
    const names = input.ExpressionAttributeNames as Record<string, string>;
    const values = input.ExpressionAttributeValues as Record<string, unknown>;
    const expr = input.KeyConditionExpression as string;
    const pkAttr = names["#pk"]!;
    const skAttr = input.IndexName === "GSI1" ? "GSI1SK" : "SK";

    let matched = [...this.items.values()].filter(
      (it) => it[pkAttr] === values[":pk"] && it[skAttr] !== undefined,
    );
    if (expr.includes("begins_with")) {
      matched = matched.filter((it) => String(it[skAttr]).startsWith(String(values[":sk"])));
    } else if (expr.includes("BETWEEN")) {
      matched = matched.filter(
        (it) =>
          String(it[skAttr]) >= String(values[":skFrom"]) && String(it[skAttr]) <= String(values[":skTo"]),
      );
    } else if (values[":sk"] !== undefined) {
      matched = matched.filter((it) => it[skAttr] === values[":sk"]);
    }

    const sortKey = (it: Item) => `${String(it[skAttr])}\u0000${String(it.PK)}\u0000${String(it.SK)}`;
    matched.sort((a, b) => (sortKey(a) < sortKey(b) ? -1 : sortKey(a) > sortKey(b) ? 1 : 0));
    if (input.ScanIndexForward === false) matched.reverse();

    const start = input.ExclusiveStartKey as Item | undefined;
    if (start) {
      const idx = matched.findIndex((it) => it.PK === start.PK && it.SK === start.SK);
      matched = idx >= 0 ? matched.slice(idx + 1) : [];
    }

    const limit = Number(input.Limit);
    const page = matched.slice(0, limit);
    const last = page[page.length - 1];
    const hasMore = matched.length > limit && last !== undefined;
    const lastKey = hasMore
      ? input.IndexName === "GSI1"
        ? { GSI1PK: last.GSI1PK, GSI1SK: last.GSI1SK, PK: last.PK, SK: last.SK }
        : { PK: last.PK, SK: last.SK }
      : undefined;
    if (input.Select === "COUNT") return { Count: page.length, LastEvaluatedKey: lastKey };
    return { Items: page.map(clone), LastEvaluatedKey: lastKey };
  }

  private transact(input: Item) {
    const ops = input.TransactItems as Item[];
    const reasons = ops.map((op) => {
      let ok = true;
      if (op.Put) ok = this.checkPut(op.Put as Item);
      else if (op.Update) ok = this.checkUpdate(op.Update as Item);
      else if (op.ConditionCheck) ok = this.checkUpdate(op.ConditionCheck as Item);
      return { Code: ok ? "None" : "ConditionalCheckFailed" };
    });
    if (reasons.some((r) => r.Code !== "None")) {
      throw new AwsLikeError("TransactionCanceledException", { CancellationReasons: reasons });
    }
    for (const op of ops) {
      if (op.Put) this.doPut(op.Put as Item);
      else if (op.Update) this.doUpdate(op.Update as Item);
      else if (op.Delete) {
        const key = (op.Delete as Item).Key as Item;
        this.items.delete(keyOf(key.PK, key.SK));
      }
    }
    return {};
  }
}
