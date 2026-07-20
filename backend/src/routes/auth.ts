import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import prisma from '../db';
import { validate } from '../middleware/validate';
import { protect, AuthRequest } from '../middleware/auth';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'lms-development-secret-jwt-key-2026';

// Zod validation schemas
const registerSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    username: z.string().min(3, 'Username must be at least 3 characters').regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain alphanumeric characters and underscores'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    phone: z.string().optional().nullable(),
  })
});

const loginSchema = z.object({
  body: z.object({
    loginIdentifier: z.string().min(1, 'Username or Email is required'),
    password: z.string().min(1, 'Password is required'),
  })
});

const forgotPasswordSchema = z.object({
  body: z.object({
    emailOrUsername: z.string().min(1, 'Username or Email is required'),
    phone: z.string().min(1, 'Phone number is required for verification'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  })
});

const updateProfileSchema = z.object({
  body: z.object({
    fullName: z.string().min(2, 'Full name must be at least 2 characters').optional(),
    email: z.string().email('Invalid email address').optional(),
    phone: z.string().optional().nullable(),
    profilePicture: z.string().optional().nullable(),
  })
});

// Helpers
const generateToken = (user: { id: string; email: string; username: string; role: string }) => {
  return jwt.sign(
    { id: user.id, email: user.email, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: '30d' }
  );
};

// 1. REGISTER
router.post('/register', validate(registerSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { fullName, email, username, password, phone } = req.body;

    // Check if user already exists (by email or username)
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: email.toLowerCase() },
          { username: username.toLowerCase() }
        ]
      }
    });

    if (existingUser) {
      res.status(400).json({
        status: 'error',
        message: existingUser.email === email.toLowerCase() 
          ? 'Email address is already registered.' 
          : 'Username is already taken.'
      });
      return;
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Create user
    const user = await prisma.user.create({
      data: {
        fullName,
        email: email.toLowerCase(),
        username: username.toLowerCase(),
        passwordHash,
        phone,
        role: 'STUDENT' // default role is STUDENT
      }
    });

    // Generate token
    const token = generateToken(user);

    res.status(201).json({
      status: 'success',
      message: 'Account created successfully',
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        role: user.role,
        phone: user.phone,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    next(error);
  }
});

// 2. LOGIN
router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { loginIdentifier, password } = req.body;
    const identifier = loginIdentifier.toLowerCase();

    // Find user by email or username
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier }
        ]
      }
    });

    if (!user) {
      res.status(401).json({ status: 'error', message: 'Invalid username/email or password.' });
      return;
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ status: 'error', message: 'Invalid username/email or password.' });
      return;
    }

    const token = generateToken(user);

    res.status(200).json({
      status: 'success',
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        role: user.role,
        phone: user.phone,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    next(error);
  }
});

// 3. FORGOT PASSWORD (Demo Security check: email matches user, phone number matches database)
router.post('/forgot-password', validate(forgotPasswordSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { emailOrUsername, phone, newPassword } = req.body;
    const identifier = emailOrUsername.toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier }
        ]
      }
    });

    if (!user) {
      res.status(404).json({ status: 'error', message: 'Account not found.' });
      return;
    }

    // Simple verification check against database phone number
    if (!user.phone || user.phone.replace(/[^0-9]/g, '') !== phone.replace(/[^0-9]/g, '')) {
      res.status(400).json({ status: 'error', message: 'Phone number verification failed. Ensure it matches your profile phone.' });
      return;
    }

    // Hash and update password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash }
    });

    res.status(200).json({ status: 'success', message: 'Password has been reset successfully. You can now login.' });
  } catch (error) {
    next(error);
  }
});

// 4. GET PROFILE
router.get('/profile', protect, async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id }
    });

    if (!user) {
      res.status(404).json({ status: 'error', message: 'User not found.' });
      return;
    }

    res.status(200).json({
      status: 'success',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        username: user.username,
        role: user.role,
        phone: user.phone,
        profilePicture: user.profilePicture,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

// 5. UPDATE PROFILE
router.put('/profile', protect, validate(updateProfileSchema), async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ status: 'error', message: 'Not authenticated.' });
      return;
    }

    const { fullName, email, phone, profilePicture } = req.body;

    // Check if new email is taken
    if (email && email.toLowerCase() !== req.user.email.toLowerCase()) {
      const emailExists = await prisma.user.findUnique({
        where: { email: email.toLowerCase() }
      });
      if (emailExists) {
        res.status(400).json({ status: 'error', message: 'Email address is already in use by another account.' });
        return;
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.user.id },
      data: {
        fullName,
        email: email ? email.toLowerCase() : undefined,
        phone,
        profilePicture
      }
    });

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        fullName: updatedUser.fullName,
        email: updatedUser.email,
        username: updatedUser.username,
        role: updatedUser.role,
        phone: updatedUser.phone,
        profilePicture: updatedUser.profilePicture
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
