import { bool, boolean } from "joi";
import mongoose, { Document, Schema } from "mongoose";
import bcryptjs from "bcryptjs";
export interface Iuser extends Document {
  name: string;
  username: string;
  password: string;
  updateAt: Date;
  email: string;
  dob: Date;
  disabled: boolean;
  createdAt: Date;
  lastLogin: Date;
  bio: string;
  isOnline: boolean;

  comparePassword(password: string): Promise<boolean>;
}

const userSchema = new Schema<Iuser>({
  name: {
    type: String,
    required: true,
  },
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  updateAt: {
    type: Date,
  },
  email: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  dob: {
    type: Date,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  bio: {
    type: String,
    default: "",
  },
  lastLogin: {
    type: Date,
  },
  isOnline: {
    type: Boolean,
    default: false,
  },
});

userSchema.pre("save", async function (this: Iuser, next) {
  if (!this.isModified("password")) {
    return next();
  }
  try {
    const salt = await bcryptjs.genSalt(10);
    const hashed = await bcryptjs.hash(this.password, salt);
    this.password = hashed;
    return next();
  } catch (error) {
    next(error as any);
  }
});

userSchema.methods.comparePassword = async function (
  password: string
): Promise<boolean> {
  return bcryptjs.compare(password, this.password);
};

export const userModel = mongoose.model<Iuser>("User", userSchema);
