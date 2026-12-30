import http from "node:http";
import fs from "node:fs";
import os from "node:os";
const port = Number(process.env.PORT || 3000);
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  webp: "image/webp",
};
const file = process.env.PAWPAL_DB || ".data.json";
let data = fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file))
  : { rev: 0, state: null };
http
  .createServer(async (req, res) => {
    const send = (code, value = "") => {
      res.writeHead(code);
      res.end(value);
    };
    res.setHeader("Cache-Control", "no-store");
    if (req.url === "/api") {
      res.setHeader("Content-Type", "application/json");
      if (
        req.method === "GET" &&
        req.headers["x-revision"] === String(data.rev)
      )
        return send(204);
      if (req.method === "GET") return send(200, JSON.stringify(data));
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return send(400);
      try {
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 24000000) return send(413);
        }
        const next = JSON.parse(body);
        if (next.rev !== data.rev) return send(409);
        next.rev++;
        fs.writeFileSync(file + ".tmp", JSON.stringify(next));
        fs.renameSync(file + ".tmp", file);
        data = next;
        return send(200, JSON.stringify({ rev: data.rev }));
      } catch {
        return send(400);
      }
    }
    const path = req.url === "/" ? "index.html" : req.url.slice(1);
    if (
      !/^(index\.html|style\.css|app\.js|icons\.js|assets\/(campus|[0-5])\.webp)$/.test(
        path,
      )
    )
      return send(404);
    res.setHeader("Content-Type", types[path.split(".").pop()]);
    send(200, fs.readFileSync(path));
  })
  .listen(port, "0.0.0.0", () => {
    console.log("http://localhost:" + port);
    for (const item of Object.values(os.networkInterfaces()).flat())
      if (!item.internal && item.family === "IPv4")
        console.log("http://" + item.address + ":" + port);
  });
