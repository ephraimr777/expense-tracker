import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required. Missing Bearer token.");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication required. Empty Bearer token.");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtAccessSecret);
  } catch {
    throw new ApiError(401, "Invalid or expired access token.");
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, "Authenticated user no longer exists.");
  }

  req.user = {
    id: user._id.toString(),
    _id: user._id,
    email: user.email,
    name: user.name,
    currency: user.currency,
  };
  req.authUser = user;
  next();
});
