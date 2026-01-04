const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// SIMPAN JUMLAH USER PER ROOM (RAM ONLY)
const roomUsers = {};

app.use(express.static("public"));

io.on("connection", (socket) => {
    console.log("Connected:", socket.id);

    socket.on("join-room", ({ username, room }) => {

        // Inisialisasi room kalau belum ada
        if (!roomUsers[room]) {
            roomUsers[room] = 0;
        }

        // CEK LIMIT
        if (roomUsers[room] >= 2) {
            socket.emit("room-full");
            return;
        }

        // MASUK ROOM
        roomUsers[room]++;
        socket.join(room);

        socket.username = username;
        socket.room = room;

        socket.to(room).emit(
            "system",
            `${username} joined the room`
        );

        console.log(`Room ${room}: ${roomUsers[room]} user`);
    });

    socket.on("chat-message", (message) => {
        if (!socket.room) return;

        io.to(socket.room).emit("chat", {
            user: socket.username,
            message
        });
    });

    socket.on("typing", () => {
        if (!socket.room) return;
        socket.to(socket.room).emit("typing", socket.username);
    });

    socket.on("stop-typing", () => {
        if (!socket.room) return;
        socket.to(socket.room).emit("stop-typing");
    });


    socket.on("disconnect", () => {
        if (socket.room && roomUsers[socket.room]) {
            roomUsers[socket.room]--;

            if (roomUsers[socket.room] <= 0) {
                delete roomUsers[socket.room];
            }

            socket.to(socket.room).emit(
                "system",
                `${socket.username} left the room`
            );

            console.log(
                `Room ${socket.room}: ${roomUsers[socket.room] || 0} user`
            );
        }
    });
});

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log("Server running on port", PORT);
});
