import { Request, Response } from "express";
import { PutCommand, GetCommand, ScanCommand, UpdateCommand, DeleteCommand } from "@aws-sdk/lib-dynamodb";
import ddbDocClient from "../config/db";
import { v4 as uuidv4 } from "uuid";

const tableName = process.env.DYNAMO_TABLE || "Vendors";

// Vendor Location Management
export const createVendorLocation = async (req: Request, res: Response) => {
  try {
    const { vendorId, name, address, latitude, longitude, category, status = 'active' } = req.body;
    
    const locationId = uuidv4();
    const location = {
      locationId,
      vendorId,
      name,
      address,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      category,
      status,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await ddbDocClient.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          PK: `VENDOR#${vendorId}`,
          SK: `LOCATION#${locationId}`,
          ...location
        }
      })
    );

    res.status(201).json(location);
  } catch (error) {
    console.error("Error creating vendor location:", error);
    res.status(500).json({ message: "Error creating vendor location", error });
  }
};

export const getVendorLocations = async (req: Request, res: Response) => {
  try {
    const { vendorId } = req.params;

    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": `VENDOR#${vendorId}`,
          ":sk": "LOCATION#"
        }
      })
    );

    const locations = data.Items?.map(item => ({
      id: item.locationId,
      vendorId: item.vendorId,
      name: item.name,
      address: item.address,
      latitude: item.latitude,
      longitude: item.longitude,
      category: item.category,
      status: item.status,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    })) || [];

    res.json(locations);
  } catch (error) {
    console.error("Error fetching vendor locations:", error);
    res.status(500).json({ message: "Error fetching vendor locations", error });
  }
};

export const updateVendorLocation = async (req: Request, res: Response) => {
  try {
    const { vendorId, locationId } = req.params;
    const updateData = req.body;

    const updateExpression = "SET " + Object.keys(updateData)
      .map(key => `${key} = :${key}`)
      .join(", ") + ", updatedAt = :updatedAt";
    
    const expressionAttributeValues: any = { updatedAt: Date.now() };
    Object.keys(updateData).forEach(key => {
      expressionAttributeValues[`:${key}`] = updateData[key];
    });

    await ddbDocClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: {
          PK: `VENDOR#${vendorId}`,
          SK: `LOCATION#${locationId}`
        },
        UpdateExpression: updateExpression,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: "ALL_NEW"
      })
    );

    res.json({ message: "Location updated successfully" });
  } catch (error) {
    console.error("Error updating vendor location:", error);
    res.status(500).json({ message: "Error updating vendor location", error });
  }
};

export const deleteVendorLocation = async (req: Request, res: Response) => {
  try {
    const { vendorId, locationId } = req.params;

    await ddbDocClient.send(
      new DeleteCommand({
        TableName: tableName,
        Key: {
          PK: `VENDOR#${vendorId}`,
          SK: `LOCATION#${locationId}`
        }
      })
    );

    res.json({ message: "Location deleted successfully" });
  } catch (error) {
    console.error("Error deleting vendor location:", error);
    res.status(500).json({ message: "Error deleting vendor location", error });
  }
};

// Product Management
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { vendorId, name, description, price, category, image, status = 'active', stock = 0 } = req.body;
    
    const productId = uuidv4();
    const product = {
      productId,
      vendorId,
      name,
      description,
      price: parseFloat(price),
      category,
      image,
      status,
      stock: parseInt(stock),
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await ddbDocClient.send(
      new PutCommand({
        TableName: tableName,
        Item: {
          PK: `VENDOR#${vendorId}`,
          SK: `PRODUCT#${productId}`,
          ...product
        }
      })
    );

    res.status(201).json(product);
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ message: "Error creating product", error });
  }
};

export const getVendorProducts = async (req: Request, res: Response) => {
  try {
    const { vendorId } = req.params;

    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": `VENDOR#${vendorId}`,
          ":sk": "PRODUCT#"
        }
      })
    );

    const products = data.Items?.map(item => ({
      id: item.productId,
      vendorId: item.vendorId,
      name: item.name,
      description: item.description,
      price: item.price,
      category: item.category,
      image: item.image,
      status: item.status,
      stock: item.stock,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    })) || [];

    res.json(products);
  } catch (error) {
    console.error("Error fetching vendor products:", error);
    res.status(500).json({ message: "Error fetching vendor products", error });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { vendorId, productId } = req.params;
    const updateData = req.body;

    const updateExpression = "SET " + Object.keys(updateData)
      .map(key => `${key} = :${key}`)
      .join(", ") + ", updatedAt = :updatedAt";
    
    const expressionAttributeValues: any = { updatedAt: Date.now() };
    Object.keys(updateData).forEach(key => {
      expressionAttributeValues[`:${key}`] = updateData[key];
    });

    await ddbDocClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: {
          PK: `VENDOR#${vendorId}`,
          SK: `PRODUCT#${productId}`
        },
        UpdateExpression: updateExpression,
        ExpressionAttributeValues: expressionAttributeValues,
        ReturnValues: "ALL_NEW"
      })
    );

    res.json({ message: "Product updated successfully" });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ message: "Error updating product", error });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { vendorId, productId } = req.params;

    await ddbDocClient.send(
      new DeleteCommand({
        TableName: tableName,
        Key: {
          PK: `VENDOR#${vendorId}`,
          SK: `PRODUCT#${productId}`
        }
      })
    );

    res.json({ message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ message: "Error deleting product", error });
  }
};

// Reviews Management
export const getVendorReviews = async (req: Request, res: Response) => {
  try {
    const { vendorId } = req.params;

    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: "PK = :pk AND begins_with(SK, :sk)",
        ExpressionAttributeValues: {
          ":pk": `VENDOR#${vendorId}`,
          ":sk": "REVIEW#"
        }
      })
    );

    const reviews = data.Items?.map(item => ({
      id: item.reviewId,
      vendorId: item.vendorId,
      userId: item.userId,
      userName: item.userName,
      userAvatar: item.userAvatar,
      rating: item.rating,
      comment: item.comment,
      photos: item.photos,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
      helpfulCount: item.helpfulCount || 0,
      notHelpfulCount: item.notHelpfulCount || 0,
      verifiedPurchase: item.verifiedPurchase || false,
      status: item.status || 'active',
      responseFromOwner: item.responseFromOwner
    })) || [];

    res.json(reviews);
  } catch (error) {
    console.error("Error fetching vendor reviews:", error);
    res.status(500).json({ message: "Error fetching vendor reviews", error });
  }
};

export const respondToReview = async (req: Request, res: Response) => {
  try {
    const { vendorId, reviewId } = req.params;
    const { responseText } = req.body;

    await ddbDocClient.send(
      new UpdateCommand({
        TableName: tableName,
        Key: {
          PK: `VENDOR#${vendorId}`,
          SK: `REVIEW#${reviewId}`
        },
        UpdateExpression: "SET responseFromOwner = :response, updatedAt = :updatedAt",
        ExpressionAttributeValues: {
          ":response": {
            responseText,
            respondedAt: Date.now()
          },
          ":updatedAt": Date.now()
        },
        ReturnValues: "ALL_NEW"
      })
    );

    res.json({ message: "Review response added successfully" });
  } catch (error) {
    console.error("Error responding to review:", error);
    res.status(500).json({ message: "Error responding to review", error });
  }
};

// Dashboard Statistics
export const getVendorStats = async (req: Request, res: Response) => {
  try {
    const { vendorId } = req.params;

    // Get all vendor data
    const data = await ddbDocClient.send(
      new ScanCommand({
        TableName: tableName,
        FilterExpression: "PK = :pk",
        ExpressionAttributeValues: {
          ":pk": `VENDOR#${vendorId}`
        }
      })
    );

    const items = data.Items || [];
    
    const locations = items.filter(item => item.SK?.startsWith('LOCATION#')).length;
    const products = items.filter(item => item.SK?.startsWith('PRODUCT#')).length;
    const reviews = items.filter(item => item.SK?.startsWith('REVIEW#'));
    
    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0 
      ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews 
      : 0;

    const stats = {
      totalLocations: locations,
      totalProducts: products,
      totalReviews: totalReviews,
      averageRating: Math.round(averageRating * 10) / 10,
      recentReviews: reviews
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5)
        .map(review => ({
          id: review.reviewId,
          userName: review.userName,
          userAvatar: review.userAvatar,
          rating: review.rating,
          comment: review.comment,
          createdAt: review.createdAt
        }))
    };

    res.json(stats);
  } catch (error) {
    console.error("Error fetching vendor stats:", error);
    res.status(500).json({ message: "Error fetching vendor stats", error });
  }
};
