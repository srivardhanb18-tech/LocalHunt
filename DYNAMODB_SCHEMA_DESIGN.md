# DynamoDB Schema Design - LocalHunt

## 📊 Current Tables Analysis

### Issues with Current Design:
1. **Reviews Table**: Using `vendor_id` as partition key causes hot partitions for popular vendors
2. **Vendors Table**: Good design, but missing GSI for category-based queries
3. **No authentication or messaging infrastructure**

---

## 🎯 Optimized Schema Design

### 1️⃣ **Users Table**

**Purpose**: Store user and vendor authentication data

```
Table Name: Users
Partition Key: user_id (String)
Sort Key: None

Attributes:
- user_id (String) - UUID
- email (String) - Unique
- password_hash (String) - bcrypt hashed
- user_type (String) - "customer" | "vendor"
- name (String)
- phone (String)
- avatar (String) - URL
- vendor_id (String) - Only for vendors, links to Vendors table
- created_at (Number) - Unix timestamp
- updated_at (Number)
- last_login (Number)
- status (String) - "active" | "suspended" | "deleted"
- email_verified (Boolean)
- fcm_token (String) - For push notifications

GSI-1: EmailIndex
- Partition Key: email (String)
- Purpose: Login by email lookup
```

**Why this design?**
- `user_id` as PK ensures even distribution
- Email GSI enables O(1) login lookups
- Supports both customers and vendors in one table (single-table design consideration)

---

### 2️⃣ **Conversations Table**

**Purpose**: Store conversation metadata between users and vendors

```
Table Name: Conversations
Partition Key: conversation_id (String)
Sort Key: None

Attributes:
- conversation_id (String) - Format: "user#{user_id}#vendor#{vendor_id}"
- user_id (String)
- vendor_id (String)
- user_name (String)
- user_avatar (String)
- vendor_name (String)
- vendor_avatar (String)
- vendor_business (String)
- last_message (String)
- last_message_timestamp (Number)
- last_message_sender (String) - "user" | "vendor"
- unread_count_user (Number)
- unread_count_vendor (Number)
- created_at (Number)
- updated_at (Number)
- status (String) - "active" | "archived" | "blocked"

GSI-1: UserConversationsIndex
- Partition Key: user_id (String)
- Sort Key: last_message_timestamp (Number)
- Purpose: Get all conversations for a user, sorted by recent activity

GSI-2: VendorConversationsIndex
- Partition Key: vendor_id (String)
- Sort Key: last_message_timestamp (Number)
- Purpose: Get all conversations for a vendor, sorted by recent activity
```

**Why this design?**
- Composite conversation_id prevents duplicates
- GSIs enable efficient queries for both users and vendors
- Denormalized data (names, avatars) reduces joins
- Separate unread counts for each participant

---

### 3️⃣ **Messages Table**

**Purpose**: Store individual messages

```
Table Name: Messages
Partition Key: conversation_id (String)
Sort Key: timestamp (Number)

Attributes:
- message_id (String) - UUID
- conversation_id (String)
- timestamp (Number) - Unix timestamp in milliseconds
- sender_id (String)
- sender_type (String) - "user" | "vendor"
- content (String)
- message_type (String) - "text" | "image" | "file"
- attachments (List) - Array of URLs
- read_by_user (Boolean)
- read_by_vendor (Boolean)
- read_at (Number)
- status (String) - "sent" | "delivered" | "read"
- edited (Boolean)
- edited_at (Number)
- deleted (Boolean)

LSI-1: UnreadMessagesIndex (Optional)
- Partition Key: conversation_id (String)
- Sort Key: read_by_user (Boolean) + timestamp
- Purpose: Query unread messages efficiently
```

**Why this design?**
- `conversation_id` as PK groups all messages together
- `timestamp` as SK enables chronological ordering
- Efficient pagination with Query operations
- Read receipts tracked per participant

---

### 4️⃣ **Sessions Table** (Optional - for JWT alternative)

**Purpose**: Manage active user sessions

```
Table Name: Sessions
Partition Key: session_id (String)
Sort Key: None

Attributes:
- session_id (String) - UUID
- user_id (String)
- refresh_token (String)
- device_info (String)
- ip_address (String)
- created_at (Number)
- expires_at (Number)
- last_activity (Number)

TTL: expires_at (Number)

GSI-1: UserSessionsIndex
- Partition Key: user_id (String)
- Sort Key: created_at (Number)
- Purpose: Get all active sessions for a user
```

**Why this design?**
- DynamoDB TTL automatically deletes expired sessions
- Supports multiple device sessions
- Enables session revocation

---

### 5️⃣ **Updated Reviews Table**

**Optimized Design:**

```
Table Name: Reviews
Partition Key: vendor_id (String)
Sort Key: created_at (Number)

Attributes:
- review_id (String) - UUID
- vendor_id (String)
- user_id (String)
- user_name (String)
- user_avatar (String)
- rating (Number)
- comment (String)
- photos (List)
- created_at (Number)
- updated_at (Number)
- helpful_count (Number)
- not_helpful_count (Number)
- verified_purchase (Boolean)
- status (String) - "active" | "flagged" | "deleted"
- response_from_owner (Map)
  - response_text (String)
  - responded_at (Number)

GSI-1: UserReviewsIndex
- Partition Key: user_id (String)
- Sort Key: created_at (Number)
- Purpose: Get all reviews by a user

GSI-2: RatingIndex
- Partition Key: vendor_id (String)
- Sort Key: rating (Number)
- Purpose: Filter reviews by rating
```

**Improvements:**
- Changed SK from `review_id` to `created_at` for chronological ordering
- Added GSI for user's review history
- Rating-based filtering GSI

---

### 6️⃣ **Updated Vendors Table**

**Optimized Design:**

```
Table Name: Vendors
Partition Key: vendor_id (String)
Sort Key: None

Attributes:
- vendor_id (String) - UUID
- name (String)
- category (String)
- subcategory (String)
- address (String)
- area (String)
- latitude (Number)
- longitude (Number)
- phone (String)
- website (String)
- price_range (String)
- rating (Number)
- review_count (Number)
- verified_business (Boolean)
- status (String) - "active" | "pending" | "suspended"
- created_at (Number)
- updated_at (Number)
- images (List) - Array of image URLs
- business_hours (Map)
- amenities (List)
- description (String)

GSI-1: CategoryIndex
- Partition Key: category (String)
- Sort Key: rating (Number)
- Purpose: Get vendors by category, sorted by rating

GSI-2: AreaIndex
- Partition Key: area (String)
- Sort Key: rating (Number)
- Purpose: Get vendors by area, sorted by rating

GSI-3: StatusIndex
- Partition Key: status (String)
- Sort Key: created_at (Number)
- Purpose: Admin queries for pending/suspended vendors
```

---

## 🔍 Query Patterns & Access Patterns

### Authentication Queries:

```javascript
// 1. Sign Up - Create user
PutItem(Users, {user_id, email, password_hash, ...})

// 2. Sign In - Get user by email
Query(Users.EmailIndex, {email: "user@example.com"})

// 3. Get user profile
GetItem(Users, {user_id})

// 4. Update user profile
UpdateItem(Users, {user_id})
```

### Messaging Queries:

```javascript
// 1. Get all conversations for a user (sorted by recent)
Query(Conversations.UserConversationsIndex, {
  user_id: "user123",
  SortKey: last_message_timestamp DESC,
  Limit: 20
})

// 2. Get all conversations for a vendor
Query(Conversations.VendorConversationsIndex, {
  vendor_id: "vendor456",
  SortKey: last_message_timestamp DESC
})

// 3. Get or create conversation
conversation_id = "user#user123#vendor#vendor456"
GetItem(Conversations, {conversation_id})
// If not exists, PutItem

// 4. Get messages in a conversation (paginated)
Query(Messages, {
  conversation_id: "user#user123#vendor#vendor456",
  SortKey: timestamp DESC,
  Limit: 50,
  ExclusiveStartKey: lastEvaluatedKey
})

// 5. Send a message
PutItem(Messages, {message_id, conversation_id, timestamp, ...})
UpdateItem(Conversations, {
  conversation_id,
  last_message,
  last_message_timestamp,
  unread_count_vendor += 1
})

// 6. Mark messages as read
BatchUpdateItem(Messages, {
  conversation_id,
  read_by_user: true,
  read_at: timestamp
})
UpdateItem(Conversations, {
  conversation_id,
  unread_count_user: 0
})

// 7. Get unread message count
GetItem(Conversations, {conversation_id})
// Use unread_count_user or unread_count_vendor
```

### Review Queries:

```javascript
// 1. Get reviews for a vendor (paginated)
Query(Reviews, {
  vendor_id: "vendor123",
  SortKey: created_at DESC,
  Limit: 20
})

// 2. Get reviews by rating
Query(Reviews.RatingIndex, {
  vendor_id: "vendor123",
  rating: 5
})

// 3. Get user's review history
Query(Reviews.UserReviewsIndex, {
  user_id: "user123",
  SortKey: created_at DESC
})
```

### Vendor Queries:

```javascript
// 1. Get vendors by category
Query(Vendors.CategoryIndex, {
  category: "Restaurant",
  SortKey: rating DESC,
  Limit: 20
})

// 2. Get vendors by area
Query(Vendors.AreaIndex, {
  area: "Banjara Hills",
  SortKey: rating DESC
})

// 3. Get vendor details
GetItem(Vendors, {vendor_id})
```

---

## 💰 Cost Optimization Strategies

### 1. **Use On-Demand Pricing for Low Traffic Tables**
- Sessions table (sporadic access)
- Reviews table (write-heavy, read-light)

### 2. **Use Provisioned Capacity for High Traffic Tables**
- Messages table (predictable traffic)
- Conversations table (frequent reads)
- Auto-scaling enabled

### 3. **DynamoDB Streams**
- Enable streams on Messages table
- Trigger Lambda for real-time notifications
- Update conversation metadata automatically

### 4. **TTL (Time To Live)**
- Sessions table: Auto-delete expired sessions
- Messages table: Archive old messages (>1 year) to S3

### 5. **Sparse Indexes**
- Only index items that need to be queried
- Use conditional writes to reduce index size

### 6. **Batch Operations**
- Use BatchGetItem for multiple conversations
- Use BatchWriteItem for bulk message reads

### 7. **Projection Types**
- Use KEYS_ONLY or INCLUDE for GSIs
- Avoid ALL projection unless necessary

---

## 🚀 Scalability Considerations

### 1. **Partition Key Design**
- ✅ `user_id` and `vendor_id` provide good distribution
- ✅ `conversation_id` composite key prevents hot partitions
- ✅ Avoid using category alone as PK (use as GSI)

### 2. **Hot Partition Prevention**
- Messages table: conversation_id distributes load
- Reviews table: vendor_id + timestamp prevents hot keys
- Add random suffix for extremely popular vendors if needed

### 3. **Read/Write Capacity**
```
Estimated RCU/WCU per table (for 10K active users):

Users: 5 RCU / 2 WCU (on-demand)
Conversations: 50 RCU / 20 WCU (provisioned + auto-scaling)
Messages: 200 RCU / 100 WCU (provisioned + auto-scaling)
Sessions: 10 RCU / 5 WCU (on-demand)
Reviews: 20 RCU / 10 WCU (on-demand)
Vendors: 100 RCU / 5 WCU (provisioned)
```

### 4. **Caching Strategy**
- Use DAX (DynamoDB Accelerator) for:
  - Vendor details (frequently read)
  - User profiles (frequently read)
  - Conversation metadata
- Cache TTL: 5-15 minutes

### 5. **Real-Time Updates**
```
Architecture:
User/Vendor → API Gateway → Lambda → DynamoDB
                                    ↓
                              DynamoDB Streams
                                    ↓
                              Lambda Trigger
                                    ↓
                          WebSocket API (API Gateway)
                                    ↓
                              Connected Clients
```

---

## 🔐 Security Best Practices

### 1. **Authentication Flow**
```
1. Sign Up:
   - Hash password with bcrypt (cost factor: 12)
   - Store in Users table
   - Send verification email

2. Sign In:
   - Query Users.EmailIndex
   - Verify password hash
   - Generate JWT (access + refresh tokens)
   - Store refresh token in Sessions table

3. Token Refresh:
   - Verify refresh token from Sessions table
   - Generate new access token
   - Update last_activity timestamp
```

### 2. **Authorization**
- Use IAM roles for Lambda functions
- Implement row-level security in Lambda
- Validate user owns the conversation before querying messages

### 3. **Data Encryption**
- Enable encryption at rest (DynamoDB default)
- Use HTTPS for all API calls
- Encrypt sensitive fields (phone, email) with KMS

### 4. **Rate Limiting**
- API Gateway throttling: 1000 req/sec per user
- Lambda concurrency limits
- DynamoDB adaptive capacity

---

## 📝 Migration Strategy

### Phase 1: Create New Tables
1. Create Users, Conversations, Messages, Sessions tables
2. Set up GSIs
3. Enable DynamoDB Streams on Messages

### Phase 2: Update Existing Tables
1. Add GSIs to Reviews table
2. Add GSIs to Vendors table
3. Backfill data if needed

### Phase 3: Implement Authentication
1. Build Lambda functions for auth
2. Integrate with API Gateway
3. Test with dummy accounts

### Phase 4: Implement Messaging
1. Build Lambda functions for messaging
2. Set up WebSocket API
3. Implement real-time notifications

### Phase 5: Testing & Optimization
1. Load testing with realistic data
2. Monitor CloudWatch metrics
3. Adjust capacity and indexes

---

## 📊 Estimated Monthly Costs (10K active users)

```
DynamoDB:
- Users: $5 (on-demand)
- Conversations: $30 (provisioned)
- Messages: $150 (provisioned)
- Sessions: $3 (on-demand)
- Reviews: $10 (on-demand)
- Vendors: $20 (provisioned)

Lambda:
- Auth functions: $10
- Messaging functions: $50
- Stream processors: $20

API Gateway:
- REST API: $35
- WebSocket API: $25

Total: ~$358/month

With DAX caching: +$50/month
With CloudWatch logs: +$20/month

Grand Total: ~$428/month
```

---

## 🎯 Key Takeaways

1. ✅ **Single-table design** for Users (both customers and vendors)
2. ✅ **Composite keys** for Conversations prevent duplicates
3. ✅ **GSIs** enable efficient queries for all access patterns
4. ✅ **DynamoDB Streams** for real-time updates
5. ✅ **TTL** for automatic session cleanup
6. ✅ **Denormalization** reduces expensive joins
7. ✅ **Partition key design** prevents hot partitions
8. ✅ **Cost-optimized** with on-demand and provisioned mix

This design supports:
- 🔐 Secure authentication
- 💬 Real-time messaging
- 📈 Horizontal scalability
- 💰 Cost-effectiveness
- ⚡ Low latency queries
