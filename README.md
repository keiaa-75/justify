# Justify

Justify is a customizable Spotify web clone. It uses plain HTML, CSS and JavaScript hooked up to Firebase.

There is nothing to install or build.

## Requirements

- `python3` - used only to run a local server

## Run the app

1. Open a terminal in the project root.
2. Start the server:

```bash
# Windows
python -m http.server 8000 --bind 0.0.0.0

# macOS and Linux
python3 -m http.server 8000 --bind 0.0.0.0
```

3. Open [http://localhost:8000](http://localhost:8000) in your browser.
4. Press `Ctrl+C` in the terminal to stop the server.

Do not open `index.html` by double-clicking it. The app uses JavaScript modules, which browsers block on `file://` pages.

## Sign-in and routes

The app uses Firebase Authentication with Google sign-in. Only verified `@cvsu.edu.ph` accounts are allowed.

- `#/login` is the public, full-page login route.
- `#/`, `#/search`, `#/library`, `#/quiz`, and `#/episode/:id` are protected routes.
- A protected deep link is restored after sign-in when the session was missing or expired.
- Explicit logout clears the saved destination, so the next successful sign-in always opens Home.

Firebase auth state is observed once by `app/main.js` and synchronized to the shared store (`user` and `authStatus`). The login view initiates sign-in but does not maintain a separate auth observer or redirect to another HTML document.

## Test on another device
 
`--bind 0.0.0.0` lets other devices on the same network reach your server.
 
1. Connect both devices to the same network.
2. Find your computer's local IP address:

   | System  | Command                    | Look for                      |
   |---------|----------------------------|-------------------------------|
   | Windows | `ipconfig`                 | **IPv4 Address**              |
   | macOS   | `ipconfig getifaddr en0`   | The address it prints         |
   | Linux   | `hostname -I`              | The first address it prints   |

3. On the other device, open `http://YOUR-IP:8000`, for example `http://192.168.1.5:8000`.
Use your actual IP address. `0.0.0.0` is only for starting the server, not for visiting it.
 
### Allow sign-in from your IP
 
Firebase only allows sign-in from authorized domains. `localhost` is already listed, but your local IP needs to be added by someone with access to the Firebase project:
 
1. Open the Firebase console and select the project.
2. Go to **Authentication → Settings → Authorized domains**.
3. Add your IP address without `http://` or the port.
Your IP can change when you reconnect or switch networks. If it does, add the new one. Remove addresses you no longer use.