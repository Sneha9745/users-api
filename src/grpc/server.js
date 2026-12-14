import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';
import { fileURLToPath } from 'node:url';

const protoPath = fileURLToPath(
  new URL('../../proto/users.proto', import.meta.url),
);

const packageDefinition = protoLoader.loadSync(protoPath, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const usersProto = grpc.loadPackageDefinition(packageDefinition).users;

export function createUsersGrpcServer(container) {
  const server = new grpc.Server();

  server.addService(usersProto.UsersService.service, {
    GetUser: async (call, callback) => {
      try {
        const user = await container.usersQueryService.getById(call.request.id);

        callback(null, {
          id: user.id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role,
          createdAt: new Date(user.createdAt).toISOString(),
          updatedAt: new Date(user.updatedAt).toISOString(),
        });
      } catch (error) {
        callback({
          code: error.status === 404
            ? grpc.status.NOT_FOUND
            : grpc.status.INTERNAL,
          message: error.message,
        });
      }
    },
  });

  return server;
}
