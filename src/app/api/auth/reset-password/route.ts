import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/lib/models/User';
import connectToDatabase from '@/lib/mongodb';
import { validatePassword, isTokenExpired, sanitizeInput } from '@/lib/auth/utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { token, password } = body;

    if (!token || !password) {
      return NextResponse.json(
        { error: 'Token and password are required' },
        { status: 400 }
      );
    }

    // Sanitize token
    const sanitizedToken = sanitizeInput(token);

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: 'Password validation failed', details: passwordValidation.errors },
        { status: 400 }
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find user by reset token
    const user = await User.findOne({ 
      passwordResetToken: sanitizedToken 
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      return NextResponse.json(
        { error: 'Invalid or expired reset token' },
        { status: 400 }
      );
    }

    // Check if token is expired
    if (!user.passwordResetExpires || isTokenExpired(user.passwordResetExpires)) {
      // Clear expired token
      await user.updateOne({
        $unset: {
          passwordResetToken: 1,
          passwordResetExpires: 1,
        },
      });

      return NextResponse.json(
        { error: 'Reset token has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    // Check if user is active
    if (!user.isActive) {
      return NextResponse.json(
        { error: 'Account is deactivated. Please contact support.' },
        { status: 403 }
      );
    }

    // Update password and clear reset token
    await user.updateOne({
      password: password, // Will be hashed by pre-save middleware
      $unset: {
        passwordResetToken: 1,
        passwordResetExpires: 1,
        lockUntil: 1,
        loginAttempts: 1,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Password has been reset successfully. You can now sign in with your new password.',
    });

  } catch (error) {
    console.error('Reset password error:', error);
    return NextResponse.json(
      { error: 'Failed to reset password' },
      { status: 500 }
    );
  }
}