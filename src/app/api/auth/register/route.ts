import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/lib/models/User';
import connectToDatabase from '@/lib/mongodb';
import { validatePassword, sanitizeInput, generateEmailVerificationToken } from '@/lib/auth/utils';
import { UserRole } from '@/lib/models/User';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name, role = 'client', tenantId } = body;

    // Validate required fields
    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const sanitizedEmail = sanitizeInput(email.toLowerCase());
    const sanitizedName = sanitizeInput(name);

    // Validate email format.
    // Permissive RFC-compatible pattern: allows + aliases (Gmail style),
    // longer TLDs (e.g. .co.uk, .design, .museum), and digits in TLD.
    // We intentionally avoid trying to fully implement RFC 5322 in regex;
    // the real source of truth is the User schema validator.
    const emailRegex =
      /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,24}$/;
    if (!emailRegex.test(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      );
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      return NextResponse.json(
        { error: 'Password validation failed', details: passwordValidation.errors },
        { status: 400 }
      );
    }

    // Validate role
    const validRoles: UserRole[] = ['admin', 'client', 'agent'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role specified' },
        { status: 400 }
      );
    }

    // Personal tenant for client/agent when none provided (local dev / solo signup)
    let resolvedTenantId: string | undefined = tenantId?.trim() || undefined;
    if ((role === 'client' || role === 'agent') && !resolvedTenantId) {
      resolvedTenantId = `personal_${sanitizedEmail.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '')}_${Date.now().toString(36)}`;
    }

    // Connect to database
    await connectToDatabase();

    // Check if user already exists
    const existingUser = await User.findOne({ email: sanitizedEmail });
    if (existingUser) {
      return NextResponse.json(
        { error: 'User with this email already exists' },
        { status: 409 }
      );
    }

    // Generate email verification token
    const { token: emailVerificationToken, expires: emailVerificationExpires } = 
      generateEmailVerificationToken();

    // Create new user
    const newUser = new User({
      email: sanitizedEmail,
      password: password, // Will be hashed by pre-save middleware
      name: sanitizedName,
      role,
      tenantId: (role === 'client' || role === 'agent') ? resolvedTenantId : undefined,
      isActive: true,
      isEmailVerified: false,
      emailVerificationToken,
      emailVerificationExpires,
      loginAttempts: 0,
    });

    // Save user to database
    await newUser.save();

    // Return success response (without sensitive data)
    return NextResponse.json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: newUser._id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
        tenantId: newUser.tenantId,
        isActive: newUser.isActive,
        isEmailVerified: newUser.isEmailVerified,
        createdAt: newUser.createdAt,
      },
      // Note: In production, you would send verification email here
      emailVerificationRequired: true,
    }, { status: 201 });

  } catch (error) {
    console.error('Registration error:', error);

    const message = error instanceof Error ? error.message : String(error);

    // Handle MongoDB validation errors
    if (error instanceof Error && error.name === 'ValidationError') {
      return NextResponse.json(
        { error: 'Validation failed', details: error.message },
        { status: 400 }
      );
    }

    if (
      message.includes('MongoDB URI is required') ||
      message.includes('MONGODB_URI')
    ) {
      return NextResponse.json(
        {
          error:
            'Database is not configured. Add MONGODB_URI to your .env file (e.g. mongodb://localhost:27017/multi-agent-dev-firm) and ensure MongoDB is running.',
        },
        { status: 503 }
      );
    }

    if (
      message.includes('ECONNREFUSED') ||
      message.includes('ENOTFOUND') ||
      message.includes('Server selection timed out') ||
      message.includes('connection failed')
    ) {
      return NextResponse.json(
        {
          error:
            'Cannot reach MongoDB. Start MongoDB locally or fix MONGODB_URI, then try again.',
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        error: 'Registration failed. Please try again.',
        ...(process.env.NODE_ENV === 'development' && { details: message }),
      },
      { status: 500 }
    );
  }
}