const frames = {
  classic: {
    name: "Classic White",
    png: "iVBORw0KGgoAAAANSUhEUgAAAMgAAADIAQMAAACXljzdAAAAA1BMVEX///+nxBvIAAAAHElEQVR42u3BgQAAAADDoPlTX+EAVQEAAAAAfAYUUAABxFrmKwAAAABJRU5ErkJggg=="
  },
  noir: {
    name: "Black Film",
    png: "iVBORw0KGgoAAAANSUhEUgAAAMgAAADIAQMAAACXljzdAAAAA1BMVEUXGRwxEn14AAAAHElEQVR42u3BgQAAAADDoPlTX+EAVQEAAAAAfAYUUAABxFrmKwAAAABJRU5ErkJggg=="
  },
  rose: {
    name: "Soft Rose",
    png: "iVBORw0KGgoAAAANSUhEUgAAAMgAAADIAQMAAACXljzdAAAAA1BMVEX32+NMPveZAAAAHElEQVR42u3BgQAAAADDoPlTX+EAVQEAAAAAfAYUUAABxFrmKwAAAABJRU5ErkJggg=="
  }
};

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const key = env.PTB_KEY || env["PTB-KEY"];

    const ready = Boolean(
      env.IMAGES && key && key.length >= 32
    );

    const json = (data, status = 200) =>
      Response.json(data, {
        status,
        headers: {
          "Cache-Control": "no-store"
        }
      });

    // MAIN
    if (path === "/") {
      return new Response("ManhHung Suite Running");
    }

    // STATUS
    if (path === "/api/status") {
      return json({
        success: true,
        name: "ManhHung Suite",
        version: "1.0.0",
        status: "running",
        images: Boolean(env.IMAGES),
        photobooth: ready
      });
    }

    // CONFIG
    if (path === "/api/config") {
      return json({
        layout: "2x2",
        filters: Object.entries(frames).map(([id, f]) => ({
          id,
          name: f.name
        }))
      });
    }

    // PHOTOBOOTH
    if (path === "/api/photobooth") {

      if (request.method === "GET") {
        return json({
          ready,
          method: "POST",
          photos: 4
        });
      }

      if (request.method !== "POST") {
        return json({
          error: "Method not allowed"
        }, 405);
      }

      if (!ready) {
        return json({
          error: "PTB not configured"
        }, 503);
      }

      if (request.headers.get("X-PTB-Key") !== key) {
        return json({
          error: "Unauthorized"
        }, 401);
      }

      if (
        Number(request.headers.get("Content-Length")) >
        17 * 1024 * 1024
      ) {
        return json({
          error: "Request too large"
        }, 413);
      }

      let form;

      try {
        form = await request.formData();
      } catch {
        return json({
          error: "Invalid form data"
        }, 400);
      }

      const photos = form.getAll("photos");
      const frame = form.get("frame") || "classic";

      if (
        !Object.hasOwn(frames, frame) ||
        photos.length !== 4 ||
        photos.some(p =>
          !(p instanceof File) ||
          !["image/jpeg", "image/png"].includes(p.type) ||
          p.size === 0 ||
          p.size > 4 * 1024 * 1024
        )
      ) {
        return json({
          error: "Choose 4 JPEG/PNG photos, max 4MB each, and a valid frame"
        }, 400);
      }

      try {

        const bytes = Uint8Array.from(
          atob(frames[frame].png),
          c => c.charCodeAt(0)
        );

        let canvas = env.IMAGES
          .input(new Blob([bytes]).stream())
          .transform({
            width: 800,
            height: 800,
            fit: "cover"
          });

        for (let i = 0; i < 4; i++) {

          const image = env.IMAGES
            .input(photos[i].stream())
            .transform({
              width: 385,
              height: 385,
              fit: "cover"
            });

          canvas = canvas.draw(image, {
            left: 10 + (i % 2) * 395,
            top: 10 + Math.floor(i / 2) * 395
          });

        }

        const result = await canvas.output({
          format: "image/jpeg",
          quality: 90
        });

        const response = result.response();

        if (!response.ok) {
          throw new Error(
            "Images HTTP " + response.status
          );
        }

        return new Response(response.body, {
          headers: {
            "Content-Type": "image/jpeg",
            "Cache-Control": "no-store"
          }
        });

      } catch (error) {
        return json({
          error: "Image rendering failed",
          detail: String(
            error?.message || error
          ).slice(0, 300)
        }, 502);
      }
    }

    // STATIC FILES
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", {
      status: 404
    });
  }
};
