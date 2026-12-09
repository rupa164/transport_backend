const http = require("node:http");

const maxBodySize = 1024;

function sendJson(response, status, body, origin) {
  response.writeHead(status, {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
    "Vary": "Origin",
  });
  response.end(JSON.stringify(body));
}

function createServer({
  loginCode = process.env.LOGIN_CODE || (process.env.NODE_ENV === "production" ? null : "1234"),
  frontendOrigin = process.env.FRONTEND_ORIGIN || "http://localhost:3000",
} = {}) {
  return http.createServer((request, response) => {
    const origin = request.headers.origin;
    if (origin && origin !== frontendOrigin) {
      response.writeHead(403);
      response.end();
      return;
    }

    if (request.method === "OPTIONS") {
      response.writeHead(204, {
        "Access-Control-Allow-Origin": frontendOrigin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Vary": "Origin",
      });
      response.end();
      return;
    }

    if (request.method !== "POST" || request.url !== "/api/login") {
      sendJson(response, 404, { error: "Not found" }, frontendOrigin);
      return;
    }

    if (!loginCode) {
      sendJson(response, 500, { error: "Login service is not configured." }, frontendOrigin);
      request.resume();
      return;
    }

    let body = "";
    let bodyTooLarge = false;
    request.on("data", (chunk) => {
      if (bodyTooLarge) return;
      body += chunk;
      if (Buffer.byteLength(body) > maxBodySize) {
        bodyTooLarge = true;
        sendJson(response, 413, { error: "Request body too large" }, frontendOrigin);
      }
    });

    request.on("end", () => {
      if (bodyTooLarge || response.writableEnded) return;

      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        sendJson(response, 400, { error: "Invalid JSON" }, frontendOrigin);
        return;
      }

      if (!payload || typeof payload.code !== "string" || payload.code !== loginCode) {
        sendJson(response, 401, { error: "Invalid code" }, frontendOrigin);
        return;
      }

      sendJson(response, 200, { success: true }, frontendOrigin);
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 4000);
  createServer().listen(port, () => {
    console.log(`TruckLink backend listening on port ${port}`);
  });
}

module.exports = { createServer };
