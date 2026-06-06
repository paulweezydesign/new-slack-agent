import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/lib/models/User';
import connectToDatabase from '@/lib/mongodb';
import { generatePasswordResetToken, sanitizeInput } from '@/lib/auth/utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Sanitize email
    const sanitizedEmail = sanitizeInput(email.toLowerCase());

    // Validate email format
    const emailRegex = /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find user by email
    const user = await User.findOne({ email: sanitizedEmail });

    // Always return success to prevent email enumeration attacks
    // Don't reveal whether the email exists or not
    const response = {
      success: true,
      message: 'If an account with that email exists, we have sent a password reset link.',
    };

    // If user exists and is active, generate reset token
    if (user && user.isActive) {
      const { token, expires } = generatePasswordResetToken();

      // Update user with reset token
      await user.updateOne({
        passwordResetToken: token,
        passwordResetExpires: expires,
      });

      // In a real application, you would send an email here
      // For now, we'll just log the token (remove in production)
      console.log(`Password reset token for ${sanitizedEmail}: ${token}`);
      console.log(`Reset link: ${process.env.NEXTAUTH_URL}/auth/reset-password?token=${token}`);
    }

    return NextResponse.json(response);

  } catch (error) {
    console.error('Forgot password error:', error);
    return NextResponse.json(
      { error: 'Failed to process password reset request' },
      { status: 500 }
    );
  }
}