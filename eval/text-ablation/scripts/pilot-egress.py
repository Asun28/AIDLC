# Card T1-TEXT-PILOT-EGRESS. pilot-boundary.sh runs it with python3 -I -c:
# `proxy <host:port> <socket>` outside the worker's network namespace, `relay <socket>` inside it.
# Each mode binds its socket, then forks; the parent exits 0, so the caller continues once the socket listens.
import os, socket, sys, threading


def pipe(a, b):
    try:
        while data := a.recv(65536):
            b.sendall(data)
        b.shutdown(socket.SHUT_WR)
    except OSError:  # a reset ends both directions, so neither end waits for the other
        for s in (a, b):
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass


def splice(a, b):
    back = threading.Thread(target=pipe, args=(b, a), daemon=True)
    back.start()
    pipe(a, b)
    back.join()
    b.close()


def proxy(c):  # one request; only the target equal to the allowlisted host:port gets a tunnel, and only to that host
    head = b''
    while b'\r\n\r\n' not in head and (data := c.recv(4096)):
        head += data
    head, _, rest = head.partition(b'\r\n\r\n')
    if head.split(b'\r\n')[0].split(b' ')[1:2] != [allow.encode()]:
        return c.sendall(b'HTTP/1.1 403 Forbidden\r\n\r\n')
    host, port = allow.rsplit(':', 1)
    try:
        up = socket.create_connection((host, int(port)), timeout=30)
    except OSError:
        return c.sendall(b'HTTP/1.1 502 Bad Gateway\r\n\r\n')
    up.settimeout(None)
    c.sendall(b'HTTP/1.1 200 Connection established\r\n\r\n')
    up.sendall(rest)
    splice(c, up)


def relay(c):  # the worker's HTTPS_PROXY, 127.0.0.1:3128, forwarded to the proxy socket
    up = socket.socket(socket.AF_UNIX)
    up.connect(path)
    splice(c, up)


def serve(handle, c):
    with c:
        try:
            handle(c)
        except OSError:
            pass


if sys.argv[1] == 'proxy':
    _, allow, path = sys.argv[1:]
    srv, handle = socket.socket(socket.AF_UNIX), proxy
    srv.bind(path)
else:
    _, path = sys.argv[1:]
    srv, handle = socket.socket(), relay
    srv.bind(('127.0.0.1', 3128))
srv.listen(64)
if os.fork():
    os._exit(0)
while True:
    threading.Thread(target=serve, args=(handle, srv.accept()[0]), daemon=True).start()
