import joi from "joi";

export const userShecmaValidate = joi.object({
  username: joi.string().alphanum().min(3).max(15).required(),
  name: joi.string().min(3).max(20).required(),
  email: joi.string().email().required(),
  dob: joi.date(),
  password: joi.string().min(3).max(10),
});
