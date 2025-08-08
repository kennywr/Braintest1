import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertTestResultSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Test results routes
  app.get('/api/test-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const testType = req.query.testType as string | undefined;
      const results = await storage.getUserTestResults(userId, testType);
      res.json(results);
    } catch (error) {
      console.error("Error fetching test results:", error);
      res.status(500).json({ message: "Failed to fetch test results" });
    }
  });

  app.post('/api/test-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = insertTestResultSchema.parse({
        ...req.body,
        userId,
      });
      const result = await storage.saveTestResult(validatedData);
      res.json(result);
    } catch (error) {
      console.error("Error saving test result:", error);
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid data", errors: error.errors });
      } else {
        res.status(500).json({ message: "Failed to save test result" });
      }
    }
  });

  app.delete('/api/test-results', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const testType = req.query.testType as string | undefined;
      await storage.deleteUserTestResults(userId, testType);
      res.json({ message: "Test results deleted successfully" });
    } catch (error) {
      console.error("Error deleting test results:", error);
      res.status(500).json({ message: "Failed to delete test results" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
