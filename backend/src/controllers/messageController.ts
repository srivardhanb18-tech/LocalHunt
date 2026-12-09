import { Request, Response } from "express";
import { PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";
import ddbDocClient from "../config/db";
import { v4 as uuidv4 } from "uuid";

const tableName = process.env.DYNAMO_MESSAGES || "Messages";

export const sendMessage = async (req: Request, res: Response) => {
  try {
    const { senderId, receiverId, content } = req.body;
    const message = {
      messageId: uuidv4(),
      senderId,
      receiverId,
      content,
      timestamp: new Date().toISOString(),
    };

    await ddbDocClient.send(new PutCommand({ TableName: tableName, Item: message }));
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ message: "Error sending message", error });
  }
};

export const getMessages = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const data = await ddbDocClient.send(
      new QueryCommand({
        TableName: tableName,
        KeyConditionExpression: "receiverId = :u",
        ExpressionAttributeValues: { ":u": userId },
      })
    );
    res.json(data.Items);
  } catch (error) {
    res.status(500).json({ message: "Error fetching messages", error });
  }
};
