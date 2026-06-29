import { NextFunction, Request, Response } from "express";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/response";
import { userModel } from "../models/User";
import { FriendshiModel } from "../models/friends";
import mongoose from "mongoose";

export class UserController {
  static async getCurrentUser(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.userId;
      if (!userId) {
        ResponseHandler.badRequest(res, "Login Again");
        return;
      }

      const user = await userModel.findById(userId).select("-password");
      if (!user) {
        ResponseHandler.notFound(res, "User not found");
        return;
      }

      ResponseHandler.success(res, user, "User fetched successfully");
    } catch (error) {
      logger.error("Error at getting current user", error);
      next(error);
    }
  }

  static async getUserById(req: Request, res: Response, next: NextFunction) {
    try {
      const { userId } = req.params;
      if (!userId) {
        ResponseHandler.badRequest(res, "User ID is required");
        return;
      }

      const user = await userModel.findById(userId).select("-password");
      if (!user) {
        ResponseHandler.notFound(res, "User not found");
        return;
      }

      ResponseHandler.success(res, user, "User fetched successfully");
    } catch (error) {
      logger.error("Error at getting user by id", error);
      next(error);
    }
  }
  static async getAllUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.userId;
      if (!userId) {
        ResponseHandler.badRequest(res, "Login Again");
        return;
      }

      const friendships = await FriendshiModel.find({
        $and: [
          { $or: [{ requester: userId }, { recipient: userId }] },
          { $or: [{ status: "accepted" }, { status: "pending" }] },
        ],
      });

      const friendIds = friendships.map((friendship) =>
        friendship.requester.toString() === userId
          ? friendship.recipient
          : friendship.requester,
      );

      const users = await userModel
        .find({
          _id: { $nin: [userId, ...friendIds] },
        })
        .select("-password");

      ResponseHandler.success(res, users, "users");
    } catch (error) {
      logger.error("Error at getting  all user", error);
      next(error);
    }
  }
  static async sendFriendRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const requester = req.userId;
      if (!requester) {
        ResponseHandler.badRequest(res, "Login Again");
        return;
      }
      const { recipient } = req.body;
      if (!recipient) {
        ResponseHandler.badRequest(res, "recipient is required");
        return;
      }

      // Prevent sending friend request to yourself
      if (requester === recipient) {
        ResponseHandler.badRequest(
          res,
          "You cannot send a friend request to yourself",
        );
        return;
      }

      // Check if a friendship already exists (in either direction)
      const existingFriendship = await FriendshiModel.findOne({
        $or: [
          { requester, recipient },
          { requester: recipient, recipient: requester },
        ],
      });

      if (existingFriendship) {
        if (existingFriendship.status === "pending") {
          // Check who sent the request
          if (existingFriendship.requester.toString() === requester) {
            ResponseHandler.badRequest(res, "Friend request already sent");
          } else {
            ResponseHandler.badRequest(
              res,
              "This user has already sent you a friend request",
            );
          }
          return;
        } else if (existingFriendship.status === "accepted") {
          ResponseHandler.badRequest(
            res,
            "You are already friends with this user",
          );
          return;
        } else if (existingFriendship.status === "blocked") {
          ResponseHandler.badRequest(res, "Cannot send friend request");
          return;
        } else if (existingFriendship.status === "rejected") {
          // Update the rejected friendship to pending and swap requester/recipient if needed
          existingFriendship.requester = requester as any;
          existingFriendship.recipient = recipient;
          existingFriendship.status = "pending";
          await existingFriendship.save();
          ResponseHandler.success(res, existingFriendship);
          return;
        }
      }

      const friendShip = await FriendshiModel.create({ requester, recipient });

      ResponseHandler.success(res, friendShip);
    } catch (error) {
      logger.error("Error at sending Friend Request", error);
      next(error);
    }
  }
  static async acceptFriendRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const currentUserId = req.userId;
      if (!currentUserId) {
        ResponseHandler.badRequest(res, "Login Again");
        return;
      }
      const { requester } = req.body;
      if (!requester) {
        ResponseHandler.badRequest(res, "requester is required");
        return;
      }

      // Current user is the recipient accepting a request from requester
      const updateFriendShip = await FriendshiModel.findOneAndUpdate(
        {
          requester,
          recipient: currentUserId,
          status: { $eq: "pending" },
        },
        {
          status: "accepted",
        },
        { new: true },
      );

      if (!updateFriendShip) {
        ResponseHandler.notFound(res, "Friend request not found");
        return;
      }

      ResponseHandler.success(res, updateFriendShip);
    } catch (error) {
      logger.error("Error at the accepting Request", error);
      next(error);
    }
  }
  static async rejectFriendRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const currentUserId = req.userId;
      if (!currentUserId) {
        ResponseHandler.badRequest(res, "Login Again");
        return;
      }
      const { requester } = req.body;
      if (!requester) {
        ResponseHandler.badRequest(res, "requester is required");
        return;
      }

      // Current user is the recipient rejecting a request from requester
      const updateFriendShip = await FriendshiModel.findOneAndUpdate(
        {
          requester,
          recipient: currentUserId,
          status: { $eq: "pending" },
        },
        {
          status: "rejected",
        },
        { new: true },
      );

      if (!updateFriendShip) {
        ResponseHandler.notFound(res, "Friend request not found");
        return;
      }

      ResponseHandler.success(res, updateFriendShip);
    } catch (error: any) {
      logger.error("Error at the rejecting request", error);
      next(error);
    }
  }
  static async getAllFriends(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.userId;
      if (!userId) {
        ResponseHandler.badRequest(res, "login agiain plz");
        return;
      }
      if (!mongoose.Types.ObjectId.isValid(userId)) {
        ResponseHandler.validationError(res, "Invalid user ID");
        return;
      }

      const data = await FriendshiModel.find({
        $or: [{ requester: userId }, { recipient: userId }],
        status: "accepted",
      });
      if (!data) {
        ResponseHandler.notFound(res, "No Friends");
        return;
      }
      const allFriendsId = data.map((friend) => {
        return friend.recipient.toString() === userId
          ? friend.requester
          : friend.recipient;
      });
      const friends = await userModel.find({ _id: { $in: allFriendsId } });

      ResponseHandler.success(res, friends);
    } catch (error: any) {
      logger.error("Error at getting Friends", error);
      next(error);
    }
  }
  static async updateBio(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.userId;
      const { bio } = req.body;
      if (typeof bio !== "string") {
        ResponseHandler.badRequest(res, "Bio must be a string");
        return;
      }
      if (!userId) {
        ResponseHandler.unauthorized(res, "Plz Login Again");
        return;
      }
      const user = await userModel.findByIdAndUpdate(userId, {
        bio: bio,
      });
      ResponseHandler.success(res, user, "Bio updated Succesfully");
    } catch (error) {
      logger.error("Error at Updating Bio");
      next(error);
    }
  }
  static async fetchFriedReq(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.userId;
      if (!userId) {
        ResponseHandler.unauthorized(res, "Login again plz");
        return;
      }
      const friendShipReq = await FriendshiModel.find({
        recipient: userId,
        status: "pending",
      });

      if (!friendShipReq || friendShipReq.length === 0) {
        ResponseHandler.success(res, [], "NO Requests");
        return;
      }

      const requesterIDs = friendShipReq.map((Req) => Req.requester);

      const requesters = await userModel
        .find({
          _id: { $in: requesterIDs },
        })
        .select("-password");

      const requestsWithTime = requesters.map((user) => {
        const friendship = friendShipReq.find(
          (req) => req.requester.toString() === user._id.toString(),
        );
        return {
          ...user.toObject(),
          sentAt: friendship?.createdAt,
        };
      });

      ResponseHandler.success(res, requestsWithTime);
    } catch (error) {
      logger.error("Error at the Fetch friend Requests", error);
      next(error);
    }
  }
}
