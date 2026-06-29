import { Response } from "express";
import { date } from "joi";

export interface ApiSuccesResponse<T = any> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

export interface ApiErrorResponse {
  success: boolean;
  code: string;
  message: string;
  details?: string;
  event_id?: number;
  timestamp: string;
}

export interface PaginatedData<T> {
  nb_total_results: number;
  records_per_page: number;
  nb_pages: number;
  current_page: number;
  sorting_col_name: string;
  sorting_col_is_asc: boolean;
  data: T[];
}

export class ResponseHandler {
  static success<T>(
    res: Response,
    data: T,
    message: string = "Operation Succesfull",
    statusCode: number = 200
  ): void {
    const response: ApiSuccesResponse<T> = {
      success: true,
      message: message,
      data: data,
      timestamp: new Date().toISOString(),
    };
    res.status(statusCode).json(response);
  }
  static paginated<T>(
    res: Response,
    data: T[],
    totalResults: number,
    currentPage: number,
    recordsPerPage: number,
    sortingColName: string = "created_on",
    sortingColIsAsc: boolean = true
  ): void {
    const response: PaginatedData<T> = {
      nb_total_results: totalResults,
      records_per_page: recordsPerPage,
      nb_pages: Math.ceil(totalResults / recordsPerPage),
      current_page: currentPage,
      sorting_col_name: sortingColName,
      sorting_col_is_asc: sortingColIsAsc,
      data,
    };
    res.status(200).json(response);
  }

  static error(
    res: Response,
    message: string,
    code: string = "INTERNAL_ERROR",
    details?: string,
    statusCode: number = 500
  ): void {
    const response: ApiErrorResponse = {
      success: false,
      details: details,
      event_id: Date.now(),
      message,
      code,
      timestamp: new Date().toISOString(),
    };
    res.status(statusCode).json(response);
  }

  static creted<T>(
    res: Response,
    data: T,
    message: string = "Resource Created "
  ): void {
    ResponseHandler.success(res, data, message, 201);
  }

  static badRequest(res: Response, message: string, details?: string): void {
    ResponseHandler.error(res, message, "BAD_REQUEST", details, 400);
  }

  static unauthorized(res: Response, message: string = "Unauthorized"): void {
    ResponseHandler.error(res, message, "UNAUTHORIZED", undefined, 401);
  }

  static forbidden(res: Response, message: string = "Forbidden"): void {
    ResponseHandler.error(res, message, "FORBIDDEN", undefined, 403);
  }

  static notFound(res: Response, resource: string = "Resource"): void {
    ResponseHandler.error(
      res,
      `${resource} not found`,
      "NOT_FOUND",
      undefined,
      404
    );
  }

  static validationError(
    res: Response,
    message: string,
    details?: string
  ): void {
    ResponseHandler.error(res, message, "VALIDATION_ERROR", details, 400);
  }

  static conflict(res: Response, message: string, details?: string): void {
    ResponseHandler.error(res, message, "CONFLICT", details, 409);
  }

  static tooManyRequests(res: Response): void {
    ResponseHandler.error(
      res,
      "Too many requests, please try again later",
      "RATE_LIMIT_EXCEEDED",
      undefined,
      429
    );
  }

  static serviceUnavailable(
    res: Response,
    message: string = "Service temporarily unavailable"
  ): void {
    ResponseHandler.error(res, message, "SERVICE_UNAVAILABLE", undefined, 503);
  }
}
