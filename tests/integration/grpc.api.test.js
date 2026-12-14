import grpc from "@grpc/grpc-js";
import protoLoader from "@grpc/proto-loader";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildTestApp } from "../helpers.js";
import { createUsersGrpcServer } from "../../src/grpc/server.js";

const protoPath = fileURLToPath(new URL("../../proto/users.proto", import.meta.url));
const definition = protoLoader.loadSync(protoPath, { keepCase: false, longs: String, enums: String, defaults: true, oneofs: true });
const usersProto = grpc.loadPackageDefinition(definition).users;

describe("gRPC UsersService", () => {
  let server;
  let client;

  beforeEach(async () => {
    const { container } = await buildTestApp();
    server = createUsersGrpcServer(container);
    const port = await new Promise((resolve, reject) => {
      server.bindAsync("127.0.0.1:0", grpc.ServerCredentials.createInsecure(), (error, port) => error ? reject(error) : resolve(port));
    });
    client = new usersProto.UsersService("127.0.0.1:" + port, grpc.credentials.createInsecure());
  });

  afterEach(async () => {
    if (client) client.close();
    if (server) await new Promise(resolve => server.tryShutdown(resolve));
  });

  it("returns NOT_FOUND for an unknown user ID", async () => {
    const error = await new Promise(resolve => {
      client.GetUser({ id: "00000000-0000-4000-8000-000000000099" }, (err) => resolve(err));
    });
    expect(error).not.toBeNull();
    expect(error.code).toBe(grpc.status.NOT_FOUND);
  });
});
