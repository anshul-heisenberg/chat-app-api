import mongoose, { Schema, Types } from "mongoose";

interface IFriends {
  requester: Types.ObjectId;
  recipient: Types.ObjectId;
  status: string;
  blockedBy: Types.ObjectId;
  createdAt: Date;
}

const FriendSchema = new Schema<IFriends>(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "blocked"],
      default: "pending",
      index: true,
    },
    blockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    createdAt: {
      type: Date,
      require: true,
      default: new Date(),
    },
  },
  {
    timestamps: true,
  },
);

FriendSchema.index(
  {
    requester: 1,
    recipient: 1,
  },
  { unique: true },
);
FriendSchema.index({ requester: 1, status: 1 });
FriendSchema.index({ recipient: 1, status: 1 });

export const FriendshiModel = mongoose.model<IFriends>(
  "Friendship",
  FriendSchema,
);
