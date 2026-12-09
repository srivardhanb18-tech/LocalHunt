import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, GetCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { Conversation, Message, generateConversationId } from '../models/types';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

// Get or Create Conversation
export async function getOrCreateConversation(
  userId: string,
  vendorId: string,
  userName: string,
  vendorName: string,
  vendorBusiness: string
) {
  const conversationId = generateConversationId(userId, vendorId);

  // Try to get existing conversation
  const result = await docClient.send(new GetCommand({
    TableName: 'LocalHunt_Conversations',
    Key: { conversation_id: conversationId }
  }));

  if (result.Item) {
    return result.Item as Conversation;
  }

  // Create new conversation
  const conversation: Conversation = {
    conversation_id: conversationId,
    user_id: userId,
    vendor_id: vendorId,
    user_name: userName,
    vendor_name: vendorName,
    vendor_business: vendorBusiness,
    last_message: '',
    last_message_timestamp: Date.now(),
    last_message_sender: 'user',
    unread_count_user: 0,
    unread_count_vendor: 0,
    created_at: Date.now(),
    updated_at: Date.now(),
    status: 'active'
  };

  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Conversations',
    Item: conversation
  }));

  return conversation;
}

// Get User Conversations
export async function getUserConversations(userId: string, limit = 20, lastKey?: any) {
  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Conversations',
    IndexName: 'UserConversationsIndex',
    KeyConditionExpression: 'user_id = :userId',
    ExpressionAttributeValues: { ':userId': userId },
    ScanIndexForward: false, // Sort descending
    Limit: limit,
    ExclusiveStartKey: lastKey
  }));

  return {
    conversations: result.Items as Conversation[],
    lastKey: result.LastEvaluatedKey
  };
}

// Get Vendor Conversations
export async function getVendorConversations(vendorId: string, limit = 20, lastKey?: any) {
  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Conversations',
    IndexName: 'VendorConversationsIndex',
    KeyConditionExpression: 'vendor_id = :vendorId',
    ExpressionAttributeValues: { ':vendorId': vendorId },
    ScanIndexForward: false,
    Limit: limit,
    ExclusiveStartKey: lastKey
  }));

  return {
    conversations: result.Items as Conversation[],
    lastKey: result.LastEvaluatedKey
  };
}

// Send Message
export async function sendMessage(
  conversationId: string,
  senderId: string,
  senderType: 'user' | 'vendor',
  content: string,
  messageType: 'text' | 'image' | 'file' = 'text',
  attachments?: string[]
) {
  const timestamp = Date.now();

  const message: Message = {
    message_id: uuidv4(),
    conversation_id: conversationId,
    timestamp,
    sender_id: senderId,
    sender_type: senderType,
    content,
    message_type: messageType,
    attachments,
    read_by_user: senderType === 'user',
    read_by_vendor: senderType === 'vendor',
    status: 'sent',
    edited: false,
    deleted: false
  };

  // Save message
  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Messages',
    Item: message
  }));

  // Update conversation
  const unreadField = senderType === 'user' ? 'unread_count_vendor' : 'unread_count_user';
  
  await docClient.send(new UpdateCommand({
    TableName: 'LocalHunt_Conversations',
    Key: { conversation_id: conversationId },
    UpdateExpression: `SET last_message = :msg, last_message_timestamp = :ts, 
                       last_message_sender = :sender, ${unreadField} = ${unreadField} + :inc, 
                       updated_at = :ts`,
    ExpressionAttributeValues: {
      ':msg': content,
      ':ts': timestamp,
      ':sender': senderType,
      ':inc': 1
    }
  }));

  return message;
}

// Get Messages
export async function getMessages(
  conversationId: string,
  limit = 50,
  lastKey?: any
) {
  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Messages',
    KeyConditionExpression: 'conversation_id = :convId',
    ExpressionAttributeValues: { ':convId': conversationId },
    ScanIndexForward: false, // Most recent first
    Limit: limit,
    ExclusiveStartKey: lastKey
  }));

  return {
    messages: result.Items as Message[],
    lastKey: result.LastEvaluatedKey
  };
}

// Mark Messages as Read
export async function markMessagesAsRead(
  conversationId: string,
  userType: 'user' | 'vendor'
) {
  const readField = userType === 'user' ? 'read_by_user' : 'read_by_vendor';
  const unreadField = userType === 'user' ? 'unread_count_user' : 'unread_count_vendor';

  // Get unread messages
  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Messages',
    KeyConditionExpression: 'conversation_id = :convId',
    FilterExpression: `${readField} = :false`,
    ExpressionAttributeValues: {
      ':convId': conversationId,
      ':false': false
    }
  }));

  // Update each message (in production, use batch operations)
  const updatePromises = (result.Items || []).map(msg =>
    docClient.send(new UpdateCommand({
      TableName: 'LocalHunt_Messages',
      Key: {
        conversation_id: conversationId,
        timestamp: msg.timestamp
      },
      UpdateExpression: `SET ${readField} = :true, read_at = :now, #status = :read`,
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':true': true,
        ':now': Date.now(),
        ':read': 'read'
      }
    }))
  );

  await Promise.all(updatePromises);

  // Reset unread count in conversation
  await docClient.send(new UpdateCommand({
    TableName: 'LocalHunt_Conversations',
    Key: { conversation_id: conversationId },
    UpdateExpression: `SET ${unreadField} = :zero`,
    ExpressionAttributeValues: { ':zero': 0 }
  }));

  return { success: true, messagesRead: result.Items?.length || 0 };
}

// Delete Message (soft delete)
export async function deleteMessage(conversationId: string, timestamp: number) {
  await docClient.send(new UpdateCommand({
    TableName: 'LocalHunt_Messages',
    Key: { conversation_id: conversationId, timestamp },
    UpdateExpression: 'SET deleted = :true',
    ExpressionAttributeValues: { ':true': true }
  }));

  return { success: true };
}

// Get Unread Count
export async function getUnreadCount(userId: string, userType: 'user' | 'vendor') {
  const indexName = userType === 'user' ? 'UserConversationsIndex' : 'VendorConversationsIndex';
  const keyName = userType === 'user' ? 'user_id' : 'vendor_id';
  const unreadField = userType === 'user' ? 'unread_count_user' : 'unread_count_vendor';

  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Conversations',
    IndexName: indexName,
    KeyConditionExpression: `${keyName} = :id`,
    ExpressionAttributeValues: { ':id': userId }
  }));

  const totalUnread = (result.Items || []).reduce(
    (sum, conv) => sum + (conv[unreadField] || 0),
    0
  );

  return { totalUnread, conversations: result.Items?.length || 0 };
}
