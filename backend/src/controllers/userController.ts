import { Request, Response } from "express";
import { PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import ddbDocClient from "../config/db";
import { User } from "../models/User";
import { v4 as uuidv4 } from "uuid";

const tableName = process.env.DYNAMO_TABLE || "Users";

export const createUser = async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    const user: User = {
      userId: uuidv4(),
      name,
      email,
      password,
    };

    await ddbDocClient.send(
      new PutCommand({
        TableName: tableName,
        Item: user,
      })
    );

    res.status(201).json(user);
  } catch (error) {
    res.status(500).json({ message: "Error creating user", error });
  }
};

export const getUsers = async (req: Request, res: Response) => {
  try {
    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
      })
    );

    res.json(data.Items);
  } catch (error) {
    res.status(500).json({ message: "Error fetching users", error });
  }
};
