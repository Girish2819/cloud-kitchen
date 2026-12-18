import jwt from "jsonwebtoken";
import env from "../config/env.js";

const generateToken = (userId) => {

    return jwt.sign(

        {
            sub: String(userId),
        },

        env.JWT_SECRET,

        {
            algorithm: "HS256",
            expiresIn: env.JWT_EXPIRES_IN,
        }

    );

};

export default generateToken;