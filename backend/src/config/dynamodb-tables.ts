import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { 
  CreateTableCommand, 
  CreateTableCommandInput,
  BillingMode,
  ProjectionType,
  ScalarAttributeType,
  KeyType
} from '@aws-sdk/client-dynamodb';

const client = new DynamoDBClient({ region: process.env.AWS_REGION || 'us-east-1' });

// 1. Users Table
const usersTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Users',
  KeySchema: [
    { AttributeName: 'user_id', KeyType: KeyType.HASH }
  ],
  AttributeDefinitions: [
    { AttributeName: 'user_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'email', AttributeType: ScalarAttributeType.S }
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: 'EmailIndex',
      KeySchema: [
        { AttributeName: 'email', KeyType: KeyType.HASH }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 2
      }
    }
  ],
  BillingMode: BillingMode.PAY_PER_REQUEST,
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// 2. Conversations Table
const conversationsTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Conversations',
  KeySchema: [
    { AttributeName: 'conversation_id', KeyType: KeyType.HASH }
  ],
  AttributeDefinitions: [
    { AttributeName: 'conversation_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'user_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'vendor_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'last_message_timestamp', AttributeType: ScalarAttributeType.N }
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: 'UserConversationsIndex',
      KeySchema: [
        { AttributeName: 'user_id', KeyType: KeyType.HASH },
        { AttributeName: 'last_message_timestamp', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 10,
        WriteCapacityUnits: 5
      }
    },
    {
      IndexName: 'VendorConversationsIndex',
      KeySchema: [
        { AttributeName: 'vendor_id', KeyType: KeyType.HASH },
        { AttributeName: 'last_message_timestamp', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 10,
        WriteCapacityUnits: 5
      }
    }
  ],
  BillingMode: BillingMode.PROVISIONED,
  ProvisionedThroughput: {
    ReadCapacityUnits: 20,
    WriteCapacityUnits: 10
  },
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// 3. Messages Table
const messagesTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Messages',
  KeySchema: [
    { AttributeName: 'conversation_id', KeyType: KeyType.HASH },
    { AttributeName: 'timestamp', KeyType: KeyType.RANGE }
  ],
  AttributeDefinitions: [
    { AttributeName: 'conversation_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'timestamp', AttributeType: ScalarAttributeType.N }
  ],
  BillingMode: BillingMode.PROVISIONED,
  ProvisionedThroughput: {
    ReadCapacityUnits: 50,
    WriteCapacityUnits: 25
  },
  StreamSpecification: {
    StreamEnabled: true,
    StreamViewType: 'NEW_AND_OLD_IMAGES'
  },
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// 4. Sessions Table
const sessionsTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Sessions',
  KeySchema: [
    { AttributeName: 'session_id', KeyType: KeyType.HASH }
  ],
  AttributeDefinitions: [
    { AttributeName: 'session_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'user_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'created_at', AttributeType: ScalarAttributeType.N }
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: 'UserSessionsIndex',
      KeySchema: [
        { AttributeName: 'user_id', KeyType: KeyType.HASH },
        { AttributeName: 'created_at', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 2
      }
    }
  ],
  BillingMode: BillingMode.PAY_PER_REQUEST,
  TimeToLiveSpecification: {
    Enabled: true,
    AttributeName: 'expires_at'
  },
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// 5. Updated Reviews Table
const reviewsTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Reviews',
  KeySchema: [
    { AttributeName: 'vendor_id', KeyType: KeyType.HASH },
    { AttributeName: 'created_at', KeyType: KeyType.RANGE }
  ],
  AttributeDefinitions: [
    { AttributeName: 'vendor_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'created_at', AttributeType: ScalarAttributeType.N },
    { AttributeName: 'user_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'rating', AttributeType: ScalarAttributeType.N }
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: 'UserReviewsIndex',
      KeySchema: [
        { AttributeName: 'user_id', KeyType: KeyType.HASH },
        { AttributeName: 'created_at', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 2
      }
    },
    {
      IndexName: 'RatingIndex',
      KeySchema: [
        { AttributeName: 'vendor_id', KeyType: KeyType.HASH },
        { AttributeName: 'rating', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 2
      }
    }
  ],
  BillingMode: BillingMode.PAY_PER_REQUEST,
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// 6. Updated Vendors Table
const vendorsTable: CreateTableCommandInput = {
  TableName: 'LocalHunt_Vendors',
  KeySchema: [
    { AttributeName: 'vendor_id', KeyType: KeyType.HASH }
  ],
  AttributeDefinitions: [
    { AttributeName: 'vendor_id', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'category', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'area', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'rating', AttributeType: ScalarAttributeType.N },
    { AttributeName: 'status', AttributeType: ScalarAttributeType.S },
    { AttributeName: 'created_at', AttributeType: ScalarAttributeType.N }
  ],
  GlobalSecondaryIndexes: [
    {
      IndexName: 'CategoryIndex',
      KeySchema: [
        { AttributeName: 'category', KeyType: KeyType.HASH },
        { AttributeName: 'rating', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 20,
        WriteCapacityUnits: 5
      }
    },
    {
      IndexName: 'AreaIndex',
      KeySchema: [
        { AttributeName: 'area', KeyType: KeyType.HASH },
        { AttributeName: 'rating', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.ALL },
      ProvisionedThroughput: {
        ReadCapacityUnits: 15,
        WriteCapacityUnits: 3
      }
    },
    {
      IndexName: 'StatusIndex',
      KeySchema: [
        { AttributeName: 'status', KeyType: KeyType.HASH },
        { AttributeName: 'created_at', KeyType: KeyType.RANGE }
      ],
      Projection: { ProjectionType: ProjectionType.KEYS_ONLY },
      ProvisionedThroughput: {
        ReadCapacityUnits: 5,
        WriteCapacityUnits: 2
      }
    }
  ],
  BillingMode: BillingMode.PROVISIONED,
  ProvisionedThroughput: {
    ReadCapacityUnits: 30,
    WriteCapacityUnits: 5
  },
  Tags: [{ Key: 'Environment', Value: 'Production' }]
};

// Create all tables
export async function createAllTables() {
  const tables = [
    { name: 'Users', config: usersTable },
    { name: 'Conversations', config: conversationsTable },
    { name: 'Messages', config: messagesTable },
    { name: 'Sessions', config: sessionsTable },
    { name: 'Reviews', config: reviewsTable },
    { name: 'Vendors', config: vendorsTable }
  ];

  for (const table of tables) {
    try {
      console.log(`Creating ${table.name} table...`);
      await client.send(new CreateTableCommand(table.config));
      console.log(`✅ ${table.name} table created successfully`);
    } catch (error: any) {
      if (error.name === 'ResourceInUseException') {
        console.log(`⚠️  ${table.name} table already exists`);
      } else {
        console.error(`❌ Error creating ${table.name} table:`, error);
      }
    }
  }
}

// Export table configurations
export const tableConfigs = {
  users: usersTable,
  conversations: conversationsTable,
  messages: messagesTable,
  sessions: sessionsTable,
  reviews: reviewsTable,
  vendors: vendorsTable
};
