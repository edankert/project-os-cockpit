// The cockpit window's writes, sent with the shell's secret (TASK-0754).
//
// A write from the cockpit window is Edwin's. The sidecar can only know that
// if the request carries something nothing else on the Mac holds: the secret
// the shell makes for each sidecar (FEAT-0159). The window never sees it.
// It hands the route and the body here, and this process adds the secret and
// sends the request, as `approval:answer` already does for one route.
//
// Without the secret a write still lands, but it is recorded as an agent's
// (Edwin, 2026-10-29: "Record who, refuse nothing"). That is what a request
// from the window gets when no sidecar secret is known, too.

import { ipcMain } from 'electron';
import * as http from 'node:http';

import { sidecarSecretFor, sidecarUrlFor } from './sidecar';

export interface SidecarWriteResult {
  status: number;
  json: unknown;
  error?: string;
}

/** A route the window may write to: one `/api/` path, no query, no `..`. */
export function isWritePath(path: unknown): path is string {
  return typeof path === 'string'
    && /^\/api\/[a-z0-9][a-z0-9/_-]*$/i.test(path)
    && !path.split('/').includes('..');
}

/** POST `body` as JSON to `base + path`, adding the secret when there is one. */
export function postWithSecret(
  base: string, secret: string | null, path: string, body: unknown, timeoutMs = 30000,
): Promise<SidecarWriteResult> {
  const data = Buffer.from(JSON.stringify(body ?? {}));
  const u = new URL(`${base}${path}`);
  const headers: Record<string, string | number> = {
    'Content-Type': 'application/json', 'Content-Length': data.length,
  };
  if (secret) headers['X-Cockpit-Secret'] = secret;
  return new Promise((resolve) => {
    const req = http.request({
      hostname: u.hostname, port: u.port, path: u.pathname, method: 'POST', timeout: timeoutMs, headers,
    }, (res) => {
      let text = '';
      res.setEncoding('utf-8');
      res.on('data', (c: string) => { text += c; });
      res.on('end', () => {
        let json: unknown = {};
        try { json = text ? JSON.parse(text) : {}; } catch { json = { ok: false, error: text.slice(0, 200) }; }
        resolve({ status: res.statusCode ?? 0, json });
      });
    });
    req.on('error', () => resolve({ status: 0, json: {}, error: "the cockpit's server did not answer" }));
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, json: {}, error: "the cockpit's server did not answer" }); });
    req.end(data);
  });
}

export function registerSidecarWriteIpc(): void {
  ipcMain.handle('sidecar:write', async (evt, workspaceId: unknown, path: unknown, body: unknown): Promise<SidecarWriteResult> => {
    // Only the window's own page, never a frame inside it.
    if (evt.senderFrame && evt.senderFrame.parent) {
      return { status: 0, json: {}, error: 'a frame cannot write' };
    }
    if (typeof workspaceId !== 'string' || !isWritePath(path)) {
      return { status: 0, json: {}, error: 'a write names a workspace and one /api/ route' };
    }
    const base = sidecarUrlFor(workspaceId);
    if (!base) return { status: 0, json: {}, error: "this project's cockpit server is not running" };
    return postWithSecret(base, sidecarSecretFor(workspaceId), path, body);
  });
}
