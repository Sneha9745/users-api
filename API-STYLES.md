## Architecture Note: REST vs GraphQL vs gRPC

For this Users API product, REST is the primary API style for communication between the frontend and backend. It is suitable for standard operations such as user registration, login, logout, profile management, and CRUD operations. REST provides simple HTTP endpoints, clear status codes, and easy integration with web and mobile clients. OpenAPI and Swagger documentation make these endpoints easier for frontend developers and QA testers to understand and test.

GraphQL is useful when frontend applications need flexible access to user information. Instead of calling multiple REST endpoints, clients can request only the fields they need through a single GraphQL query. In this project, GraphQL uses the existing UsersQueryService for reading data and UsersCommandService for updating user information, avoiding duplicated business logic. Authentication and authorization are also applied to protect user data.

gRPC is best suited for internal communication between backend services when efficient and strongly typed communication is required. It uses Protocol Buffers and supports fast service-to-service communication. In this project, the gRPC GetUser method provides another way to retrieve user information using the existing query service. However, gRPC is not the default choice for public browser-based applications because browser support and direct integration are less convenient than REST or GraphQL.

Overall, this project uses REST as the main public API, GraphQL for flexible data queries and mutations, and gRPC for efficient internal service communication. Each API style serves a different purpose while sharing the same business logic and data layer.
