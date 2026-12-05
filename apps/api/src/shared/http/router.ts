import type { UserRole } from "@nutfeat/shared";
import type { AuthedRouteContext, HttpMethod, HttpResponse, PublicRouteContext } from "./types.js";

export type RouteAccess = { kind: "public" } | { kind: "protected"; roles: readonly UserRole[] };

export interface Route {
  method: HttpMethod;
  /** Örn. `/api/clients/:clientId/days/:date` */
  path: string;
  access: RouteAccess;
  handler: (ctx: PublicRouteContext | AuthedRouteContext) => Promise<HttpResponse>;
}

/** Kimlik doğrulama gerektirmeyen uç (yalnızca health gibi uçlar için). */
export function publicRoute(
  method: HttpMethod,
  path: string,
  handler: (ctx: PublicRouteContext) => Promise<HttpResponse>,
): Route {
  return { method, path, access: { kind: "public" }, handler: handler as Route["handler"] };
}

/** JWT zorunlu uç; yalnızca `roles` içindeki roller erişebilir. */
export function protectedRoute(
  method: HttpMethod,
  path: string,
  roles: readonly UserRole[],
  handler: (ctx: AuthedRouteContext) => Promise<HttpResponse>,
): Route {
  if (roles.length === 0) throw new Error(`Korumalı uç için en az bir rol gerekli: ${method} ${path}`);
  return { method, path, access: { kind: "protected", roles }, handler: handler as Route["handler"] };
}

interface CompiledRoute {
  route: Route;
  regex: RegExp;
  paramNames: string[];
}

export type MatchResult =
  | { kind: "found"; route: Route; params: Record<string, string> }
  | { kind: "method_not_allowed"; allowed: HttpMethod[] }
  | { kind: "not_found" };

function compile(route: Route): CompiledRoute {
  const paramNames: string[] = [];
  const pattern = route.path
    .split("/")
    .map((segment) => {
      if (segment.startsWith(":")) {
        paramNames.push(segment.slice(1));
        return "([^/]+)";
      }
      return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    })
    .join("/");
  return { route, regex: new RegExp(`^${pattern}/?$`), paramNames };
}

/** Bağımlılıksız, deterministik path router (modüler monolit). */
export class Router {
  private readonly compiled: CompiledRoute[] = [];

  constructor(routes: readonly Route[] = []) {
    for (const r of routes) this.add(r);
  }

  add(route: Route): this {
    const duplicate = this.compiled.some(
      (c) => c.route.method === route.method && c.route.path === route.path,
    );
    if (duplicate) throw new Error(`Yinelenen rota: ${route.method} ${route.path}`);
    this.compiled.push(compile(route));
    return this;
  }

  match(method: string, path: string): MatchResult {
    const allowed: HttpMethod[] = [];
    for (const c of this.compiled) {
      const m = c.regex.exec(path);
      if (!m) continue;
      if (c.route.method !== method) {
        allowed.push(c.route.method);
        continue;
      }
      const params: Record<string, string> = {};
      let valid = true;
      c.paramNames.forEach((name, i) => {
        try {
          params[name] = decodeURIComponent(m[i + 1] ?? "");
        } catch {
          valid = false;
        }
      });
      if (!valid) return { kind: "not_found" };
      return { kind: "found", route: c.route, params };
    }
    return allowed.length > 0 ? { kind: "method_not_allowed", allowed } : { kind: "not_found" };
  }
}
