import {
  users,
  testResults,
  type User,
  type UpsertUser,
  type TestResult,
  type InsertTestResult,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  // Test result operations
  getUserTestResults(userId: string, testType?: string): Promise<TestResult[]>;
  saveTestResult(result: InsertTestResult): Promise<TestResult>;
  deleteUserTestResults(userId: string, testType?: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Test result operations
  async getUserTestResults(userId: string, testType?: string): Promise<TestResult[]> {
    if (testType) {
      return await db
        .select()
        .from(testResults)
        .where(and(
          eq(testResults.userId, userId),
          eq(testResults.testType, testType)
        ))
        .orderBy(desc(testResults.createdAt));
    }
    
    return await db
      .select()
      .from(testResults)
      .where(eq(testResults.userId, userId))
      .orderBy(desc(testResults.createdAt));
  }

  async saveTestResult(result: InsertTestResult): Promise<TestResult> {
    const [savedResult] = await db
      .insert(testResults)
      .values(result)
      .returning();
    return savedResult;
  }

  async deleteUserTestResults(userId: string, testType?: string): Promise<void> {
    if (testType) {
      await db
        .delete(testResults)
        .where(and(
          eq(testResults.userId, userId),
          eq(testResults.testType, testType)
        ));
    } else {
      await db
        .delete(testResults)
        .where(eq(testResults.userId, userId));
    }
  }
}

export const storage = new DatabaseStorage();
