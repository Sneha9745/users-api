import grpc from '@grpc/grpc-js';
import protoLoader from '@grpc/proto-loader';

const packageDefinition = protoLoader.loadSync('./proto/users.proto', {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true
});

const proto = grpc.loadPackageDefinition(packageDefinition);

const client = new proto.users.UsersService(
  '127.0.0.1:50051',
  grpc.credentials.createInsecure()
);

client.GetUser(
  { id: '607d7a7e-d484-47e5-98e2-391d920da319' },
  (error, response) => {
    if (error) {
      console.error('gRPC Error:', error.message);
      console.error('Status:', error.code);
    } else {
      console.log('gRPC GetUser Response:');
      console.log(JSON.stringify(response, null, 2));
    }
    client.close();
  }
);
