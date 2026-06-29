import jwt, { JwtPayload } from "jsonwebtoken";
import { Socket } from "socket.io";
import { userModel } from "../models/User";
import { logger } from "../utils/logger";
import { config } from "../config";

import { NextFunction, Request, Response } from "express";
import { ResponseHandler } from "../utils/response";

interface TokenPayload extends JwtPayload {
  email: string;
  username: string;
}

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      email?: string;
      username?: string;
    }
  }
}

export const authenticateSocket = async (
  socket: Socket,
  next: (err?: Error) => void,
) => {
  try {
    const token =
      socket.handshake.headers.authorization ||
      socket.handshake.auth?.token ||
      socket.handshake.headers.cookie?.split("accessToken=")[1]?.split(";")[0];
      console.log(token)
    if (!token) {
      return next(new Error("Unauthorized: No token provided"));
    }

    const { email, username } = jwt.verify(
      token,
      config.jwtsecret,
    ) as TokenPayload;

    const user = await userModel.findOne({ email });

    if (!user) {
      return next(new Error("Unauthorized: User not found"));
    }

    socket.data.userId = user._id.toString();
    socket.data.email = email;
    socket.data.username = username;

    logger.info(`User authenticated: ${socket.data.username} (${socket.id})`);
    next();
  } catch (error: any) {
    logger.error("Socket authentication error:", error?.message);
    return next(new Error("Unauthorized: Invalid token"));
  }
};

export const authenticateHttp = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      ResponseHandler.badRequest(res, "Token is not present");
      return;
    }

    const token = authHeader.split(" ")[1];

    if (!token || !token?.trim()) {
      ResponseHandler.badRequest(res, "Token is not present");
      return;
    }
    const { email, username } = jwt.verify(
      token,
      config.jwtsecret,
    ) as TokenPayload;

    const user = await userModel.findOne({ email });

    if (!user) {
      return next(new Error("Unauthorized: User not found"));
    }

    req.userId = user._id.toString();
    req.email = email;
    req.username = username;

    logger.info(`User authenticated: ${req.username} (${req.userId})`);
    next();
  } catch (error: any) {
    logger.error("authentication error:", error?.message);
    return next(new Error("Unauthorized: Invalid token"));
  }
};
