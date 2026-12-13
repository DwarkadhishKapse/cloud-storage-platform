import jwt from "jsonwebtoken";

const generateToken = (userId, passwordVersion = 0) => {
  return jwt.sign({ userId, passwordVersion }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

export default generateToken;
