import jwt from "jsonwebtoken";
import { config } from "../config";
import { NextFunction, Request, Response } from "express";
import joi, { ValidationResult } from "joi";
import { userShecmaValidate } from "../utils/userSchema";
import { logger } from "../utils/logger";
import { Iuser, userModel } from "../models/User";
import { RedisService } from "../services/redisService";
import { ResponseHandler } from "../utils/response";

export class AuthController {
  private static generateToken(email: string, username: string): string {
    return jwt.sign({ email, username }, config.jwtsecret, { expiresIn: "1d" });
  }

  private static generateRefreshToken(email: string, username: string): string {
    return jwt.sign({ email, username, type: "refresh" }, config.jwtsecret, {
      expiresIn: "7d",
    });
  }

  // Centralized cookie configuration
  private static cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: "none" as const,
    path: "/",
    domain: ".onrender.com",
  };

  static async register(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { username, name, dob, email, password } = req.body;
      if (!username || !name || !dob || !email || !password) {
        ResponseHandler.badRequest(res, "bad request check data");
        return;
      }
      const value: ValidationResult = userShecmaValidate.validate({
        username,
        name,
        email,
        dob,
        password,
      });
      if (value.error) {
        ResponseHandler.badRequest(res, value.error.details[0].message);
        return;
      }

      // Check if user already exists
      const existingUser = await userModel.findOne({
        $or: [{ username }, { email }],
      });
      if (existingUser) {
        ResponseHandler.badRequest(
          res,
          existingUser.username === username
            ? "Username already exists"
            : "Email already exists",
        );
        return;
      }

      const user = new userModel({
        username,
        email,
        password,
        name,
        dob,
        createdAt: new Date(),
      });
      await user.save();

      const response = { username, name, email, dob };
      ResponseHandler.creted(res, response, "user created succesfully");
    } catch (error: any) {
      next(error);
      logger.error("Error at the register user", error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        ResponseHandler.badRequest(res, "missing fields");
        return;
      }
      const isEmail = joi.string().email().validate(email);
      if (isEmail.error) {
        ResponseHandler.badRequest(res, "Invalid email format");
        return;
      }

      const user: Iuser | null = await userModel.findOne({ email });

      if (!user) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
      }

      // Verify password (assuming you have a comparePassword method)
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        res.status(401).json({ message: "Invalid credentials" });
        return;
      }

      // Generate tokens - FIXED: Use correct methods
      const accessToken = AuthController.generateToken(
        user.email,
        user.username,
      );
      const refreshToken = AuthController.generateRefreshToken(
        user.email,
        user.username,
      );

      res.status(200).json({
        success: true,
        message: "Login successful",
        refreshToken,
        accessToken,
      });
    } catch (error) {
      logger.error("Error at login user", error);
      next(error);
    }
  }

  static async logout(_req: Request, res: Response, next: NextFunction) {
    try {
      // Clear cookies with same options used to set them
      res.clearCookie("accessToken", AuthController.cookieOptions);
      res.clearCookie("refreshToken", AuthController.cookieOptions);

      res.status(200).json({
        success: true,
        message: "Logged out successfully",
      });
    } catch (error) {
      logger.error("Error at logout user", error);
      next(error);
    }
  }

  static async refreshToken(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        ResponseHandler.badRequest(res, "Login again");
        return;
      }

      const decoded = jwt.verify(refreshToken, config.jwtsecret) as {
        email: string;
        username: string;
        type: string;
      };

      if (decoded.type !== "refresh") {
        ResponseHandler.unauthorized(res, "Invalid token type");
        return;
      }

      const isBlacklisted = await RedisService.get(`blacklist:${refreshToken}`);
      if (isBlacklisted) {
        ResponseHandler.unauthorized(res, "Token has been revoked");
        return;
      }

      const user = await userModel.findOne({ email: decoded.email });
      if (!user) {
        ResponseHandler.notFound(res, "User not found");
        return;
      }

      // Generate new tokens
      const newAccessToken = AuthController.generateToken(
        decoded.email,
        decoded.username,
      );
      const newRefreshToken = AuthController.generateRefreshToken(
        decoded.email,
        decoded.username,
      );

      // Blacklist old refresh token
      await RedisService.set(
        `blacklist:${refreshToken}`,
        "true",
        7 * 24 * 60 * 60,
      );

      ResponseHandler.success(
        res,
        { refreshToken: newRefreshToken, accessToken: newAccessToken },
        "Token refreshed successfully",
      );
    } catch (error: any) {
      if (
        error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError"
      ) {
        ResponseHandler.unauthorized(res, "Invalid or expired token");
        return;
      }
      logger.error("error at refresh token", error);
      next(error);
    }
  }
}
