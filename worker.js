export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/") {
      return new Response("ManhHung Suite Running");
    }

    if (url.pathname === "/api/status") {
      return Response.json({
        success: true,
        name: "ManhHung Suite",
        version: "1.0.0",
        status: "running"
      });
    }

    if (url.pathname === "/module/ManhHung.module") {
      const module = [
        `#!url=${url.origin}/module/ManhHung.module`,
        "#!name=ManhHung Suite",
        "#!desc=ManhHung Photobooth Suite",
        "#!author=ManhHung",
        "",
        "[Rule]",
        `DOMAIN,${url.hostname},DIRECT`
      ].join("\n");

      return new Response(module, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8"
        }
      });
    }

    return new Response("Not Found", {
      status: 404
    });
  }
};
