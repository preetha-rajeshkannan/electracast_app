require("dotenv").config();

const http = require("http");
const { Server } = require("socket.io");

const app = require("./src/app");
const { sequelize, connectDB } = require("./src/config/db");
const { Message } = require("./src/models"); // for chat messages

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();
    console.log("✅ Database connected");

    await sequelize.sync({ alter: true });
    console.log("✅ Sequelize models synced");

    // 🔥 Create HTTP server
    const server = http.createServer(app);

    // 🔥 Attach Socket.IO
    const io = new Server(server, {
      cors: {
        origin: "*", // later restrict this
      },
    });

    // Make io accessible in controllers
    app.set("io", io);

    // 🔥 Socket.IO logic
    io.on("connection", (socket) => {
      console.log("🟢 User connected:", socket.id);

      socket.on("joinConversation", ({ conversationId }) => {
        socket.join(`conversation-${conversationId}`);
      });

      socket.on("sendMessage", async (data) => {
        try {
          const message = await Message.create({
            conversationId: data.conversationId,
            senderId: data.senderId,
            senderRole: data.senderRole,
            message: data.message,
          });

          io.to(`conversation-${data.conversationId}`).emit(
            "newMessage",
            message
          );
        } catch (err) {
          console.error("❌ Message error:", err);
        }
      });

      socket.on("disconnect", () => {
        console.log("🔴 User disconnected:", socket.id);
      });
    });

    // 🔥 Start server
    server.listen(PORT, "0.0.0.0", () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error("❌ Server startup error:", err);
    process.exit(1);
  }
};

startServer();
