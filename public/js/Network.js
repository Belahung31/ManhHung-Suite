const headers = { ...$request.headers };

Object.keys(headers).forEach(key => {
  if (["if-none-match", "if-modified-since"]
    .includes(key.toLowerCase())) {
    delete headers[key];
  }
});

$done({ headers });
