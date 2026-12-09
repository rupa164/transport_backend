
function sendJson(response, status, body) {
  response.statusCode = status;
  response.setHeader("Content-Type", "application/json; charset=utf-8");
  response.end(JSON.stringify(body));
}

module.exports = (req, res) => {
  const frontendOrigin =
    process.env.FRONTEND_ORIGIN ||
    "https://transport-frontend-zeta.vercel.app";

  const origin = req.headers && req.headers.origin;

  res.setHeader("Access-Control-Allow-Origin", frontendOrigin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");

  if (origin && origin !== frontendOrigin) {
    return sendJson(res, 403, { error: "Origin not allowed" });
  }

  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    return res.end();
  }

  if (req.method !== "POST") {
    return sendJson(res, 405, { error: "Method not allowed" });
  }

  const loginCode = process.env.LOGIN_CODE || (process.env.NODE_ENV === "production" ? null : "1234");
  if (!loginCode) {
    return sendJson(res, 500, { error: "Login service is not configured." });
  }

  const payload = req.body;

  if (
    !payload ||
    typeof payload.code !== "string" ||
    payload.code !== loginCode
  ) {
    return sendJson(res, 401, { error: "Invalid code" });
  }

  return sendJson(res, 200, { success: true });
};
