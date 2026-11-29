package webview2runtime

import "errors"

// WriteInstaller reports that this source distribution has no embedded
// WebView2 installer. The desktop app uses the installed runtime.
func WriteInstaller(targetPath string) (string, error) {
	return "", errors.New("no embedded WebView2 installer; install the WebView2 Runtime first")
}
