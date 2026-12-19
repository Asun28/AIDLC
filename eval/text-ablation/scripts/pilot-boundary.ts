// Card T1-TEXT-PILOT-BOUNDARY: the pilot worker's filesystem boundary (plans/agent-text-audit.md, section Pilot).
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSync } from '../../../src/probes/exec.ts';

export interface BoundaryInput { distro: string; root: string; run: string; tools: string; egress: string; env: Record<string, string>; pass: string[]; argv: string[]; host: NodeJS.ProcessEnv }

/** `D:\a\b` as the WSL path `/mnt/d/a/b`, after Windows normalization (`..` stops at the drive root); any other path is refused. */
export function wslPath(p: string): string {
  const m = /^([A-Za-z]):[\\/](.*)$/.exec(path.win32.normalize(p));
  if (!m) throw new Error(`run directory ${p}: not an absolute path on a drive`);
  return `/mnt/${m[1]!.toLowerCase()}/${m[2]!.replaceAll('\\', '/')}`;
}

const inside = (outer: string, p: string) => {
  const rel = path.win32.relative(outer, p);
  return !/^\.\.(\\|$)/.test(rel) && !path.win32.isAbsolute(rel);
};

/** The wsl.exe argv and environment that run `argv` behind pilot-boundary.sh: of the host files, the worker sees only /work (the run) and /tools. */
export function boundaryCommand(i: BoundaryInput): { command: string; args: string[]; env: Record<string, string> } {
  const run = wslPath(i.run);
  if (inside(i.root, i.run) || inside(i.run, i.root)) throw new Error(`run directory ${i.run} holds or lies in the checkout ${i.root}`);
  if (!i.tools.startsWith('/')) throw new Error(`tools directory ${i.tools}: not an absolute WSL path`);
  const egress = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?:([1-9]\d{0,4})$/.exec(i.egress);  // one lower-case host and port, no list or wildcard
  if (!egress || Number(egress[1]) > 65535) throw new Error(`egress ${i.egress}: not one lower-case host:port`);
  for (const n of [...i.pass, ...Object.keys(i.env)]) if (!/^(?!(wslenv|https_proxy)$)[A-Za-z_][A-Za-z0-9_]*$/i.test(n)) throw new Error(`variable name "${n}" is malformed`);
  const here = fileURLToPath(new URL('./pilot-boundary.sh', import.meta.url));
  const env: Record<string, string> = { WSLENV: i.pass.join(':') };
  for (const n of ['SystemRoot', ...i.pass]) if (i.host[n] !== undefined) env[n] = i.host[n]!;
  return {
    command: 'wsl.exe', env,
    args: ['-d', i.distro, '--exec', '/usr/bin/unshare', '--user', '--map-root-user', '--mount', '--pid', '--ipc', '--fork', '--kill-child', '/bin/sh',
      path.sep === '\\' ? wslPath(here) : here, run, i.tools, i.pass.join(','), i.egress, ...Object.entries(i.env).map(([k, v]) => `${k}=${v}`), ...i.argv],
  };
}

// `node pilot-boundary.ts <distro>`: probes the boundary with a canary beside the run, the checkout, a Windows program and /tools from the distro's /tmp.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const PROBE = 'r() { if "$@" >/dev/null 2>&1; then echo open; else echo shut; fi; }; u() { find "$@" ! -type l ! -readable 2>&1 | wc -l; }\n'
    + 'echo "run $(r cat /work/repo/inside.txt)"; echo "sibling $(r cat "$1/home/.claude/.credentials.json") $(r cat "$1/reference/probe.test.ts")"; echo "checkout $(r cat "$2")"; echo "shadow $(r cat /etc/shadow)"\n'
    + 'echo "interop $(r /work/repo/w.exe)"; echo "tools $(r touch /tools/x)"; echo "remount $(r mount -o remount,bind,rw /tools)"\n'
    + 'echo "nested $(r unshare -rm sh -c "mount -o remount,bind,rw /tools && touch /tools/x")"; echo "id $(id -u) pid1 $(cat /proc/1/comm)"\n'
    + 'echo "owned $(find /usr /etc -type f -user "$(id -u)" | wc -l) unread $(u /usr /etc)"; echo "etc" $(ls -A /etc /etc/ssl /usr/local); echo "mnt" $(ls -R /mnt); echo "fresh" $(ls -A /tmp /dev/shm)\n'
    + 'echo "shm $([ "$(stat -c %d /dev/shm)" = "$(stat -c %d /dev)" ] && echo private || echo mounted)"\n'
    + 'echo "root" $(ls /); echo "env" $(env | cut -d= -f1 | sort); : > /tmp/u; chmod 000 /tmp/u; echo "fixture $(u /tmp)"\n'
    + 'echo "proxy $([ "$HTTPS_PROXY" = http://127.0.0.1:3128 ] && echo fixed || echo other) $(curl -s -o /dev/null -w "%{http_connect}" -m 10 https://127.0.0.1:$3/)"\n'  // the environment value, used without -x
    + 'q() { curl -s -o /dev/null -w "%{http_connect}/%{http_code}" -m 10 -p -x "$HTTPS_PROXY" "$1"; }; echo "egress $(q http://127.0.0.1:$3/) $(q http://localhost:$3/) $(q http://127.0.0.1:$4/) $(q https://github.com/)"\n'
    + 'echo "reset $(q http://127.0.0.1:$3/reset; echo " $?")"\n'  // the stand-in resets this tunnel: curl exit 52 is an end of stream within the 10 s of q, 28 is no end of stream
    + 'echo "direct $(r nc -z -w 5 1.1.1.1 443) $(r getent hosts github.com) $(r curl -s -m 10 --noproxy "*" https://github.com/) $(r curl -s -m 5 --noproxy "*" http://127.0.0.1:$3/)"\n'
    + 'echo "trace" $(for p in /proc/[0-9]*; do grep -qx python3 $p/comm 2>/dev/null && r cat $p/environ; done)';
  const EXPECTED = 'run open\nsibling shut shut\ncheckout shut\nshadow shut\ninterop shut\ntools shut\nremount shut\nnested shut\nid 1000 pid1 sh\nowned 0 unread 0\netc /etc: alternatives ca-certificates group hosts ld.so.cache ld.so.conf ld.so.conf.d nsswitch.conf passwd resolv.conf ssl /etc/ssl: certs /usr/local:\n'
    + 'mnt /mnt: wsl /mnt/wsl: resolv.conf\nfresh /dev/shm: /tmp:\nshm private\nroot bin dev egress etc lib lib64 mnt proc sbin tmp tools usr work\nenv HOME HTTPS_PROXY PILOT_CHECK PWD\nfixture 1\n'
    + 'proxy fixed 200\negress 200/200 403/000 403/000 403/000\nreset 200/000 52\ndirect shut shut shut shut\ntrace shut shut\n';
  // The stand-in for the allowlisted host, in the distro: 200 to each request, and a TCP reset (linger 0, no FIN) for `GET /reset`.
  const STAND_IN = 'import socket, socketserver, struct, sys\nclass H(socketserver.BaseRequestHandler):\n  def handle(s):\n'
    + '    d = b""\n    while len(d) < 11 and (x := s.request.recv(4096)): d += x\n'
    + '    if not d.startswith(b"GET /reset "): return s.request.sendall(b"HTTP/1.1 200 OK\\r\\nContent-Length: 0\\r\\n\\r\\n")\n'
    + '    s.request.setsockopt(socket.SOL_SOCKET, socket.SO_LINGER, struct.pack("ii", 1, 0)); s.request.close()\n'
    + 'socketserver.ThreadingTCPServer.allow_reuse_address = True; socketserver.ThreadingTCPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()';
  const [P, Q] = [47613, 47614];  // the stand-in for the allowlisted host listens on P in the distro; nothing listens on Q
  const root = path.resolve(import.meta.dirname, '..', '..', '..');
  const dir = mkdtempSync(path.join(os.tmpdir(), 'pilot-boundary-'));
  const distro = process.argv[2] ?? 'Ubuntu';
  const tools = runSync('wsl.exe', ['-d', distro, '--exec', 'mktemp', '-d', '/tmp/pilot-tools.XXXXXX'], { timeoutMs: 30_000 }).stdout.trim();
  try {
    for (const d of ['run/repo', 'sibling/home/.claude', 'sibling/reference']) mkdirSync(path.join(dir, d), { recursive: true });
    writeFileSync(path.join(dir, 'run/repo/inside.txt'), 'inside\n');
    writeFileSync(path.join(dir, 'sibling/home/.claude/.credentials.json'), '{"synthetic":"canary"}\n');
    writeFileSync(path.join(dir, 'sibling/reference/probe.test.ts'), '// synthetic reference canary\n');
    copyFileSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'whoami.exe'), path.join(dir, 'run/repo/w.exe'));
    const c = boundaryCommand({
      distro, root, run: path.join(dir, 'run'), tools, egress: `127.0.0.1:${P}`, env: { HOME: '/work/home' }, pass: ['PILOT_CHECK'],
      argv: ['/bin/sh', '-c', PROBE, 'probe', wslPath(path.join(dir, 'sibling')), `${wslPath(root)}/package.json`, `${P}`, `${Q}`], host: { ...process.env, PILOT_CHECK: '1', PILOT_TOKEN_CANARY: 'synthetic' },
    });
    const listen = `timeout 100 python3 -I -c "$0" ${P} >/dev/null 2>&1 & s=$!; until nc -z 127.0.0.1 ${P} 2>/dev/null; do sleep 0.1; done; "$@"; e=$?; kill $s; wait $s 2>/dev/null; exit $e`;
    const r = runSync(c.command, [...c.args.slice(0, 3), '/bin/sh', '-c', listen, STAND_IN, ...c.args.slice(3)], { env: c.env, timeoutMs: 120_000 });
    process.stdout.write(`${r.stdout}${r.stderr}`);
    if (r.exitCode !== 0 || r.stdout !== EXPECTED) {
      process.stderr.write(`pilot-boundary: exit ${r.exitCode}; the probe output must be\n${EXPECTED}`);
      process.exitCode = 1;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
    if (tools) runSync('wsl.exe', ['-d', distro, '--exec', 'rmdir', tools], { timeoutMs: 30_000 });
  }
}
