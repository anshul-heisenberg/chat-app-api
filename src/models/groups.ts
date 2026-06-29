
import { Document, model, ObjectId, Schema, trusted, Types } from "mongoose";


export interface Igroups extends Document {
  name: string;
  description: string;
  ownerId: Types.ObjectId;
  isDeleted: boolean;
  createdAt: string;
}

const GroupsSchema = new Schema<Igroups>({
  name: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: "",
  },
  ownerId: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: String,
    default: () => new Date().toISOString(),
  },
});

export const GroupModel = model<Igroups>("Groups", GroupsSchema);
