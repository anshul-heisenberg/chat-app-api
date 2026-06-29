import { Document, model, Schema, Types } from "mongoose";

export interface IGroup_Member extends Document {
  group_id: Types.ObjectId;
  member_id: Types.ObjectId;
  role: "admin" | "member";
  joinedAt: string;
}

const Group_MemberSchema = new Schema<IGroup_Member>({
  group_id: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  member_id: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  role: {
    type: String,
    enum: ["admin", "member"],
    required: true,
  },
  joinedAt: {
    type: String,
    default: () => new Date().toISOString(),
  },
});

export const Group_MemberModel = model<IGroup_Member>(
  "Group_Member",
  Group_MemberSchema
);
