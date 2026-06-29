import { Router } from "express";
import { authenticateHttp } from "../middleware/auth.middleware";
import { UserController } from "../controllers/user.controller";

const userRouter = Router();

userRouter.use(authenticateHttp);

userRouter.get("/getAllFriends", UserController.getAllFriends); // ok
userRouter.get("/me", UserController.getCurrentUser);
userRouter.get("/all-users", UserController.getAllUsers); //ok
userRouter.post("/sendRequest", UserController.sendFriendRequest); // ok
userRouter.patch("/acceptFriendRequest", UserController.acceptFriendRequest); // ok
userRouter.patch("/rejectFriendRequest", UserController.rejectFriendRequest);
userRouter.patch("/update-bio", UserController.updateBio);
userRouter.get("/fetch-friend-req", UserController.fetchFriedReq);
userRouter.get("/:userId", UserController.getUserById);

export default userRouter;
