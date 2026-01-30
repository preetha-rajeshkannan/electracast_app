const dns = require("dns").promises;
const net = require("net");

/**
 * Verifies if an email address exists by performing an SMTP handshake.
 * This checks:
 * 1. Domain format
 * 2. DNS MX records
 * 3. SMTP connection and RCPT TO command
 * 
 * @param {string} email 
 * @returns {Promise<boolean>}
 */
exports.verifyEmailExistence = async (email) => {
    try {
        const domain = email.split("@")[1];
        if (!domain) return false;

        // 1. Check MX Records
        const mxRecords = await dns.resolveMx(domain);
        if (!mxRecords || mxRecords.length === 0) {
            console.warn(`No MX records found for domain: ${domain}`);
            return false;
        }

        // Sort by priority (lowest number first)
        mxRecords.sort((a, b) => a.priority - b.priority);
        const host = mxRecords[0].exchange;

        // 2. SMTP Handshake
        return new Promise((resolve) => {
            const socket = net.createConnection(25, host);
            socket.setTimeout(10000); // 10s timeout for slow mail servers

            let step = 0;
            let resolved = false;

            const finish = (result) => {
                if (resolved) return;
                resolved = true;
                if (socket.writable) {
                    socket.write("QUIT\r\n");
                }
                socket.end();
                socket.destroy();
                resolve(result);
            };

            socket.on("data", (data) => {
                if (resolved) return;
                const response = data.toString();
                const code = parseInt(response.substring(0, 3));

                // SMTP Response Codes:
                // 220: Service ready
                // 250: Requested mail action okay, completed
                // 4xx: Transient failure (e.g. rate limit)
                // 5xx: Permanent failure (e.g. user unknown)

                if (step === 0) {
                    if (code === 220) {
                        socket.write("HELO hi\r\n");
                        step++;
                    } else {
                        finish(true); // Unexpected start, but domain is valid
                    }
                } else if (step === 1) {
                    if (code === 250) {
                        socket.write(`MAIL FROM:<check@electracast.com>\r\n`);
                        step++;
                    } else {
                        finish(true); // HELO rejected, fallback
                    }
                } else if (step === 2) {
                    if (code === 250) {
                        socket.write(`RCPT TO:<${email}>\r\n`);
                        step++;
                    } else {
                        finish(true); // MAIL FROM rejected, fallback
                    }
                } else if (step === 3) {
                    if (code === 250) {
                        finish(true); // Mailbox exists!
                    } else if (code >= 550 && code <= 559) {
                        // 550 User unknown, 551 User not local, etc.
                        console.warn(`Mailbox rejected with code ${code} for ${email}`);
                        finish(false);
                    } else {
                        // For 4xx or other codes, we give the benefit of the doubt
                        // as some servers are aggressive with anti-spam
                        finish(true);
                    }
                }
            });

            socket.on("error", (err) => {
                console.error(`SMTP Handshake error for ${host}:`, err.message);
                // If we can't connect (port 25 blocked), we fallback to domain-only valid
                finish(true);
            });

            socket.on("timeout", () => {
                console.warn(`SMTP Handshake timeout for ${host}`);
                finish(true); // Fallback
            });
        });
    } catch (error) {
        console.error(`Strict verification failed for ${email}:`, error.message);
        return false;
    }
};
