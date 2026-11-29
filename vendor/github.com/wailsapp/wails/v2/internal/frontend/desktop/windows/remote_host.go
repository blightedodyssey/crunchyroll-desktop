//go:build windows

package windows

import (
	"net/url"

	"github.com/wailsapp/go-webview2/pkg/edge"
	"github.com/wailsapp/wails/v2/internal/frontend/desktop/windows/winc/w32"
)

func (f *Frontend) dispatchRemote(work func()) {
	go f.mainWindow.Invoke(work)
}

func (f *Frontend) applyRemoteTheater(enabled bool) {
	if enabled {
		f.chromium.Eval("document.documentElement?.setAttribute('data-cr-native-theater','')")
	} else {
		f.chromium.Eval("document.documentElement?.removeAttribute('data-cr-native-theater')")
	}
}

func (f *Frontend) toggleRemoteTheater() {
	if f.mainWindow.IsFullScreen() {
		f.remoteTheater = false
		f.remoteVideoFullscreen = false
		f.applyRemoteTheater(false)
		f.chromium.Eval("if (document.fullscreenElement) document.exitFullscreen().catch(() => {})")
		f.mainWindow.UnFullscreen()
		return
	}
	f.mainWindow.Fullscreen()
	f.remoteTheater = true
	f.applyRemoteTheater(true)
}

// Remote documents receive only the fixed caption commands. Both the current
// page and the sending document must be the first-party site.
func (f *Frontend) remoteCaption(message, top, source string) {
	isSite := func(s string) bool {
		u, err := url.Parse(s)
		if err != nil || u.Scheme != "https" || u.User != nil || (u.Port() != "" && u.Port() != "443") {
			return false
		}
		return u.Hostname() == "www.crunchyroll.com" || u.Hostname() == "crunchyroll.com"
	}
	if !isSite(top) || !isSite(source) {
		return
	}
	switch message {
	case "cr-window:drag":
		if !f.mainWindow.IsFullScreen() {
			_ = f.startDrag()
		}
	case "cr-window:minimize":
		f.dispatchRemote(f.WindowMinimise)
	case "cr-window:maximize":
		f.dispatchRemote(f.WindowToggleMaximise)
	case "cr-window:close":
		w32.PostMessage(f.mainWindow.Handle(), w32.WM_CLOSE, 0, 0)
	}
}

func (f *Frontend) configureRemoteKeys() {
	chromium := f.chromium
	original := chromium.AcceleratorKeyCallback
	chromium.AcceleratorKeyCallback = func(key uint) bool {
		if key == w32.VK_F11 {
			f.dispatchRemote(f.toggleRemoteTheater)
			return true
		}
		return original(key)
	}
	chromium.ContainsFullScreenElementChangedCallback = func(sender *edge.ICoreWebView2, _ *edge.ICoreWebView2ContainsFullScreenElementChangedEventArgs) {
		videoFullscreen, err := sender.GetContainsFullScreenElement()
		if err != nil {
			return
		}
		f.dispatchRemote(func() {
			if videoFullscreen {
				if !f.mainWindow.IsFullScreen() {
					f.remoteVideoFullscreen = true
					f.mainWindow.Fullscreen()
				}
			} else if f.remoteVideoFullscreen {
				f.remoteVideoFullscreen = false
				f.mainWindow.UnFullscreen()
			}
		})
	}
}
