const axios = require("axios");

const BASE_URL = "http://localhost:5000/api/auth";
const TEST_EMAIL = `test_user_${Date.now()}@example.com`;
const TEST_PASSWORD = "Password123!";

async function runTest() {
    try {
        console.log(`Starting E2E test for ${TEST_EMAIL}...`);

        // 1. Signup
        console.log("1. Testing Signup...");
        const signupRes = await axios.post(`${BASE_URL}/signup`, {
            name: "Test User",
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            role: "Listener"
        });
        console.log("✅ Signup status:", signupRes.status);

        // 2. Fetch code from DB (since we can't read email)
        const { execSync } = require("child_process");
        const cmd = `mysql -u root -pGOKULAkannan12345@ -N -s -e "USE electraconnect; SELECT verificationCode FROM users WHERE email='${TEST_EMAIL}';"`;
        const code = execSync(cmd).toString().trim();
        console.log("✅ Fetched verification code:", code);

        // 3. Verify Email
        console.log("2. Testing Verify Email...");
        const verifyRes = await axios.post(`${BASE_URL}/verify-email`, {
            email: TEST_EMAIL,
            code: code
        });
        console.log("✅ Verify status:", verifyRes.status);

        // 4. Login
        console.log("3. Testing Login...");
        const loginRes = await axios.post(`${BASE_URL}/login`, {
            email: TEST_EMAIL,
            password: TEST_PASSWORD,
            role: "listener"
        });
        console.log("✅ Login message:", loginRes.data.message);
        if (loginRes.data.success) {
            console.log("🎉 E2E TEST PASSED!");
        } else {
            console.log("❌ E2E TEST FAILED!");
        }

    } catch (err) {
        console.error("❌ Test failed:", err.response ? err.response.data : err.message);
    }
}

runTest();
