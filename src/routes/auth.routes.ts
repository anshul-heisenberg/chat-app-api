import express from "express";
import { AuthController } from "../controllers/auth.controller";
import { authenticateHttp } from "../middleware/auth.middleware";

const authRouter = express.Router();

authRouter.post("/register", AuthController.register);
authRouter.post("/login", AuthController.login);
authRouter.get("/logout", authenticateHttp, AuthController.logout);
authRouter.get("/refresh-token", AuthController.refreshToken);

export default authRouter;
