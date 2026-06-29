import { Request, Response, NextFunction } from "express";
import { logger } from "../utils/logger";
import { ResponseHandler } from "../utils/response";

export interface AppError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  error: AppError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let { statusCode = 500, message } = error;

  logger.error(`${error.message}`, {
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
  });

  // Mongoose validation error
  if (error.name === "ValidationError") {
    statusCode = 400;
    message = "Validation Error";
  }

  // Mongoose cast error
  if (error.name === "CastError") {
    statusCode = 400;
    message = "Invalid ID format";
  }

  // Duplicate key error
  if (error.name === "MongoServerError" && (error as any).code === 11000) {
    statusCode = 400;
    message = "Duplicate field value";
  }

  // JWT errors
  if (error.name === "JsonWebTokenError") {
    statusCode = 401;
    message = "Invalid token";
  }

  if (error.name === "TokenExpiredError") {
    statusCode = 401;
    message = "Token expired";
  }

  const errorCode =
    statusCode === 500
      ? "INTERNAL_ERROR"
      : statusCode === 404
      ? "NOT_FOUND"
      : statusCode === 401
      ? "UNAUTHORIZED"
      : statusCode === 400
      ? "BAD_REQUEST"
      : "ERROR";

  ResponseHandler.error(res, message, errorCode, error.stack, statusCode);
};

export const notFound = (req: Request, res: Response, next: NextFunction) => {
  const error: AppError = new Error(`Route not found - ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
};
