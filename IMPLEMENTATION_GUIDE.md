# Implementation Guide - DynamoDB Schema

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install @aws-sdk/client-dynamodb @aws-sdk/lib-dynamodb bcryptjs jsonwebtoken uuid
npm install -D @types/bcryptjs @types/jsonwebtoken @types/uuid
```

### 2. Set Environment Variables

```bash
# .env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
JWT_SECRET=your_jwt_secret_key_here
```

### 3. Create Tables

```typescript
import { createAllTables } from './config/dynamodb-tables';

// Run once to create all tables
await createAllTables();
```

### 4. Test Authentication

```typescript
import { signUp, signIn } from './controllers/authController';

// Sign up
const result = await signUp(
  'user@example.com',
  'password123',
  'John Doe',
  'customer',
  '+1234567890'
);

console.log(result.accessToken);
console.log(result.user);

// Sign in
const loginResult = await signIn('user@example.com', 'password123');
```

### 5. Test Messaging

```typescript
import {
  getOrCreateConversation,
  sendMessage,
  getMessages,
  markMessagesAsRead
} from './controllers/messagingController';

// Create conversation
const conversation = await getOrCreateConversation(
  'user123',
  'vendor456',
  'John Doe',
  'Jagdish Electronics',
  'Electronics Store'
);

// Send message
const message = await sendMessage(
  conversation.conversation_id,
  'user123',
  'user',
  'Hi! Do you have iPhone 15?'
);

// Get messages
const { messages } = await getMessages(conversation.conversation_id, 50);

// Mark as read
await markMessagesAsRead(conversation.conversation_id, 'vendor');
```

---

## 📋 API Endpoints Structure

### Authentication Endpoints

```
POST /auth/signup
Body: { email, password, name, userType, phone? }
Response: { user, accessToken, refreshToken }

POST /auth/signin
Body: { email, password }
Response: { user, accessToken, refreshToken }

POST /auth/refresh
Body: { refreshToken }
Response: { accessToken }

POST /auth/logout
Headers: { Authorization: Bearer <token> }
Body: { sessionId }
Response: { success: true }

GET /auth/me
Headers: { Authorization: Bearer <token> }
Response: { user }
```

### Messaging Endpoints

```
GET /conversations
Headers: { Authorization: Bearer <token> }
Query: { limit?, lastKey? }
Response: { conversations, lastKey }

GET /conversations/:conversationId/messages
Headers: { Authorization: Bearer <token> }
Query: { limit?, lastKey? }
Response: { messages, lastKey }

POST /conversations/:conversationId/messages
Headers: { Authorization: Bearer <token> }
Body: { content, messageType?, attachments? }
Response: { message }

PUT /conversations/:conversationId/read
Headers: { Authorization: Bearer <token> }
Response: { success, messagesRead }

GET /conversations/unread-count
Headers: { Authorization: Bearer <token> }
Response: { totalUnread, conversations }

POST /conversations
Headers: { Authorization: Bearer <token> }
Body: { vendorId, vendorName, vendorBusiness }
Response: { conversation }
```

---

## 🔄 Real-Time WebSocket Implementation

### WebSocket API Structure

```
Connection URL: wss://your-api-id.execute-api.region.amazonaws.com/production

Routes:
- $connect: Authenticate and store connection
- $disconnect: Clean up connection
- sendMessage: Send message to conversation
- markRead: Mark messages as read
```

### Lambda Function for WebSocket

```typescript
// websocket-handler.ts
import { APIGatewayProxyWebsocketHandlerV2 } from 'aws-lambda';
import { DynamoDBDocumentClient, PutCommand } from '@aws-sdk/lib-dynamodb';

// Store connection
export const connectHandler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const connectionId = event.requestContext.connectionId;
  const userId = event.queryStringParameters?.userId;

  await docClient.send(new PutCommand({
    TableName: 'WebSocketConnections',
    Item: {
      connectionId,
      userId,
      timestamp: Date.now()
    }
  }));

  return { statusCode: 200, body: 'Connected' };
};

// Handle disconnect
export const disconnectHandler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const connectionId = event.requestContext.connectionId;

  await docClient.send(new DeleteCommand({
    TableName: 'WebSocketConnections',
    Key: { connectionId }
  }));

  return { statusCode: 200, body: 'Disconnected' };
};

// Send message via WebSocket
export const sendMessageHandler: APIGatewayProxyWebsocketHandlerV2 = async (event) => {
  const body = JSON.parse(event.body || '{}');
  const { conversationId, content } = body;

  // Save message to DynamoDB
  const message = await sendMessage(
    conversationId,
    body.senderId,
    body.senderType,
    content
  );

  // Get recipient connection
  const recipientId = body.recipientId;
  const connection = await getConnectionByUserId(recipientId);

  if (connection) {
    // Send to recipient via WebSocket
    await postToConnection(connection.connectionId, message);
  }

  return { statusCode: 200, body: 'Message sent' };
};
```

### DynamoDB Streams Trigger

```typescript
// stream-processor.ts
import { DynamoDBStreamHandler } from 'aws-lambda';
import { ApiGatewayManagementApiClient, PostToConnectionCommand } from '@aws-sdk/client-apigatewaymanagementapi';

export const handler: DynamoDBStreamHandler = async (event) => {
  for (const record of event.Records) {
    if (record.eventName === 'INSERT' && record.dynamodb?.NewImage) {
      const message = unmarshall(record.dynamodb.NewImage);

      // Get recipient connection
      const recipientId = getRecipientId(message);
      const connection = await getConnectionByUserId(recipientId);

      if (connection) {
        // Send real-time notification
        const client = new ApiGatewayManagementApiClient({
          endpoint: process.env.WEBSOCKET_ENDPOINT
        });

        await client.send(new PostToConnectionCommand({
          ConnectionId: connection.connectionId,
          Data: JSON.stringify({
            type: 'NEW_MESSAGE',
            message
          })
        }));
      }
    }
  }
};
```

---

## 🧪 Testing Queries

### Test User Authentication

```bash
# Sign Up
curl -X POST https://your-api.com/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User",
    "userType": "customer"
  }'

# Sign In
curl -X POST https://your-api.com/auth/signin \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

### Test Messaging

```bash
# Get conversations
curl -X GET https://your-api.com/conversations \
  -H "Authorization: Bearer YOUR_TOKEN"

# Send message
curl -X POST https://your-api.com/conversations/user#123#vendor#456/messages \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "Hello, do you have this product?",
    "messageType": "text"
  }'

# Get messages
curl -X GET https://your-api.com/conversations/user#123#vendor#456/messages \
  -H "Authorization: Bearer YOUR_TOKEN"

# Mark as read
curl -X PUT https://your-api.com/conversations/user#123#vendor#456/read \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 📊 Monitoring & Optimization

### CloudWatch Metrics to Monitor

```
1. DynamoDB Metrics:
   - ConsumedReadCapacityUnits
   - ConsumedWriteCapacityUnits
   - UserErrors (throttling)
   - SystemErrors

2. Lambda Metrics:
   - Invocations
   - Duration
   - Errors
   - Throttles

3. API Gateway Metrics:
   - Count (requests)
   - Latency
   - 4XXError
   - 5XXError
```

### Cost Optimization Tips

```
1. Use DynamoDB On-Demand for unpredictable workloads
2. Enable auto-scaling for provisioned capacity
3. Use projection types wisely in GSIs
4. Implement caching with DAX for read-heavy tables
5. Archive old messages to S3 using TTL
6. Use batch operations to reduce API calls
7. Compress large message content
8. Implement pagination for all list operations
```

---

## 🔒 Security Checklist

- ✅ Hash passwords with bcrypt (cost factor 12+)
- ✅ Use JWT with short expiration (15 minutes)
- ✅ Implement refresh token rotation
- ✅ Enable DynamoDB encryption at rest
- ✅ Use HTTPS for all API calls
- ✅ Implement rate limiting (API Gateway)
- ✅ Validate all user inputs
- ✅ Use IAM roles with least privilege
- ✅ Enable CloudTrail for audit logs
- ✅ Implement CORS properly
- ✅ Sanitize user-generated content
- ✅ Use AWS WAF for API protection

---

## 🎯 Next Steps

1. **Phase 1**: Create tables and test locally
2. **Phase 2**: Implement authentication endpoints
3. **Phase 3**: Implement messaging endpoints
4. **Phase 4**: Set up WebSocket API
5. **Phase 5**: Configure DynamoDB Streams
6. **Phase 6**: Add push notifications (FCM)
7. **Phase 7**: Implement file uploads (S3)
8. **Phase 8**: Add search functionality (OpenSearch)
9. **Phase 9**: Load testing and optimization
10. **Phase 10**: Production deployment

---

## 📚 Additional Resources

- [DynamoDB Best Practices](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/best-practices.html)
- [API Gateway WebSocket APIs](https://docs.aws.amazon.com/apigateway/latest/developerguide/apigateway-websocket-api.html)
- [DynamoDB Streams](https://docs.aws.amazon.com/amazondynamodb/latest/developerguide/Streams.html)
- [JWT Best Practices](https://tools.ietf.org/html/rfc8725)
