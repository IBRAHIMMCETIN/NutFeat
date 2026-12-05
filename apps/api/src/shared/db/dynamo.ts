import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  BatchGetCommand,
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
  type DeleteCommandInput,
  type PutCommandInput,
  type TransactWriteCommandInput,
  type UpdateCommandInput,
} from "@aws-sdk/lib-dynamodb";
import type { AppConfig } from "../config.js";
import { decodeCursor, encodeCursor, type DynamoKey } from "./cursor.js";

export type Item = Record<string, unknown>;

/** Yalnızca `send` kullanılır; testlerde sahte istemci enjekte edilir. */
export type DocumentClientLike = Pick<DynamoDBDocumentClient, "send">;

export const MAX_PAGE_SIZE = 100;

export interface QueryOptions {
  /** `undefined` → ana tablo (PK/SK), `"GSI1"` → GSI1PK/GSI1SK. */
  index?: "GSI1";
  partition: string;
  sortKey?: { beginsWith: string } | { between: [string, string] } | { equals: string };
  /** Zorunlu sayfa boyutu (1–100); sınırsız sorgu yoktur. */
  limit: number;
  cursor?: string | null;
  scanForward?: boolean;
  consistentRead?: boolean;
}

export interface Page<T = Item> {
  items: T[];
  nextCursor: string | null;
}

type TransactItem = NonNullable<TransactWriteCommandInput["TransactItems"]>[number];

/** TableName'i DB katmanı ekler; çağıranlar tablo adı vermez. */
export type TransactItemInput =
  | { Put: Omit<NonNullable<TransactItem["Put"]>, "TableName"> }
  | { Update: Omit<NonNullable<TransactItem["Update"]>, "TableName"> }
  | { Delete: Omit<NonNullable<TransactItem["Delete"]>, "TableName"> }
  | { ConditionCheck: Omit<NonNullable<TransactItem["ConditionCheck"]>, "TableName"> };

const KEY_ATTRS = {
  table: { pk: "PK", sk: "SK" },
  GSI1: { pk: "GSI1PK", sk: "GSI1SK" },
} as const;

/**
 * DynamoDB single-table sarmalayıcısı.
 * Kural: `Scan` kasıtlı olarak sunulmaz; tüm okumalar PK/SK veya GSI1 üzerinden sayfalı yapılır.
 */
export class Db {
  constructor(
    private readonly client: DocumentClientLike,
    readonly tableName: string,
  ) {}

  /** Birden çok anahtarı tek seferde okur (100'lük parçalar, işlenmeyenler yeniden denenir). */
  async batchGet<T = Item>(keys: readonly { PK: string; SK: string }[]): Promise<T[]> {
    const unique = [...new Map(keys.map((k) => [`${k.PK}\u0000${k.SK}`, k])).values()];
    const out: T[] = [];
    for (let i = 0; i < unique.length; i += 100) {
      let pending: Record<string, unknown>[] = unique.slice(i, i + 100);
      for (let attempt = 0; pending.length > 0 && attempt < 5; attempt++) {
        const res = await this.client.send(
          new BatchGetCommand({ RequestItems: { [this.tableName]: { Keys: pending } } }),
        );
        out.push(...((res.Responses?.[this.tableName] ?? []) as T[]));
        pending = (res.UnprocessedKeys?.[this.tableName]?.Keys ?? []) as Record<string, unknown>[];
      }
      if (pending.length > 0) throw new Error("BatchGet işlenemeyen anahtarlar bıraktı");
    }
    return out;
  }

  async get<T = Item>(
    key: { PK: string; SK: string },
    options: { consistentRead?: boolean } = {},
  ): Promise<T | null> {
    const res = await this.client.send(
      new GetCommand({ TableName: this.tableName, Key: key, ConsistentRead: options.consistentRead }),
    );
    return (res.Item as T | undefined) ?? null;
  }

  async exists(key: { PK: string; SK: string }): Promise<boolean> {
    const res = await this.client.send(
      new GetCommand({
        TableName: this.tableName,
        Key: key,
        ProjectionExpression: "#pk",
        ExpressionAttributeNames: { "#pk": "PK" },
      }),
    );
    return res.Item !== undefined;
  }

  async put(item: Item, options: Omit<PutCommandInput, "TableName" | "Item"> = {}): Promise<void> {
    await this.client.send(new PutCommand({ ...options, TableName: this.tableName, Item: item }));
  }

  async delete(
    key: { PK: string; SK: string },
    options: Omit<DeleteCommandInput, "TableName" | "Key"> = {},
  ): Promise<void> {
    await this.client.send(new DeleteCommand({ ...options, TableName: this.tableName, Key: key }));
  }

  async update(input: Omit<UpdateCommandInput, "TableName">): Promise<Item | null> {
    const res = await this.client.send(new UpdateCommand({ ...input, TableName: this.tableName }));
    return (res.Attributes as Item | undefined) ?? null;
  }

  /** Detay kaydı + SUMMARY gibi birlikte tutarlı olması gereken yazımlar (en fazla 100 öğe). */
  async transactWrite(items: readonly TransactItemInput[]): Promise<void> {
    if (items.length === 0) return;
    if (items.length > 100) throw new Error("TransactWriteItems en fazla 100 öğe alabilir");
    const TransactItems = items.map((item): TransactItem => {
      if ("Put" in item) return { Put: { ...item.Put, TableName: this.tableName } };
      if ("Update" in item) return { Update: { ...item.Update, TableName: this.tableName } };
      if ("Delete" in item) return { Delete: { ...item.Delete, TableName: this.tableName } };
      return { ConditionCheck: { ...item.ConditionCheck, TableName: this.tableName } };
    });
    await this.client.send(new TransactWriteCommand({ TransactItems }));
  }

  /**
   * Bir bölümdeki kayıt sayısı (`Select: COUNT`, öğe verisi okunmaz). Sayfa sayfa ilerler ve
   * `maxPages` ile sınırlıdır; sınır aşılırsa `capped: true` döner (KPI sayaçları için).
   */
  async count(
    options: Omit<QueryOptions, "limit" | "cursor" | "scanForward">,
    maxPages = 20,
  ): Promise<{ count: number; capped: boolean }> {
    const { condition, names, values } = this.keyCondition(options);
    let total = 0;
    let startKey: Record<string, unknown> | undefined;
    for (let page = 0; page < maxPages; page++) {
      const res = await this.client.send(
        new QueryCommand({
          TableName: this.tableName,
          IndexName: options.index,
          KeyConditionExpression: condition,
          ExpressionAttributeNames: names,
          ExpressionAttributeValues: values,
          Select: "COUNT",
          Limit: 1000,
          ExclusiveStartKey: startKey,
        }),
      );
      total += res.Count ?? 0;
      startKey = res.LastEvaluatedKey;
      if (!startKey) return { count: total, capped: false };
    }
    return { count: total, capped: true };
  }

  private keyCondition(options: Pick<QueryOptions, "index" | "partition" | "sortKey">) {
    const attrs = options.index ? KEY_ATTRS[options.index] : KEY_ATTRS.table;
    const names: Record<string, string> = { "#pk": attrs.pk };
    const values: Record<string, unknown> = { ":pk": options.partition };
    let condition = "#pk = :pk";
    if (options.sortKey) {
      names["#sk"] = attrs.sk;
      if ("beginsWith" in options.sortKey) {
        condition += " AND begins_with(#sk, :sk)";
        values[":sk"] = options.sortKey.beginsWith;
      } else if ("between" in options.sortKey) {
        condition += " AND #sk BETWEEN :skFrom AND :skTo";
        values[":skFrom"] = options.sortKey.between[0];
        values[":skTo"] = options.sortKey.between[1];
      } else {
        condition += " AND #sk = :sk";
        values[":sk"] = options.sortKey.equals;
      }
    }
    return { attrs, condition, names, values };
  }

  async query<T = Item>(options: QueryOptions): Promise<Page<T>> {
    if (!Number.isInteger(options.limit) || options.limit < 1 || options.limit > MAX_PAGE_SIZE) {
      throw new RangeError(`Sorgu limiti 1–${MAX_PAGE_SIZE} arasında olmalı`);
    }
    const { attrs, condition, names, values } = this.keyCondition(options);
    const exclusiveStartKey: DynamoKey | undefined = options.cursor
      ? decodeCursor(options.cursor, { attr: attrs.pk, value: options.partition })
      : undefined;

    const res = await this.client.send(
      new QueryCommand({
        TableName: this.tableName,
        IndexName: options.index,
        KeyConditionExpression: condition,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        Limit: options.limit,
        ExclusiveStartKey: exclusiveStartKey,
        ScanIndexForward: options.scanForward ?? true,
        ConsistentRead: options.index ? undefined : options.consistentRead,
      }),
    );
    return {
      items: (res.Items as T[] | undefined) ?? [],
      nextCursor: encodeCursor(res.LastEvaluatedKey),
    };
  }
}

/** Lambda soğuk başlangıcında bir kez oluşturulan DocumentClient. */
export function createDocumentClient(config: AppConfig): DynamoDBDocumentClient {
  const base = new DynamoDBClient({ region: config.region });
  return DynamoDBDocumentClient.from(base, {
    marshallOptions: { removeUndefinedValues: true, convertEmptyValues: false },
  });
}
