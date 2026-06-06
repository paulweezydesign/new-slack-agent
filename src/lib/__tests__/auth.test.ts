/**
 * @jest-environment node
 */

import { createMocks } from 'node-mocks-http';
import { authOptions } from '../auth/authOptions';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    const collection = collections[key];
    await collection.deleteMany({});
  }
});

describe('Authentication Tests', () => {
  const testUser = {
    email: 'test@example.com',
    password: 'securePassword123',
    name: 'Test User',
    tenantId: 'test-tenant-001'
  };

  describe('User Registration', () => {
    test('should create a new user with hashed password', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });

      await user.save();

      const savedUser = await User.findOne({ email: testUser.email });
      expect(savedUser).toBeTruthy();
      expect(savedUser?.email).toBe(testUser.email);
      expect(savedUser?.password).not.toBe(testUser.password);
      expect(await bcrypt.compare(testUser.password, savedUser?.password || '')).toBe(true);
    });

    test('should not allow duplicate email addresses', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user1 = new User({
        ...testUser,
        password: hashedPassword
      });
      await user1.save();

      const user2 = new User({
        ...testUser,
        password: hashedPassword
      });

      await expect(user2.save()).rejects.toThrow();
    });
  });

  describe('User Authentication', () => {
    test('should authenticate user with correct credentials', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const authenticatedUser = await User.findOne({ email: testUser.email });
      expect(authenticatedUser).toBeTruthy();
      
      const isPasswordValid = await bcrypt.compare(testUser.password, authenticatedUser?.password || '');
      expect(isPasswordValid).toBe(true);
    });

    test('should reject authentication with incorrect password', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const authenticatedUser = await User.findOne({ email: testUser.email });
      expect(authenticatedUser).toBeTruthy();
      
      const isPasswordValid = await bcrypt.compare('wrongPassword', authenticatedUser?.password || '');
      expect(isPasswordValid).toBe(false);
    });
  });

  describe('User Profile Management', () => {
    test('should update user profile', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const updatedData = {
        name: 'Updated Test User',
        preferences: {
          theme: 'dark',
          notifications: true
        }
      };

      await User.findByIdAndUpdate(user._id, updatedData, { new: true });

      const updatedUser = await User.findById(user._id);
      expect(updatedUser?.name).toBe(updatedData.name);
      expect(updatedUser?.preferences?.theme).toBe(updatedData.preferences.theme);
    });

    test('should handle MFA setup', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const mfaSecret = 'test-mfa-secret';
      await User.findByIdAndUpdate(user._id, {
        mfaSecret,
        mfaEnabled: true
      });

      const updatedUser = await User.findById(user._id);
      expect(updatedUser?.mfaSecret).toBe(mfaSecret);
      expect(updatedUser?.mfaEnabled).toBe(true);
    });
  });

  describe('Session Management', () => {
    test('should track user sessions', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const sessionData = {
        lastLogin: new Date(),
        lastActivity: new Date()
      };

      await User.findByIdAndUpdate(user._id, sessionData);

      const updatedUser = await User.findById(user._id);
      expect(updatedUser?.lastLogin).toBeTruthy();
      expect(updatedUser?.lastActivity).toBeTruthy();
    });
  });

  describe('Role-Based Access Control', () => {
    test('should assign and verify user roles', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword,
        role: 'admin'
      });
      await user.save();

      const adminUser = await User.findOne({ email: testUser.email });
      expect(adminUser?.role).toBe('admin');
    });

    test('should default to user role when not specified', async () => {
      const hashedPassword = await bcrypt.hash(testUser.password, 12);
      
      const user = new User({
        ...testUser,
        password: hashedPassword
      });
      await user.save();

      const regularUser = await User.findOne({ email: testUser.email });
      expect(regularUser?.role).toBe('user');
    });
  });
});