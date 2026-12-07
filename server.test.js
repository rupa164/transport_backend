const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("./local-server.cjs")

const server = createServer({ loginCode: "1234" });
let backendUrl;

before(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  backendUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test("accepts the configured login code", async () => {
  const response = await fetch(`${backendUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "1234" }),
  });

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
});

test("rejects an incorrect login code", async () => {
  const response = await fetch(`${backendUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: "0000" }),
  });

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Invalid code" });
});

test("rejects a JSON null payload", async () => {
  const response = await fetch(`${backendUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "null",
  });

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { error: "Invalid code" });
});
