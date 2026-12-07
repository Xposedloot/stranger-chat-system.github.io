# 🎙️ Talk With Stranger – Random Audio Chat

**Stranger Talk** is a web-based random audio chat application that allows users to connect with strangers around the world and have real-time voice conversations.

Connect with someone new, enjoy spontaneous conversations, and discover new people with a simple, easy-to-use interface.

🌐 **Live Demo:** [Try Stranger Talk](https://xposedloot.github.io/stranger-chat-system.github.io/)

📂 **Repository:** [GitHub – Stranger Chat System](https://github.com/Xposedloot/stranger-chat-system.github.io)

---

## ✨ Features

- 🎧 **Random Audio Matching** – Connect with random users for voice conversations.
- 🌍 **Online User Count** – See the number of currently active users.
- 👤 **Custom Username** – Enter your preferred display name before starting.
- 🔄 **Next Stranger** – Skip the current connection and find another person.
- 🎤 **Microphone Control** – Mute or unmute your microphone during a call.
- 📞 **End Call** – Disconnect whenever you want.
- 🔗 **WebRTC Communication** – Enables real-time peer-to-peer audio communication.
- ⚡ **Live Connection Status** – View searching, connecting, and connected states.
- 📱 **Responsive Interface** – Designed for desktop and mobile devices.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and animations |
| JavaScript | Application functionality |
| Bootstrap 5 | Responsive UI |
| Bootstrap Icons | Interface icons |
| PHP | Backend and signaling |
| SQLite | User and connection data storage |
| WebRTC | Real-time audio communication |
| Google Fonts (Outfit) | Typography |

---

## 📂 Project Structure

```text
stranger-chat-system.github.io/
│
├── index.html          # Main application interface
├── style.css           # Custom styling
├── script.js           # Frontend logic and WebRTC
├── signaling.php       # Backend signaling and matchmaking
├── db.php              # SQLite database configuration
├── database.sqlite     # SQLite database
│
└── README.md           # Project documentation
```

---

## 🚀 Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/Xposedloot/stranger-chat-system.github.io.git
```

### 2. Navigate to the Project

```bash
cd stranger-chat-system.github.io
```

### 3. Configure the Backend

This project requires a PHP-supported web server.

Make sure your hosting environment supports:

- PHP 7.4 or newer
- PDO SQLite extension
- SQLite database support
- HTTPS
- WebRTC-compatible browser

### 4. Upload Project Files

Upload the project files to your PHP-supported hosting server.

Ensure that `signaling.php`, `db.php`, and the SQLite database are accessible to the application.

### 5. Launch the Application

Open your website through its HTTPS URL and allow microphone access when prompted.

---

## 🎮 How to Use

1. Open the Stranger Talk application.
2. Enter your preferred username.
3. Click **Start Call**.
4. Allow microphone access.
5. Wait while the system searches for another available user.
6. Start talking once connected.
7. Use the microphone button to mute or unmute.
8. Click the next button to find another stranger.
9. Click the exit button to end the conversation.

---

## 🔧 How It Works

Stranger Talk uses a combination of PHP, SQLite, JavaScript, and WebRTC.

1. Users register through the PHP backend.
2. The matchmaking system searches for available users.
3. PHP handles matchmaking and exchanges WebRTC signaling information.
4. WebRTC establishes a peer-to-peer audio connection.
5. Users can communicate in real time without routing the actual audio through the PHP server.

---

## 🔐 Privacy & Security

- Microphone permission is requested through the browser.
- Users should avoid sharing personal or sensitive information with strangers.
- Use HTTPS for secure browser access and WebRTC functionality.
- Keep backend database files protected from public access.
- Do not expose private server configuration or database credentials.

---

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome!

1. Fork this repository.
2. Create a new branch.
3. Make your changes.
4. Submit a Pull Request.

---

## 📌 Future Improvements

- Text messaging support.
- User interests and preference-based matching.
- Better matchmaking algorithms.
- Improved connection recovery.
- Enhanced privacy and moderation controls.

---

## 👨‍💻 Author

**Xposedloot**

GitHub: [@Xposedloot](https://github.com/Xposedloot)

---

⭐ If you like this project, consider giving the repository a star!

**Made with ❤️ for connecting people around the world.**
