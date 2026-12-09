import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, PutCommand, QueryCommand, GetCommand } from '@aws-sdk/lib-dynamodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { User, Session } from '../models/types';

const client = new DynamoDBClient({});
const docClient = DynamoDBDocumentClient.from(client);

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '15m';
const REFRESH_TOKEN_EXPIRES_IN = 7 * 24 * 60 * 60 * 1000; // 7 days

// Sign Up
export async function signUp(
  email: string,
  password: string,
  name: string,
  userType: 'customer' | 'vendor',
  phone?: string
) {
  // Check if user exists
  const existingUser = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Users',
    IndexName: 'EmailIndex',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: { ':email': email }
  }));

  if (existingUser.Items && existingUser.Items.length > 0) {
    throw new Error('User already exists');
  }

  // Hash password
  const passwordHash = await bcrypt.hash(password, 12);

  // Create user
  const user: User = {
    user_id: uuidv4(),
    email,
    password_hash: passwordHash,
    user_type: userType,
    name,
    phone,
    created_at: Date.now(),
    updated_at: Date.now(),
    status: 'active',
    email_verified: false
  };

  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Users',
    Item: user
  }));

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user.user_id);

  // Create session
  await createSession(user.user_id, refreshToken);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken
  };
}

// Sign In
export async function signIn(email: string, password: string) {
  // Get user by email
  const result = await docClient.send(new QueryCommand({
    TableName: 'LocalHunt_Users',
    IndexName: 'EmailIndex',
    KeyConditionExpression: 'email = :email',
    ExpressionAttributeValues: { ':email': email }
  }));

  if (!result.Items || result.Items.length === 0) {
    throw new Error('Invalid credentials');
  }

  const user = result.Items[0] as User;

  // Verify password
  const isValid = await bcrypt.compare(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid credentials');
  }

  // Check user status
  if (user.status !== 'active') {
    throw new Error('Account is suspended or deleted');
  }

  // Update last login
  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Users',
    Item: { ...user, last_login: Date.now() }
  }));

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user.user_id);

  // Create session
  await createSession(user.user_id, refreshToken);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken
  };
}

// Refresh Token
export async function refreshAccessToken(refreshToken: string) {
  try {
    const decoded = jwt.verify(refreshToken, JWT_SECRET) as { userId: string };

    // Verify session exists
    const sessions = await docClient.send(new QueryCommand({
      TableName: 'LocalHunt_Sessions',
      IndexName: 'UserSessionsIndex',
      KeyConditionExpression: 'user_id = :userId',
      FilterExpression: 'refresh_token = :token',
      ExpressionAttributeValues: {
        ':userId': decoded.userId,
        ':token': refreshToken
      }
    }));

    if (!sessions.Items || sessions.Items.length === 0) {
      throw new Error('Invalid refresh token');
    }

    // Generate new access token
    const accessToken = jwt.sign({ userId: decoded.userId }, JWT_SECRET, {
      expiresIn: JWT_EXPIRES_IN
    });

    return { accessToken };
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
}

// Logout
export async function logout(sessionId: string) {
  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Sessions',
    Item: {
      session_id: sessionId,
      expires_at: Date.now() // Expire immediately
    }
  }));
}

// Helper Functions
function generateTokens(userId: string) {
  const accessToken = jwt.sign({ userId }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  });

  const refreshToken = jwt.sign({ userId }, JWT_SECRET, {
    expiresIn: '7d'
  });

  return { accessToken, refreshToken };
}

async function createSession(userId: string, refreshToken: string) {
  const session: Session = {
    session_id: uuidv4(),
    user_id: userId,
    refresh_token: refreshToken,
    created_at: Date.now(),
    expires_at: Date.now() + REFRESH_TOKEN_EXPIRES_IN,
    last_activity: Date.now()
  };

  await docClient.send(new PutCommand({
    TableName: 'LocalHunt_Sessions',
    Item: session
  }));

  return session;
}

function sanitizeUser(user: User) {
  const { password_hash, ...sanitized } = user;
  return sanitized;
}

// Verify JWT Token
export function verifyToken(token: string): { userId: string } {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch (error) {
    throw new Error('Invalid token');
  }
}
