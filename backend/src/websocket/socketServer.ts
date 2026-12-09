import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { PutCommand, ScanCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';
import ddbDocClient from '../config/db';
import { v4 as uuidv4 } from 'uuid';

const tableName = process.env.DYNAMO_TABLE || 'Messages';

interface User {
  userId: string;
  userType: 'user' | 'vendor';
  socketId: string;
  online: boolean;
}

interface Message {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderType: 'user' | 'vendor';
  content: string;
  timestamp: number;
  read: boolean;
  delivered: boolean;
}

class SocketServer {
  private io: SocketIOServer;
  private connectedUsers: Map<string, User> = new Map();

  constructor(httpServer: HTTPServer) {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: process.env.CLIENT_URL || "http://localhost:5173",
        methods: ["GET", "POST"]
      }
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`User connected: ${socket.id}`);

      // Handle user authentication
      socket.on('authenticate', async (data: { userId: string; userType: 'user' | 'vendor' }) => {
        try {
          const user: User = {
            userId: data.userId,
            userType: data.userType,
            socketId: socket.id,
            online: true
          };

          this.connectedUsers.set(data.userId, user);
          
          // Join user to their personal room
          socket.join(`user_${data.userId}`);
          
          // Join vendor to vendor room if applicable
          if (data.userType === 'vendor') {
            socket.join('vendors');
          }

          // Notify about user going online
          socket.broadcast.emit('user_status_changed', {
            userId: data.userId,
            userType: data.userType,
            online: true
          });

          console.log(`User ${data.userId} authenticated and online`);
        } catch (error) {
          console.error('Authentication error:', error);
          socket.emit('auth_error', { message: 'Authentication failed' });
        }
      });

      // Handle joining conversation
      socket.on('join_conversation', async (data: { conversationId: string }) => {
        try {
          socket.join(`conversation_${data.conversationId}`);
          
          // Mark messages as read
          await this.markMessagesAsRead(data.conversationId, socket.id);
          
          socket.emit('joined_conversation', { conversationId: data.conversationId });
        } catch (error) {
          console.error('Join conversation error:', error);
          socket.emit('join_error', { message: 'Failed to join conversation' });
        }
      });

      // Handle sending messages
      socket.on('send_message', async (data: {
        conversationId: string;
        senderId: string;
        senderType: 'user' | 'vendor';
        content: string;
      }) => {
        try {
          const message: Message = {
            messageId: uuidv4(),
            conversationId: data.conversationId,
            senderId: data.senderId,
            senderType: data.senderType,
            content: data.content,
            timestamp: Date.now(),
            read: false,
            delivered: false
          };

          // Save message to database
          await this.saveMessage(message);

          // Emit message to conversation participants
          this.io.to(`conversation_${data.conversationId}`).emit('new_message', {
            messageId: message.messageId,
            conversationId: message.conversationId,
            senderId: message.senderId,
            senderType: message.senderType,
            content: message.content,
            timestamp: message.timestamp,
            read: message.read,
            delivered: message.delivered
          });

          // Mark as delivered
          setTimeout(() => {
            this.markMessageAsDelivered(message.messageId);
            this.io.to(`conversation_${data.conversationId}`).emit('message_delivered', {
              messageId: message.messageId
            });
          }, 1000);

          console.log(`Message sent in conversation ${data.conversationId}`);
        } catch (error) {
          console.error('Send message error:', error);
          socket.emit('message_error', { message: 'Failed to send message' });
        }
      });

      // Handle typing indicators
      socket.on('typing_start', (data: { conversationId: string; userId: string }) => {
        socket.to(`conversation_${data.conversationId}`).emit('user_typing', {
          userId: data.userId,
          isTyping: true
        });
      });

      socket.on('typing_stop', (data: { conversationId: string; userId: string }) => {
        socket.to(`conversation_${data.conversationId}`).emit('user_typing', {
          userId: data.userId,
          isTyping: false
        });
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
        
        // Find and update user status
        for (const [userId, user] of this.connectedUsers.entries()) {
          if (user.socketId === socket.id) {
            this.connectedUsers.delete(userId);
            
            // Notify about user going offline
            socket.broadcast.emit('user_status_changed', {
              userId: user.userId,
              userType: user.userType,
              online: false
            });
            
            console.log(`User ${userId} went offline`);
            break;
          }
        }
      });
    });
  }

  private async saveMessage(message: Message) {
    try {
      await ddbDocClient.send(
        new PutCommand({
          TableName: tableName,
          Item: {
            PK: `CONVERSATION#${message.conversationId}`,
            SK: `MESSAGE#${message.messageId}`,
            ...message
          }
        })
      );
    } catch (error) {
      console.error('Error saving message:', error);
      throw error;
    }
  }

  private async markMessagesAsRead(conversationId: string, socketId: string) {
    try {
      // Find the user who is marking messages as read
      let currentUserId: string | null = null;
      for (const [userId, user] of this.connectedUsers.entries()) {
        if (user.socketId === socketId) {
          currentUserId = user.userId;
          break;
        }
      }

      if (!currentUserId) return;

      // Update all unread messages in this conversation
      await ddbDocClient.send(
        new UpdateCommand({
          TableName: tableName,
          Key: {
            PK: `CONVERSATION#${conversationId}`,
            SK: `MESSAGE#${uuidv4()}` // This is a placeholder, in real implementation you'd need to scan and update each message
          },
          UpdateExpression: "SET read = :read, readAt = :readAt",
          ExpressionAttributeValues: {
            ":read": true,
            ":readAt": Date.now()
          }
        })
      );
    } catch (error) {
      console.error('Error marking messages as read:', error);
    }
  }

  private async markMessageAsDelivered(messageId: string) {
    try {
      // In a real implementation, you'd need to find the message and update it
      // This is a simplified version
      console.log(`Message ${messageId} delivered`);
    } catch (error) {
      console.error('Error marking message as delivered:', error);
    }
  }

  // Method to send notification to vendor
  public notifyVendor(vendorId: string, notification: any) {
    this.io.to(`user_${vendorId}`).emit('vendor_notification', notification);
  }

  // Method to send notification to user
  public notifyUser(userId: string, notification: any) {
    this.io.to(`user_${userId}`).emit('user_notification', notification);
  }

  // Method to broadcast to all vendors
  public broadcastToVendors(event: string, data: any) {
    this.io.to('vendors').emit(event, data);
  }

  public getConnectedUsers(): User[] {
    return Array.from(this.connectedUsers.values());
  }
}

export default SocketServer;
