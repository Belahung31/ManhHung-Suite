const headers = { ...$request.headers };

headers["X-PTB-Request-ID"] =
  Date.now().toString(36) + "-" +
  Math.random().toString(36).slice(2, 10);

$done({ headers });
