const { after, before, test } = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("./local-server.cjs");
const loginHandler = require("./api/login.js");

const server = createServer({ loginCode: "1234" });
let backendUrl;

function invokeLoginHandler(request) {
  const response = {
    headers: {},
    statusCode: 200,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body = "") {
      this.body = body;
    },
  };
  loginHandler(request, response);
  return response;
}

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

test("returns 413 for a request body over the configured limit", async () => {
  const response = await fetch(`${backendUrl}/api/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "x".repeat(1025),
  });

  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { error: "Request body too large" });
});

test("fails closed when the production login code is not configured", async () => {
  const originalLoginCode = process.env.LOGIN_CODE;
  const originalNodeEnv = process.env.NODE_ENV;
  delete process.env.LOGIN_CODE;
  process.env.NODE_ENV = "production";

  const unconfiguredServer = createServer();
  try {
    await new Promise((resolve) => unconfiguredServer.listen(0, "127.0.0.1", resolve));
    const response = await fetch(`http://127.0.0.1:${unconfiguredServer.address().port}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "1234" }),
    });

    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { error: "Login service is not configured." });
  } finally {
    await new Promise((resolve, reject) => {
      unconfiguredServer.close((error) => error ? reject(error) : resolve());
    });
    if (originalLoginCode === undefined) delete process.env.LOGIN_CODE;
    else process.env.LOGIN_CODE = originalLoginCode;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test("serverless login handler accepts the configured code", () => {
  const originalLoginCode = process.env.LOGIN_CODE;
  process.env.LOGIN_CODE = "1234";
  try {
    const response = invokeLoginHandler({
      method: "POST",
      headers: {},
      body: { code: "1234" },
    });

    assert.equal(response.statusCode, 200);
    assert.deepEqual(JSON.parse(response.body), { success: true });
  } finally {
    if (originalLoginCode === undefined) delete process.env.LOGIN_CODE;
    else process.env.LOGIN_CODE = originalLoginCode;
  }
});

test("serverless login handler fails closed without a production login code", () => {
  const originalLoginCode = process.env.LOGIN_CODE;
  const originalNodeEnv = process.env.NODE_ENV;
  delete process.env.LOGIN_CODE;
  process.env.NODE_ENV = "production";
  try {
    const response = invokeLoginHandler({
      method: "POST",
      headers: {},
      body: { code: "1234" },
    });

    assert.equal(response.statusCode, 500);
    assert.deepEqual(JSON.parse(response.body), { error: "Login service is not configured." });
  } finally {
    if (originalLoginCode === undefined) delete process.env.LOGIN_CODE;
    else process.env.LOGIN_CODE = originalLoginCode;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  }
});

test("serverless login handler rejects an incorrect code", () => {
  const originalLoginCode = process.env.LOGIN_CODE;
  process.env.LOGIN_CODE = "1234";
  try {
    const response = invokeLoginHandler({
      method: "POST",
      headers: {},
      body: { code: "0000" },
    });

    assert.equal(response.statusCode, 401);
    assert.deepEqual(JSON.parse(response.body), { error: "Invalid code" });
  } finally {
    if (originalLoginCode === undefined) delete process.env.LOGIN_CODE;
    else process.env.LOGIN_CODE = originalLoginCode;
  }
});
