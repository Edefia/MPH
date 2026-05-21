import mongoose, { Schema, Document } from 'mongoose';
import { UserRole } from '../../shared/config/constants.js';

// ─── User Interface ──────────────────────────────────────────
export interface IUser extends Document {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  avatar: string;
  isActive: boolean;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  loginAttempts: number;
  lockUntil: Date | null;
  lastLoginAt: Date | null;
  lastLoginIp: string;
  passwordResetToken: string | null;
  passwordResetExpires: Date | null;
  twoFactorOtp: string | null;
  twoFactorExpires: Date | null;
  createdAt: Date;
  updatedAt: Date;
  isLocked: boolean;
  fullName: string;
  forcePasswordChange: boolean;
}

// ─── User Schema ─────────────────────────────────────────────
const userSchema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters'],
      maxlength: [50, 'First name cannot exceed 50 characters'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [2, 'Last name must be at least 2 characters'],
      maxlength: [50, 'Last name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // Never return password in queries by default
    },
    role: {
      type: String,
      enum: Object.values(UserRole),
      default: UserRole.TENANT,
    },
    avatar: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    lastLoginIp: {
      type: String,
      default: '',
    },
    passwordResetToken: {
      type: String,
      default: null,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      default: null,
      select: false,
    },
    twoFactorOtp: {
      type: String,
      default: null,
      select: false,
    },
    twoFactorExpires: {
      type: Date,
      default: null,
      select: false,
    },
    forcePasswordChange: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: any) => {
        ret.id = ret._id;
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.passwordResetToken;
        delete ret.passwordResetExpires;
        delete ret.twoFactorOtp;
        delete ret.twoFactorExpires;
        return ret;
      },
    },
  }
);

// ─── Virtual: Full Name ──────────────────────────────────────
userSchema.virtual('fullName').get(function (this: IUser) {
  return `${this.firstName} ${this.lastName}`;
});

// ─── Virtual: Is Locked ──────────────────────────────────────
userSchema.virtual('isLocked').get(function (this: IUser) {
  return this.lockUntil !== null && this.lockUntil > new Date();
});

// ─── Indexes ─────────────────────────────────────────────────

userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ createdAt: -1 });

export const User = mongoose.model<IUser>('User', userSchema);

// ─── Session Interface ───────────────────────────────────────
export interface ISession extends Document {
  userId: mongoose.Types.ObjectId;
  refreshToken: string;
  device: string;
  ip: string;
  expiresAt: Date;
  createdAt: Date;
}

// ─── Session Schema ──────────────────────────────────────────
const sessionSchema = new Schema<ISession>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    refreshToken: {
      type: String,
      required: true,
      unique: true,
    },
    device: {
      type: String,
      default: 'Unknown',
    },
    ip: {
      type: String,
      default: '',
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index — MongoDB auto-deletes expired sessions
    },
  },
  {
    timestamps: true,
  }
);

sessionSchema.index({ userId: 1, refreshToken: 1 });

export const Session = mongoose.model<ISession>('Session', sessionSchema);
