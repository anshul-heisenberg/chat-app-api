import express, { Response, Request } from "express";
import compression from "compression";
import helmet from "helmet";
import authRouter from "./routes/auth.routes";
import { errorHandler } from "./middleware/errorHandler";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config";
import userRoutes from "./routes/user.routes";

const app = express();

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      ...config.cors.origin,
      "http://localhost:3000",
      "http://localhost:3010",
      "https://wht-frontend.onrender.com",
      "https://wht-backend.onrender.com",
    ];

    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log(`CORS blocked origin: ${origin}`);
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  maxAge: 600, // 10 minutes
};

// Handle preflight requests
app.options("*", cors(corsOptions));
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(compression());
app.use(cookieParser());

app.use(
  helmet({
    contentSecurityPolicy: true,
    crossOriginEmbedderPolicy: true,
  }),
);

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    //   environment: config.nodeEnv,
    //   port: config.port,
  });
});

app.use("/api/auth", authRouter);
app.use("/api/users", userRoutes);

// Also mount routes without /api prefix for compatibility
app.use("/auth", authRouter);
app.use("/users", userRoutes);

app.use(errorHandler);
export default app;
