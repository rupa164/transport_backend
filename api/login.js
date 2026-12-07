
module.exports = (req, res) => {
  const frontendOrigin =
    process.env.FRONTEND_ORIGIN ||
    "https://transport-frontend-zeta.vercel.app";

  const origin = req.headers.origin;

  res.setHeader("Access-Control-Allow-Origin", frontendOrigin);
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Vary", "Origin");

  if (origin && origin !== frontendOrigin) {
    return res.status(403).json({ error: "Origin not allowed" });
  }

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const loginCode = process.env.LOGIN_CODE || "1234";
  const payload = req.body;

  if (
    !payload ||
    typeof payload.code !== "string" ||
    payload.code !== loginCode
  ) {
    return res.status(401).json({ error: "Invalid code" });
  }

  return res.status(200).json({ success: true });
};
