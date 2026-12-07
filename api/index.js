
const { createServer } = require("../local-server.cjs.js");

const server = createServer();

module.exports = (request, response) => {
  server.emit("request", request, response);
};
