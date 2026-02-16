const appleSignin = require("apple-signin-auth");
const path = require("path");
const fs = require("fs");

/**
 * Verify Apple Identity Token
 * @param {string} identityToken
 * @returns {Promise<object>} - { sub, email }
 */
const verifyAppleToken = async (identityToken) => {
    try {
        const { sub, email } = await appleSignin.verifyIdToken(identityToken, {
            audience: process.env.APPLE_CLIENT_ID,
            ignoreExpiration: true, // Optional: useful for testing if tokens are slightly old
        });

        return { sub, email };
    } catch (error) {
        console.error("Apple Token Verification Error:", error);
        throw new Error("Invalid Apple Identity Token");
    }
};

/**
 * Exchange Authorization Code for Tokens
 * @param {string} code
 * @returns {Promise<object>} - { id_token, access_token, etc. }
 */
const getAppleTokenFromCode = async (code) => {
    try {
        const response = await appleSignin.getAuthorizationToken(code, {
            clientID: process.env.APPLE_CLIENT_ID,
            clientSecret: appleSignin.getClientSecret({
                clientID: process.env.APPLE_CLIENT_ID,
                teamID: process.env.APPLE_TEAM_ID,
                privateKey: process.env.APPLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
                keyIdentifier: process.env.APPLE_KEY_ID,
            }),
            redirectUri: "https://auth.expo.io/@gokul_kannan_45/electracast", // MUST match frontend
        });

        return response;
    } catch (error) {
        console.error("Apple Code Exchange Error:", error);
        throw new Error("Failed to exchange Apple code");
    }
};

module.exports = {
    verifyAppleToken,
    getAppleTokenFromCode,
};
