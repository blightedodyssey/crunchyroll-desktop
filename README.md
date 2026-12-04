# Crunchyroll Desktop

An unofficial Windows desktop wrapper for Crunchyroll, built with Go, Wails v2, and Microsoft Edge WebView2. It adds a purple-and-gold theme, a borderless window, and a gold pixel-art icon to the live Crunchyroll website.

- Bento-style poster cards with pointer tilt and reduced-motion support
- Gold in place of the site's orange, watch pages and loading spinner included
- Automatic skip of intro, recap and credits, next episode when one ends, and `Shift+N` for the next episode now
- Local WebView2 profile for persistent sign-in at `%LOCALAPPDATA%\CustomCrunchyroll\WebView2`
- `F11` fullscreen with a return to the previous window size
- Single-instance launch that brings the existing window forward, with a close button that exits the app
- Crunchyroll links stay in the app window

## Build on Windows

Install Go 1.26 or newer and the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). Install Wails v2.17.1, with the Go bin directory on your PATH.

```powershell
go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.1
wails doctor
go test ./...
wails build -platform windows/amd64 -s -skipbindings -m -nosyncgomod -trimpath -webview2 error
```

Run `build/bin/crunchyroll.exe`. Sign in through the normal Crunchyroll page. Protected playback depends on the installed WebView2 runtime and Crunchyroll account and regional availability.

The repository vendors its Go dependencies and carries small Windows-specific changes to Wails and go-webview2 for direct navigation, script injection, and window controls. Preserve these changes when updating dependencies. The build uses the installed WebView2 runtime and the default Go WebView2 loader.

## License and attribution

The original project code and artwork are licensed under the [MIT License](LICENSE). Vendored dependencies retain their own licenses.

This is an independent project with no affiliation with Crunchyroll or Microsoft. Crunchyroll and its content and trademarks belong to their respective owners. Access to the service is subject to its terms.
